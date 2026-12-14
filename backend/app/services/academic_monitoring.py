"""Active enrollments with student-level follow-ups."""
from datetime import datetime
from zoneinfo import ZoneInfo
from sqlalchemy import case, func
from sqlalchemy.orm import joinedload

from ..extensions import db
from ..models import Attendance, Class, Enrollment, Lesson, Occurrence, StudentContact
from .frequency import frequency_stats


def today():
    return datetime.now(ZoneInfo("America/Sao_Paulo")).date()


def latest_contacts(include_id=False):
    c = StudentContact
    ranked = db.session.query(
        c.id, c.student_id, c.contacted_at, c.followup_on,
        func.row_number().over(partition_by=c.student_id,
                               order_by=(c.contacted_at.desc(), c.id.desc())).label("position")
    ).subquery()
    day = today()
    result = {}
    for row in db.session.query(ranked).filter(ranked.c.position == 1):
        due = row.followup_on
        status = "none" if not due else "late" if due < day else "today" if due == day else "future"
        result[row.student_id] = dict(last=row.contacted_at.date().isoformat(),
                                      due=due.isoformat() if due else None, follow=status)
        if include_id:
            result[row.student_id]['contact_id'] = row.id
    return result


def active_frequencies(class_ids=None):
    def total(statuses):
        return func.sum(case((Attendance.status.in_(statuses), Lesson.hours), else_=0))

    totals = db.session.query(Attendance.enrollment_id, total(["P"]), total(["F", "J"])).join(
        Lesson, Lesson.id == Attendance.lesson_id).join(
        Enrollment, Enrollment.id == Attendance.enrollment_id).filter(
        Enrollment.status == "active").group_by(Attendance.enrollment_id)
    if class_ids is not None:
        totals = totals.filter(Enrollment.class_id.in_(class_ids))
    hours = {eid: (present, absent) for eid, present, absent in totals}
    enrollments = Enrollment.query.options(joinedload(Enrollment.student),
        joinedload(Enrollment.clazz).joinedload(Class.course)).filter_by(status="active")
    if class_ids is not None:
        enrollments = enrollments.filter(Enrollment.class_id.in_(class_ids))
    for e in enrollments:
        stats = frequency_stats(e.clazz.course, *hours.get(e.id, (0, 0)))
        yield e, stats


def attendance_signals(latest_absences=None):
    """Review the most recent five recorded calls for each active enrollment."""
    ranked = db.session.query(
        Attendance.enrollment_id, Attendance.status, Attendance.lesson_id,
        func.row_number().over(partition_by=Attendance.enrollment_id,
            order_by=(Lesson.held_on.desc(), Lesson.id.desc())).label("position")
    ).join(Lesson, Lesson.id == Attendance.lesson_id).join(
        Enrollment, Enrollment.id == Attendance.enrollment_id
    ).filter(Enrollment.status == "active", Lesson.held_on <= today()).subquery()
    recent = {}
    for row in db.session.query(ranked).filter(ranked.c.position <= 5).order_by(ranked.c.position):
        if latest_absences is not None and row.status == "F":
            latest_absences.setdefault(row.enrollment_id, row.lesson_id)
        recent.setdefault(row.enrollment_id, []).append(row.status)
    signals = {}
    for eid, calls in recent.items():
        flags = []
        if calls[:2] == ["F", "F"]:
            flags.append("consecutive")
        if len(calls) == 5 and calls.count("F") >= 3:
            flags.append("repeated")
        if flags:
            signals[eid] = flags
    return signals


def monitoring(args, include_occurrences, summary_only=False):
    signals = attendance_signals()
    contacts = latest_contacts()
    occurrences = set()
    if include_occurrences:
        occurrences = {sid for sid, in db.session.query(Occurrence.student_id).distinct()}

    rows, courses, classes = [], {}, {}
    counts = {key: set() for key in ("exceeded", "critical", "warning", "today", "late",
                                     "uncontacted", "critical_missing", "review")}
    for e, stats in active_frequencies():
        sid, clazz = e.student_id, e.clazz
        courses[clazz.course_id] = clazz.course.name
        classes[clazz.id] = clazz.name
        risk = stats["severity"] if stats["recorded_hours"] else "empty"
        row = dict(id=e.id, student=sid, name=e.student.name, course=clazz.course_id,
                   group=clazz.id, risk=risk, rate=stats["attendance_percent"],
                   remaining=stats["remaining_absent_hours"], follow="none")
        row.update(contacts.get(sid, {}))
        if include_occurrences:
            row["occurrence"] = "yes" if sid in occurrences else "no"
        row["contact"] = "yes" if sid in contacts else "no"
        row["signals"] = signals.get(e.id, [])
        tags = [risk, row["follow"], *row["signals"]]
        if row["signals"]:
            tags.append("review")
        if risk in ("critical", "exceeded", "warning") and sid not in contacts:
            tags.append("uncontacted")
            if risk == "critical":
                tags.append("critical_missing")
        for tag in tags:
            if tag in counts:
                counts[tag].add(sid)
        if summary_only:
            continue
        if args.get("priority") and args["priority"] not in tags:
            continue
        if args.get("q", "").strip().casefold() not in row["name"].casefold():
            continue
        if any(args.get(k) and args[k] != str(row.get(k, "")) for k in
               ("student", "course", "group", "risk", "contact", "follow", "occurrence")):
            continue
        rows.append(row)

    rows.sort(key=lambda r: (("exceeded", "critical", "warning", "ok", "empty").index(r["risk"]),
                             r.get("due") or "9999", r["name"], r["id"]))
    start = (max(1, args.get("page", 1, type=int)) - 1) * 20
    return dict(summary={key: len(ids) for key, ids in counts.items()}, courses=courses,
                classes=classes, total=len(rows), rows=rows[start:start + 20])
