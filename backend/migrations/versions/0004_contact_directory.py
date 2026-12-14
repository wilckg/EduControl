"""Contact information is separate from public student listings."""
import sqlalchemy as sa
from alembic import op

revision = "0004_contact_directory"
down_revision = "0003_notification_read"
branch_labels = None
depends_on = None


def upgrade():
    if sa.inspect(op.get_bind()).has_table("contact_directory"):
        return
    op.create_table(
        "contact_directory",
        sa.Column("student_id", sa.Integer, sa.ForeignKey("student.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("version", sa.Integer, nullable=False),
        sa.Column("preferred", sa.String(10), nullable=False),
        sa.Column("guardian_name", sa.String(150)),
        sa.Column("relationship", sa.String(60)),
        sa.Column("guardian_email", sa.String(150)),
        sa.Column("approved_student_email", sa.String(150)),
        sa.Column("guardian_email_allowed", sa.Boolean, nullable=False),
        *[sa.Column(prefix + suffix, sa.String(11))
          for prefix in ("student", "guardian") for suffix in ("_phone", "_whatsapp")],
        *[sa.Column(prefix + "_whatsapp_allowed", sa.Boolean, nullable=False)
          for prefix in ("student", "guardian")],
    )


def downgrade():
    raise RuntimeError("Downgrade bloqueado para preservar os contatos.")

