"""Administrative notifications derived from current academic records."""
from flask import abort, jsonify, request
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert

from ..extensions import app, db
from ..models import NotificationRead
from ..security import current_user, require
from ..services.academic_monitoring import active_frequencies, attendance_signals, latest_contacts

ROLES = ("admin", "coordenador", "secretaria")


def active_events():
    contacts = latest_contacts(include_id=True)
    latest = {}
    signals = attendance_signals(latest)
    events = {}
    for enrollment, stats in active_frequencies():
        sid, eid = enrollment.student_id, enrollment.id
        student = dict(id=sid, name=enrollment.student.name)
        contact = contacts.pop(sid, None)
        if contact and contact["follow"] in ("late", "today"):
            kind, due = contact["follow"], contact["due"]
            key = f"{kind}:{contact['contact_id']}:{due}"
            events[key] = dict(student, kind=kind, due=due)
        flags = signals.get(eid, [])
        severity = stats["severity"]
        urgent = stats["recorded_hours"] and severity in ("critical", "exceeded")
        if flags or urgent:
            kind = severity if urgent else "review"
            key = f"{kind}:{eid}:{stats['absent_hours']:g}:{latest.get(eid, 0)}:{'-'.join(flags)}"
            events[key] = dict(student, kind=kind, group=enrollment.clazz.name,
                               flags=flags, remaining=stats["remaining_absent_hours"])
    return events


@app.get("/api/notifications")
@require(*ROLES)
def notifications():
    events = active_events()
    uid = current_user().id
    read = {k for k, in db.session.query(NotificationRead.event_key).filter_by(user_id=uid)
            if k in events}
    rows = [dict(event, key=k, read=k in read) for k, event in events.items()]
    order = ("late", "exceeded", "critical", "today", "review")
    rows.sort(key=lambda r: (order.index(r["kind"]), r.get("due", ""), r["name"], r["key"]))
    late = sum(r["kind"] == "late" for r in rows)
    today = sum(r["kind"] == "today" for r in rows)
    view = request.args.get("view", "all")
    if view == "unread":
        rows = [r for r in rows if not r["read"]]
    elif view == "returns":
        rows = [r for r in rows if "due" in r]
    elif view == "attendance":
        rows = [r for r in rows if "group" in r]
    start = (max(1, request.args.get("page", 1, type=int)) - 1) * 10
    return jsonify(total=len(rows), rows=rows[start:start + 10], late=late, today=today,
                   attendance=len(events)-late-today, unread=len(events)-len(read))


@app.post("/api/notifications/read")
@require(*ROLES)
def mark_read():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        abort(400)
    events = active_events()
    key = payload.get("key")
    if payload.get("all") is True:
        keys = list(events)
    elif isinstance(key, str) and key in events:
        keys = [key]
    else:
        abort(400, description="Aviso indisponível. Atualize a lista.")
    uid = current_user().id
    if keys:
        insert = sqlite_insert if db.engine.dialect.name == "sqlite" else pg_insert
        db.session.execute(insert(NotificationRead.__table__).on_conflict_do_nothing(),
                           [dict(user_id=uid, event_key=k) for k in keys])
        db.session.commit()
    return jsonify(ok=True)
