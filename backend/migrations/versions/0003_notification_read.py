"""Individual read state for active notifications."""
from alembic import op
import sqlalchemy as sa

revision = "0003_notification_read"
down_revision = "0002_contacts_audit"
branch_labels = None
depends_on = None


def upgrade():
    # The initial migration creates all current models on an empty database.
    if not sa.inspect(op.get_bind()).has_table("notification_read"):
        op.create_table(
            "notification_read",
            sa.Column("user_id", sa.Integer(), sa.ForeignKey("user.id", ondelete="CASCADE"), primary_key=True),
            sa.Column("event_key", sa.String(160), primary_key=True),
            sa.Column("read_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        )


def downgrade():
    raise RuntimeError("Downgrade bloqueado para preservar as leituras.")
