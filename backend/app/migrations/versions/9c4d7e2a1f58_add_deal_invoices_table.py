"""Add deal_invoices table

Direct creator-to-brand invoicing after agreed deliverables are verified
by the brand.

Revision ID: 9c4d7e2a1f58
Revises: 8f2b9d4c1e73
Create Date: 2026-12-13
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "9c4d7e2a1f58"
down_revision: Union[str, Sequence[str], None] = "8f2b9d4c1e73"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

TABLE = "deal_invoices"
JSON_TYPE = sa.JSON().with_variant(postgresql.JSONB(astext_type=sa.Text()), "postgresql")


def upgrade() -> None:
    if TABLE in sa.inspect(op.get_bind()).get_table_names():
        return

    op.create_table(
        TABLE,
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("invoice_number", sa.String(length=40), nullable=False),
        sa.Column("interest_id", sa.Integer(), nullable=False),
        sa.Column("offer_id", sa.Integer(), nullable=False),
        sa.Column("creator_id", sa.Integer(), nullable=False),
        sa.Column("brand_id", sa.Integer(), nullable=False),
        sa.Column("creator_name", sa.String(length=200), nullable=False),
        sa.Column("creator_email", sa.String(length=255), nullable=False),
        sa.Column("creator_location", sa.String(length=255), nullable=True),
        sa.Column("creator_tax_id", sa.String(length=64), nullable=True),
        sa.Column("brand_name", sa.String(length=200), nullable=False),
        sa.Column("brand_email", sa.String(length=255), nullable=False),
        sa.Column("brand_tax_id", sa.String(length=64), nullable=True),
        sa.Column("currency", sa.String(length=10), nullable=False, server_default="INR"),
        sa.Column("line_items", JSON_TYPE, nullable=False),
        sa.Column("subtotal", sa.Numeric(12, 2), nullable=False),
        sa.Column("tax_rate_pct", sa.Numeric(5, 2), nullable=False, server_default="0.00"),
        sa.Column("tax_amount", sa.Numeric(12, 2), nullable=False, server_default="0.00"),
        sa.Column("total_amount", sa.Numeric(12, 2), nullable=False),
        sa.Column("issue_date", sa.Date(), nullable=False),
        sa.Column("due_date", sa.Date(), nullable=True),
        sa.Column("payment_terms", sa.Text(), nullable=True),
        sa.Column("payment_method", sa.String(length=32), nullable=False, server_default="upi"),
        sa.Column("upi_id", sa.String(length=120), nullable=True),
        sa.Column("bank_account_name", sa.String(length=200), nullable=True),
        sa.Column("bank_account_number", sa.String(length=64), nullable=True),
        sa.Column("bank_ifsc", sa.String(length=32), nullable=True),
        sa.Column("bank_name", sa.String(length=150), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("status", sa.String(length=24), nullable=False, server_default="sent"),
        sa.Column("payment_reference", sa.String(length=200), nullable=True),
        sa.Column("payment_note", sa.Text(), nullable=True),
        sa.Column(
            "sent_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.Column("paid_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("paid_by_id", sa.Integer(), nullable=True),
        sa.Column("cancelled_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["interest_id"],
            ["opportunity_interests.id"],
            name="deal_invoices_interest_id_fkey",
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["offer_id"],
            ["deal_offers.id"],
            name="deal_invoices_offer_id_fkey",
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["creator_id"],
            ["users.id"],
            name="deal_invoices_creator_id_fkey",
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["brand_id"],
            ["users.id"],
            name="deal_invoices_brand_id_fkey",
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["paid_by_id"],
            ["users.id"],
            name="deal_invoices_paid_by_id_fkey",
            ondelete="SET NULL",
        ),
        sa.PrimaryKeyConstraint("id", name="deal_invoices_pkey"),
        sa.UniqueConstraint("invoice_number", name="uq_deal_invoices_invoice_number"),
    )
    op.create_index("ix_deal_invoices_invoice_number", TABLE, ["invoice_number"], unique=True)
    op.create_index("ix_deal_invoices_interest_id", TABLE, ["interest_id"])
    op.create_index("ix_deal_invoices_offer_id", TABLE, ["offer_id"])
    op.create_index("ix_deal_invoices_creator_id", TABLE, ["creator_id"])
    op.create_index("ix_deal_invoices_brand_id", TABLE, ["brand_id"])
    op.create_index("ix_deal_invoices_status", TABLE, ["status"])
    op.create_index(
        "ix_deal_invoices_interest_created", TABLE, ["interest_id", "created_at"]
    )
    op.create_index(
        "uq_deal_invoices_active_offer",
        TABLE,
        ["offer_id"],
        unique=True,
        postgresql_where=sa.text("status != 'cancelled'"),
        sqlite_where=sa.text("status != 'cancelled'"),
    )


def downgrade() -> None:
    op.drop_table(TABLE)
