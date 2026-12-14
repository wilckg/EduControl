"""Local simulation only. No transport, queue or changes to contact history."""
from collections import Counter
import click
from ..extensions import app, db
from ..models import ContactDirectory, Enrollment, Student
from .academic_monitoring import latest_contacts

SUBJECT = "Contato da Fábrica de Programadores"
MESSAGE = "Olá! Gostaríamos de combinar um horário para conversar. Pode responder com sua disponibilidade?"


def eligibility(student, entry):
    if not entry or not entry.preferred:
        return "sem destinatário preferencial"
    if entry.preferred == "student":
        email = student.email
        allowed = email and email == entry.approved_student_email
    else:
        email = entry.guardian_email
        allowed = entry.guardian_email_allowed
    if not email:
        return "sem endereço"
    return "elegíveis" if allowed else "sem autorização para o endereço"


def simulate():
    contacts = latest_contacts()
    counts = Counter()
    active = Enrollment.query.filter(Enrollment.student_id == Student.id,
                                     Enrollment.status == "active").exists()
    rows = db.session.query(Student, ContactDirectory).outerjoin(
        ContactDirectory, Student.id == ContactDirectory.student_id).filter(active)
    for student, entry in rows:
        if contacts.get(student.id, {}).get("follow") == "late":
            counts[eligibility(student, entry)] += 1
    return counts


@app.cli.command("simulate-emails")
def simulate_emails():
    counts = simulate()
    click.echo("Simulação local de retornos vencidos. Nenhuma mensagem enviada.")
    click.echo(f"Alunos com retorno vencido: {sum(counts.values())}")
    click.echo(f"Mensagens elegíveis: {counts['elegíveis']}")
    for reason, count in counts.items():
        if reason != "elegíveis":
            click.echo(f"Ignorados ({reason}): {count}")
    click.echo(f"Assunto: {SUBJECT}")
    click.echo(MESSAGE)
