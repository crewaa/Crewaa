"""
Direct creator-to-brand invoicing (post deliverable verification).

Anchored on the **accepted offer** (`DealOffer`) once all agreed deliverables
are verified/approved by the brand (`delivery_state(... )["complete"] == True`).

Key invariants:
* At most one active (non-cancelled) invoice per accepted offer — enforced at
  both handler and partial unique index levels (`uq_deal_invoices_active_offer`).
* Line items, party names/emails, and totals use Decimal / Numeric(12, 2) and
  are snapshotted when the invoice is sent so profile or rate-card edits never
  silently alter a sent invoice.
* Only the creator may send or cancel a sent invoice; only the brand may mark a
  sent invoice as paid.
"""

from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import Date, DateTime, ForeignKey, Index, Numeric, String, Text, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.modules.users.models import JSON_COLUMN


class InvoiceStatus:
    SENT = "sent"
    PAID = "paid"
    CANCELLED = "cancelled"


class PaymentMethod:
    UPI = "upi"
    BANK_TRANSFER = "bank_transfer"
    OTHER = "other"

    VALID = (UPI, BANK_TRANSFER, OTHER)


class DealInvoice(Base):
    __tablename__ = "deal_invoices"

    __table_args__ = (
        Index("ix_deal_invoices_interest_created", "interest_id", "created_at"),
        Index(
            "uq_deal_invoices_active_offer",
            "offer_id",
            unique=True,
            postgresql_where=text("status != 'cancelled'"),
            sqlite_where=text("status != 'cancelled'"),
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)

    invoice_number: Mapped[str] = mapped_column(String(40), unique=True, index=True)

    interest_id: Mapped[int] = mapped_column(
        ForeignKey("opportunity_interests.id", ondelete="CASCADE"), index=True
    )
    offer_id: Mapped[int] = mapped_column(
        ForeignKey("deal_offers.id", ondelete="CASCADE"), index=True
    )
    creator_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    brand_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )

    # Party snapshots
    creator_name: Mapped[str] = mapped_column(String(200))
    creator_email: Mapped[str] = mapped_column(String(255))
    creator_location: Mapped[str | None] = mapped_column(String(255), nullable=True)
    creator_tax_id: Mapped[str | None] = mapped_column(String(64), nullable=True)

    brand_name: Mapped[str] = mapped_column(String(200))
    brand_email: Mapped[str] = mapped_column(String(255))
    brand_tax_id: Mapped[str | None] = mapped_column(String(64), nullable=True)

    # Financials (Decimal/Numeric to prevent float rounding drift)
    currency: Mapped[str] = mapped_column(String(10), default="INR")
    line_items: Mapped[list[dict]] = mapped_column(JSON_COLUMN)
    subtotal: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    tax_rate_pct: Mapped[Decimal] = mapped_column(
        Numeric(5, 2), default=Decimal("0.00")
    )
    tax_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=Decimal("0.00")
    )
    total_amount: Mapped[Decimal] = mapped_column(Numeric(12, 2))

    # Terms & payout instructions
    issue_date: Mapped[date] = mapped_column(Date)
    due_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    payment_terms: Mapped[str | None] = mapped_column(Text, nullable=True)

    payment_method: Mapped[str] = mapped_column(String(32), default=PaymentMethod.UPI)
    upi_id: Mapped[str | None] = mapped_column(String(120), nullable=True)
    bank_account_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    bank_account_number: Mapped[str | None] = mapped_column(String(64), nullable=True)
    bank_ifsc: Mapped[str | None] = mapped_column(String(32), nullable=True)
    bank_name: Mapped[str | None] = mapped_column(String(150), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Lifecycle & payment confirmation
    status: Mapped[str] = mapped_column(
        String(24), default=InvoiceStatus.SENT, index=True
    )
    payment_reference: Mapped[str | None] = mapped_column(String(200), nullable=True)
    payment_note: Mapped[str | None] = mapped_column(Text, nullable=True)

    sent_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("CURRENT_TIMESTAMP")
    )
    paid_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    paid_by_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    cancelled_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("CURRENT_TIMESTAMP")
    )

    creator: Mapped["User"] = relationship("User", foreign_keys=[creator_id])
    brand: Mapped["User"] = relationship("User", foreign_keys=[brand_id])
