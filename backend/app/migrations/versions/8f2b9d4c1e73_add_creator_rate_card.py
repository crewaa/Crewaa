"""Add creator commercial rate card columns

Revision ID: 8f2b9d4c1e73
Revises: 6d1a8c3e5f92
Create Date: 2026-12-13

Adds nullable JSON/JSONB columns so creators can save their commercial rate card
on their profile, attach a snapshot when applying for brand deals, and share it
inside messaging threads.
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "8f2b9d4c1e73"
down_revision: Union[str, Sequence[str], None] = "6d1a8c3e5f92"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

JSON_TYPE = sa.JSON().with_variant(postgresql.JSONB(astext_type=sa.Text()), "postgresql")

_COLUMNS = (
    ("creator_profiles", "rate_card"),
    ("opportunity_interests", "rate_card_snapshot"),
    ("messages", "rate_card_snapshot"),
)


def upgrade() -> None:
    inspector = sa.inspect(op.get_bind())
    for table, column in _COLUMNS:
        existing = {c["name"] for c in inspector.get_columns(table)}
        if column not in existing:
            op.add_column(table, sa.Column(column, JSON_TYPE, nullable=True))


def downgrade() -> None:
    inspector = sa.inspect(op.get_bind())
    for table, column in reversed(_COLUMNS):
        existing = {c["name"] for c in inspector.get_columns(table)}
        if column in existing:
            op.drop_column(table, column)
