from datetime import timedelta
from test_contacts_audit import client, login, CONTACT
from test_academic_monitoring import enroll
from app import app
from app.models import Audit, StudentContact
from app.services.academic_monitoring import today
from app.services.email_preview import simulate

URL = "/api/students/1/directory"


def test_directory_access(client):
    assert client.get(URL).status_code == 401
    headers = login(client, "secretaria")
    data = client.get(URL).json
    assert data["version"] == 0 and not data["student_email_allowed"]
    data.update(guardian_name="Exemplo", relationship="Mãe", guardian_phone="(11) 3000-0000",
                guardian_whatsapp="+55 (11) 90000-0000", guardian_whatsapp_allowed=True,
                preferred="guardian")
    assert client.put(URL, json=data).status_code in (400, 403)
    saved = client.put(URL, json=data, headers=headers)
    assert saved.status_code == 200 and saved.json["guardian_whatsapp"] == "11900000000"
    assert client.put(URL, json=data, headers=headers).status_code == 409
    assert "11900000000" not in str(Audit.query.filter_by(action="directory.update").one().after_data)
    headers = login(client, "coordenador")
    assert client.get(URL).json == saved.json
    assert client.put(URL, json=saved.json, headers=headers).status_code == 403
    headers = login(client, "professor")
    assert client.get(URL).status_code == 403
    assert client.put(URL, json=data, headers=headers).status_code == 403
    assert "guardian_name" not in client.get("/api/students").get_data(as_text=True)


def test_invalid_directory(client):
    headers = login(client, "admin")
    data = client.get(URL).json
    for invalid in [dict(student_phone="abc"), dict(student_whatsapp="1130000000"),
                    dict(guardian_name="Ana"), dict(guardian_email_allowed=True),
                    dict(student_whatsapp_allowed="false"), dict(preferred="guardian"),
                    dict(guardian_email="invalid", guardian_name="Ana", relationship="Mãe")]:
        assert client.put(URL, json=dict(data, **invalid), headers=headers).status_code == 400
    assert client.get(URL).json["version"] == 0


def test_student_address_change(client):
    headers = login(client, "secretaria")
    def update(email):
        assert client.patch("/api/students/1", json={"email":email}, headers=headers).status_code == 200
    update("aluno@example.org")
    data = client.get(URL).json
    data.update(student_email_allowed=True, preferred="student")
    assert client.put(URL, json=data, headers=headers).json["student_email_allowed"]
    update("novo@example.org")
    update("aluno@example.org")
    assert not client.get(URL).json["student_email_allowed"]


def test_simulation(client):
    headers = login(client, "admin")
    enroll()
    enroll()
    data = client.get(URL).json
    data.update(guardian_name="Ana", relationship="Mãe", guardian_email="ana@example.org",
                preferred="guardian", guardian_email_allowed=True)
    saved = client.put(URL, json=data, headers=headers).json
    assert not simulate()
    contact = dict(CONTACT, followup_on=(today()-timedelta(days=1)).isoformat())
    assert client.post("/api/students/1/contacts", json=contact, headers=headers).status_code == 201
    assert simulate() == {"elegíveis":1}
    result = app.test_cli_runner().invoke(args=["simulate-emails"])
    assert result.exit_code == 0 and "ana@example.org" not in result.output
    assert StudentContact.query.count() == 1
    saved["guardian_email_allowed"] = False
    assert client.put(URL, json=saved, headers=headers).status_code == 200
    assert simulate()["elegíveis"] == 0
