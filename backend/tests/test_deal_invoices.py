"""Tests for direct creator-to-brand invoicing after deliverable verification."""

import json
from decimal import Decimal

import pytest
from sqlalchemy import select

from app.modules.deals.models import InterestStatus, OpportunityInterest
from app.modules.deals.offers import DealOffer, OfferStatus
from app.modules.notifications.models import Notification, NotificationKind
from tests.conftest import auth_header, make_brand_profile, make_creator_profile, make_user

REEL = "1x Instagram Reel (45s)"
STORY = "2x Instagram Stories"
URL_1 = "https://instagram.com/reel/abc1"
URL_2 = "https://instagram.com/stories/abc2"


async def _setup_deal(session_factory, deliverables=(REEL, STORY), accept_offer=True):
    brand = await make_user(session_factory, "brand@invoice.test", "BRAND")
    await make_brand_profile(session_factory, brand.id, brand_name="NutriGlow")
    creator = await make_user(session_factory, "creator@invoice.test", "INFLUENCER")
    await make_creator_profile(session_factory, creator.id, full_name="Riya Sharma")

    async with session_factory() as db:
        interest = OpportunityInterest(
            creator_id=creator.id,
            brand_id=brand.id,
            opportunity_id="deal-inv-1",
            status=InterestStatus.INTERESTED,
        )
        db.add(interest)
        await db.flush()

        offer = DealOffer(
            interest_id=interest.id,
            proposed_by_id=brand.id,
            proposed_by_role="brand",
            fee=30000,
            currency="INR",
            deliverables=json.dumps(list(deliverables)) if deliverables else None,
            note="Net 7 payment after deliverable approval",
            status=OfferStatus.ACCEPTED if accept_offer else OfferStatus.PROPOSED,
        )
        db.add(offer)
        await db.commit()
        await db.refresh(interest)
        await db.refresh(offer)

    return brand, creator, interest, offer


async def _approve_all(client, interest_id, creator, brand):
    r1 = await client.post(
        f"/deals/{interest_id}/delivery",
        json={"label": REEL, "url": URL_1},
        headers=auth_header(creator),
    )
    assert r1.status_code == 201
    d1_id = r1.json()["submissions"][0]["id"]
    a1 = await client.post(
        f"/deals/{interest_id}/delivery/{d1_id}/review",
        json={"approve": True},
        headers=auth_header(brand),
    )
    assert a1.status_code == 200

    r2 = await client.post(
        f"/deals/{interest_id}/delivery",
        json={"label": STORY, "url": URL_2},
        headers=auth_header(creator),
    )
    assert r2.status_code == 201
    d2_id = r2.json()["submissions"][0]["id"]
    a2 = await client.post(
        f"/deals/{interest_id}/delivery/{d2_id}/review",
        json={"approve": True},
        headers=auth_header(brand),
    )
    assert a2.status_code == 200
    assert a2.json()["complete"] is True


@pytest.mark.asyncio
async def test_cannot_invoice_before_terms_or_brand_verification(client, session_factory):
    # 1. Terms not agreed yet
    brand, creator, interest, _ = await _setup_deal(session_factory, accept_offer=False)

    state = await client.get(f"/deals/{interest.id}/invoice", headers=auth_header(creator))
    assert state.status_code == 200
    assert state.json()["can_create"] is False
    assert state.json()["offer_id"] is None

    blocked = await client.post(
        f"/deals/{interest.id}/invoice",
        json={
            "currency": "INR",
            "line_items": [{"description": "Reel", "quantity": 1, "unit_price": "30000"}],
            "payment_method": "upi",
            "upi_id": "riya@oksbi",
        },
        headers=auth_header(creator),
    )
    assert blocked.status_code == 400


@pytest.mark.asyncio
async def test_cannot_invoice_while_deliverables_incomplete(client, session_factory):
    brand, creator, interest, _ = await _setup_deal(session_factory, accept_offer=True)

    # Creator submits and brand approves only 1 of 2 deliverables
    sub = await client.post(
        f"/deals/{interest.id}/delivery",
        json={"label": REEL, "url": URL_1},
        headers=auth_header(creator),
    )
    d1_id = sub.json()["submissions"][0]["id"]
    await client.post(
        f"/deals/{interest.id}/delivery/{d1_id}/review",
        json={"approve": True},
        headers=auth_header(brand),
    )

    state = await client.get(f"/deals/{interest.id}/invoice", headers=auth_header(creator))
    assert state.status_code == 200
    body = state.json()
    assert body["delivery_complete"] is False
    assert body["can_create"] is False
    assert "verified by the brand" in body["blocked_reason"]

    res = await client.post(
        f"/deals/{interest.id}/invoice",
        json={
            "currency": "INR",
            "line_items": [{"description": "Deliverables", "quantity": 1, "unit_price": "30000"}],
            "payment_method": "upi",
            "upi_id": "riya@oksbi",
        },
        headers=auth_header(creator),
    )
    assert res.status_code == 400
    assert "verified by the brand" in res.json()["detail"]


@pytest.mark.asyncio
async def test_full_invoice_send_cancel_reissue_and_mark_paid_flow(client, session_factory):
    brand, creator, interest, _ = await _setup_deal(session_factory)
    outsider = await make_user(session_factory, "stranger@invoice.test", "BRAND")

    await _approve_all(client, interest.id, creator, brand)

    # Outsider gets 404
    assert (
        await client.get(f"/deals/{interest.id}/invoice", headers=auth_header(outsider))
    ).status_code == 404

    # Creator sees prefill + can_create=True
    state_res = await client.get(f"/deals/{interest.id}/invoice", headers=auth_header(creator))
    assert state_res.status_code == 200
    state_data = state_res.json()
    assert state_data["delivery_complete"] is True
    assert state_data["can_create"] is True
    assert state_data["prefill"]["creator_name"] == "Riya Sharma"
    assert state_data["prefill"]["brand_name"] == "NutriGlow"
    assert Decimal(str(state_data["prefill"]["agreed_fee"])) == Decimal("30000.00")

    # Brand cannot send invoice
    assert (
        await client.post(
            f"/deals/{interest.id}/invoice",
            json={
                "currency": "INR",
                "line_items": [{"description": "Reel", "quantity": 1, "unit_price": "30000"}],
                "payment_method": "upi",
                "upi_id": "brand@upi",
            },
            headers=auth_header(brand),
        )
    ).status_code == 403

    # Creator sends invoice with 18% GST and UPI details
    inv_res = await client.post(
        f"/deals/{interest.id}/invoice",
        json={
            "currency": "INR",
            "line_items": [
                {"description": REEL, "quantity": 1, "unit_price": "20000"},
                {"description": STORY, "quantity": 2, "unit_price": "5000"},
            ],
            "tax_rate_pct": "18",
            "payment_terms": "Pay within 7 days via UPI",
            "payment_method": "upi",
            "upi_id": "riya@oksbi",
            "creator_tax_id": "27ABCDE1234F1Z5",
        },
        headers=auth_header(creator),
    )
    assert inv_res.status_code == 201
    inv = inv_res.json()["invoice"]
    assert inv["invoice_number"].startswith("INV-")
    assert inv["status"] == "sent"
    assert Decimal(str(inv["subtotal"])) == Decimal("30000.00")
    assert Decimal(str(inv["tax_amount"])) == Decimal("5400.00")
    assert Decimal(str(inv["total_amount"])) == Decimal("35400.00")
    assert inv["upi_id"] == "riya@oksbi"
    assert inv_res.json()["can_create"] is False
    assert inv_res.json()["can_cancel"] is True

    # Duplicate active invoice rejected with 409
    dup = await client.post(
        f"/deals/{interest.id}/invoice",
        json={
            "currency": "INR",
            "line_items": [{"description": "Dup", "quantity": 1, "unit_price": "1000"}],
            "payment_method": "upi",
            "upi_id": "riya@oksbi",
        },
        headers=auth_header(creator),
    )
    assert dup.status_code == 409

    # Brand received invoice notification
    async with session_factory() as db:
        notifs = (
            await db.execute(
                select(Notification).where(
                    Notification.user_id == brand.id,
                    Notification.kind == NotificationKind.INVOICE,
                )
            )
        ).scalars().all()
        assert len(notifs) == 1
        assert inv["invoice_number"] in notifs[0].title

    # Brand sees can_mark_paid=True; creator cannot mark paid
    brand_state = await client.get(f"/deals/{interest.id}/invoice", headers=auth_header(brand))
    assert brand_state.json()["can_mark_paid"] is True
    assert brand_state.json()["prefill"] is None

    assert (
        await client.post(
            f"/deals/{interest.id}/invoice/{inv['id']}/mark-paid",
            json={"payment_reference": "FAKE"},
            headers=auth_header(creator),
        )
    ).status_code == 403

    # Creator cancels and reissues with bank transfer
    cancel_res = await client.post(
        f"/deals/{interest.id}/invoice/{inv['id']}/cancel",
        headers=auth_header(creator),
    )
    assert cancel_res.status_code == 200
    assert cancel_res.json()["invoice"] is None
    assert cancel_res.json()["can_create"] is True
    assert len(cancel_res.json()["history"]) == 1
    assert cancel_res.json()["history"][0]["status"] == "cancelled"

    inv2_res = await client.post(
        f"/deals/{interest.id}/invoice",
        json={
            "currency": "INR",
            "line_items": [{"description": "Campaign Bundle", "quantity": 1, "unit_price": "30000"}],
            "tax_rate_pct": "0",
            "payment_method": "bank_transfer",
            "bank_account_name": "Riya Sharma",
            "bank_account_number": "123456789012",
            "bank_ifsc": "hdfc0001234",
            "bank_name": "HDFC Bank",
        },
        headers=auth_header(creator),
    )
    assert inv2_res.status_code == 201
    inv2 = inv2_res.json()["invoice"]
    assert inv2["bank_ifsc"] == "HDFC0001234"

    # Brand marks paid with UTR reference
    paid_res = await client.post(
        f"/deals/{interest.id}/invoice/{inv2['id']}/mark-paid",
        json={"payment_reference": "UTR99887766", "payment_note": "NEFT cleared"},
        headers=auth_header(brand),
    )
    assert paid_res.status_code == 200
    paid_inv = paid_res.json()["invoice"]
    assert paid_inv["status"] == "paid"
    assert paid_inv["payment_reference"] == "UTR99887766"
    assert paid_inv["paid_at"] is not None
    assert paid_res.json()["can_mark_paid"] is False

    # Creator & brand can download a valid PDF copy; outsider gets 404
    for actor in (creator, brand):
        pdf_res = await client.get(
            f"/deals/{interest.id}/invoice/{inv2['id']}/pdf",
            headers=auth_header(actor),
        )
        assert pdf_res.status_code == 200
        assert pdf_res.headers["content-type"].startswith("application/pdf")
        assert pdf_res.content.startswith(b"%PDF-1.4")
        assert inv2["invoice_number"].encode("ascii") in pdf_res.content
        assert b"UTR99887766" in pdf_res.content

    assert (
        await client.get(
            f"/deals/{interest.id}/invoice/{inv2['id']}/pdf",
            headers=auth_header(outsider),
        )
    ).status_code == 404

    # Paid invoice cannot be cancelled
    assert (
        await client.post(
            f"/deals/{interest.id}/invoice/{inv2['id']}/cancel",
            headers=auth_header(creator),
        )
    ).status_code == 409
