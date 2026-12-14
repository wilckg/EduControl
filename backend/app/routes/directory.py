"""Administrative contact details. Never include them in student_json."""
import re
from flask import abort, jsonify, request
from ..extensions import app, db
from ..models import ContactDirectory, Student
from ..security import require, audit

TEXT = {"guardian_name": 150, "relationship": 60, "guardian_email": 150,
        "preferred": 10, "student_phone": 32, "student_whatsapp": 32,
        "guardian_phone": 32, "guardian_whatsapp": 32}
FLAGS = ("guardian_email_allowed", "student_whatsapp_allowed", "guardian_whatsapp_allowed")


def valid_email(value):
    return bool(re.fullmatch(r"[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+", value or ""))


def serialize(student, entry):
    result = {k: getattr(entry, k, None) or "" for k in TEXT}
    result.update({k: bool(getattr(entry, k, False)) for k in FLAGS})
    result.update(version=entry.version if entry else 0, student_email=student.email or "",
                  student_email_allowed=bool(entry and student.email and
                                             student.email == entry.approved_student_email))
    return result


def validate(data, student):
    if not isinstance(data, dict) or type(data.get("version")) is not int:
        abort(400, description="Cadastro inválido.")
    values = {}
    for field, limit in TEXT.items():
        raw = data.get(field)
        if not isinstance(raw, str) or len(raw) > limit:
            abort(400, description="Confira os dados de contato.")
        value = raw.strip()
        if value and field.endswith(("_phone", "_whatsapp")):
            digits = re.sub(r"[\s().-]", "", value)
            pattern = r"9[0-9]{8}" if field.endswith("_whatsapp") else r"(?:[2-5][0-9]{7}|9[0-9]{8})"
            match = re.fullmatch(r"(?:\+?55)?([1-9][0-9]" + pattern + ")", digits)
            if not match:
                abort(400, description="Confira o DDD e o número. WhatsApp requer celular com 9 dígitos.")
            value = match[1]
        values[field] = value or None
    if values["preferred"] not in (None, "student", "guardian"):
        abort(400, description="Destinatário inválido.")
    values["preferred"] = values["preferred"] or ""
    if values["guardian_email"] and not valid_email(values["guardian_email"]):
        abort(400, description="E-mail do responsável inválido.")
    guardian = any(values[k] for k in values if k.startswith("guardian_") or k == "relationship")
    if (guardian or values["preferred"] == "guardian") and not (
            values["guardian_name"] and values["relationship"]):
        abort(400, description="Informe nome e vínculo do responsável.")
    for key in (*FLAGS, "student_email_allowed"):
        if type(data.get(key)) is not bool:
            abort(400, description="Confira as autorizações.")
    for key in FLAGS:
        if data[key] and not values[key.removesuffix("_allowed")]:
            abort(400, description="Informe o número ou e-mail antes de autorizar o canal.")
        values[key] = data[key]
    if data["student_email_allowed"] and (
            data.get("student_email") != student.email or not valid_email(student.email)):
        abort(400, description="Confira o e-mail atual no cadastro do aluno.")
    values["approved_student_email"] = student.email if data["student_email_allowed"] else None
    return values


@app.get("/api/students/<int:sid>/directory")
@require("admin", "secretaria", "coordenador")
def get_directory(sid):
    student = db.get_or_404(Student, sid)
    return jsonify(serialize(student, db.session.get(ContactDirectory, sid)))


@app.put("/api/students/<int:sid>/directory")
@require("admin", "secretaria")
def save_directory(sid):
    student = Student.query.filter_by(id=sid).with_for_update().first_or_404()
    data = request.get_json(silent=True)
    values = validate(data, student)
    entry = db.session.get(ContactDirectory, sid)
    if data["version"] != (entry.version if entry else 0):
        abort(409, description="Outra pessoa atualizou os contatos. Reabra a ficha antes de salvar.")
    if not entry:
        entry = ContactDirectory(student_id=sid, version=0)
        db.session.add(entry)
    for key, value in values.items():
        setattr(entry, key, value)
    entry.version += 1
    audit("directory.update", entity_type="student", entity_id=sid,
          after={k: data[k] for k in (*FLAGS, "student_email_allowed", "preferred")})
    db.session.commit()
    return jsonify(serialize(student, entry))
