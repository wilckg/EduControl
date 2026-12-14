from datetime import timedelta
import pytest
from test_contacts_audit import client, login, CONTACT
from app import db
from app.models import Course, Class, Enrollment, Lesson, Attendance, Occurrence, Student
from app.services.academic_monitoring import today
from app.services.frequency import frequency_stats

URL = "/api/academic-monitoring"


def enroll(sid=1, hours=17, status="active"):
    group = Class(name="Web", course=Course(name="Python", hours=80, min_attendance=75))
    e = Enrollment(student_id=sid, clazz=group, status=status)
    db.session.add(e)
    db.session.flush()
    if hours:
        lesson = Lesson(class_id=group.id, hours=hours, held_on=today())
        db.session.add(lesson)
        db.session.flush()
        db.session.add(Attendance(enrollment_id=e.id, lesson_id=lesson.id, status="J"))
    db.session.commit()
    return e


@pytest.mark.parametrize("absent,risk", [(0,"ok"), (12,"warning"), (16,"critical"),
                                         (20,"critical"), (21,"exceeded")])
def test_boundaries(absent, risk):
    assert frequency_stats(Course(hours=80, min_attendance=75), 10, absent)["severity"] == risk


def test_access(client):
    for url in [URL, URL + "/summary"]:
        assert client.get(url).status_code in (401, 403)
    login(client, "professor")
    for url in [URL, URL + "/summary"]:
        assert client.get(url).status_code == 403


def test_filters(client):
    login(client, "coordenador")
    assert client.get(URL).json["total"] == 0
    e = enroll()
    enroll()
    enroll(hours=0)
    enroll(hours=30, status="transferred")
    db.session.add(Occurrence(student_id=1, class_id=e.class_id, author_id=1,
                              category="Teste", description="Privado"))
    db.session.commit()
    result = client.get(URL).json
    assert result["total"] == 3
    assert result["summary"]["critical"] == result["summary"]["uncontacted"] == 1
    assert result["rows"][-1]["risk"] == "empty"
    query = f"?group={e.class_id}&course={e.clazz.course_id}&q=ANA&occurrence=yes&contact=no&risk=critical"
    assert client.get(URL + query).json["total"] == 1
    assert client.get(URL + "?risk=exceeded").json["total"] == 0


def test_returns(client):
    headers = login(client, "secretaria")
    enroll()
    for delta, label in [(-1, "late"), (0, "today"), (1, "future"), (None, "none")]:
        due = (today() + timedelta(days=delta)).isoformat() if delta is not None else None
        payload = dict(CONTACT, followup_on=due, contacted_at="2020-01-01T12:00:00")
        assert client.post("/api/students/1/contacts", json=payload, headers=headers).status_code == 201
        data = client.get(URL + "?follow=" + label).json
        assert data["rows"][0]["due"] == due
        assert not {"occurrence", "notes"} & data["rows"][0].keys()
        assert data["summary"]["uncontacted"] == 0
        assert client.get(URL + "/summary").json == data["summary"]
        assert client.get("/api/alerts").json[0]["follow"] == label


def test_unrecorded_and_teacher_scope(client):
    login(client, "admin")
    empty = enroll(hours=0)
    empty.clazz.course.hours = 12
    db.session.commit()
    assert client.get("/api/alerts").json == []
    assert client.get("/api/dashboard").json["average_attendance"] is None
    enroll()
    assert client.get("/api/dashboard").json["average_attendance"] == 0
    assert len(client.get("/api/alerts").json) == 1
    login(client, "professor")
    assert client.get("/api/dashboard").json["students"] == 0


def test_review_signals_and_groups(client):
    login(client, "secretaria")
    assert client.get(URL + "/groups").status_code == 403
    login(client, "coordenador")
    e = enroll(hours=0)
    for status in ["F", "P", "F", "J", "F", "F"]:
        lesson = Lesson(class_id=e.class_id, hours=2, held_on=today())
        db.session.add(lesson)
        db.session.flush()
        db.session.add(Attendance(enrollment_id=e.id, lesson_id=lesson.id, status=status))
        db.session.commit()
        if status == "J":
            assert client.get(URL + "?priority=review").json["total"] == 0
    result = client.get(URL + "?priority=review").json
    assert result["summary"]["review"] == 1
    assert result["rows"][0]["signals"] == ["consecutive", "repeated"]
    row = client.get("/api/notifications?view=attendance").json["rows"][0]
    assert row["kind"] == "review" and row["flags"] == ["consecutive", "repeated"]
    group = client.get(URL + "/groups").json[0]
    assert group["review"] == group["recorded"] == group["active"] == 1
    assert group["alerts"] == 0
    login(client, "professor")
    assert client.get(URL + "/groups").status_code == 403


def test_notifications(client):
    url = "/api/notifications"
    assert client.get(url).status_code == 401
    headers = login(client, "secretaria")
    e = enroll()
    other = enroll()
    for days in [-2, 0, 1, None]:
        due = (today() + timedelta(days=days)).isoformat() if days is not None else None
        assert client.post("/api/students/1/contacts", json=dict(CONTACT, followup_on=due),
                           headers=headers).status_code == 201
        data = client.get(url + "?view=returns").json
        assert data["total"] == int(days in (-2, 0))
        if data["total"]:
            row = data["rows"][0]
            assert row["id"] == 1 and row["name"] == "Ana Exemplo" and row["due"] == due
            assert row["kind"] == ("late" if days else "today")
            assert not row["read"] and "notes" not in row
            assert client.get(url + "?page=2").json["rows"] == []
    client.post("/api/students/1/contacts", json=dict(CONTACT, followup_on=today().isoformat()),
                headers=headers)
    e.status = other.status = "transferred"
    db.session.commit()
    login(client, "coordenador")
    assert client.get(url).json["total"] == 0
    login(client, "professor")
    assert client.get(url).status_code == 403


def test_notification_reads(client):
    url = "/api/notifications"
    headers = login(client, "secretaria")
    enroll()
    enroll(hours=23)
    inbox = client.get(url).json
    assert inbox["attendance"] == inbox["unread"] == 2
    assert [r["kind"] for r in inbox["rows"]] == ["exceeded", "critical"]
    payload = {"key": inbox["rows"][0]["key"]}
    assert client.post(url+"/read", json=payload).status_code in (400, 403)
    for _ in range(2):
        assert client.post(url+"/read", headers=headers, json=payload).status_code == 200
    assert client.get(url+"?view=unread").json["total"] == 1
    assert client.post(url+"/read", headers=headers, json={"key":"invalid"}).status_code == 400
    assert client.post(url+"/read", headers=headers, json={"all":True}).status_code == 200
    assert client.get(url).json["unread"] == 0
    assert client.get(url).json["total"] == 2
    login(client, "coordenador")
    assert client.get(url).json["unread"] == 2
    headers = login(client, "professor")
    assert client.post(url+"/read", headers=headers, json=payload).status_code == 403


def test_return_read_is_not_resolution(client):
    url = "/api/notifications"
    headers = login(client, "admin")
    enroll(hours=0)
    for _ in range(2):
        assert client.post("/api/students/1/contacts", headers=headers,
                           json=dict(CONTACT, followup_on=today().isoformat())).status_code == 201
        assert client.get(url).json["unread"] == 1
        client.post(url+"/read", headers=headers, json={"all":True})
        data = client.get(url).json
        assert data["unread"] == 0 and data["today"] == 1


def test_pages(client):
    login(client, "admin")
    for i in range(21):
        enroll()
    assert [r["id"] for r in client.get(URL).json["rows"]] == list(range(1, 21))
    assert client.get(URL + "?page=2").json["rows"][0]["id"] == 21
