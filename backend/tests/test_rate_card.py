"""Tests for creator commercial rate card across profile, brand deals, and chat."""

from sqlalchemy import create_engine, inspect

from tests.conftest import (
    auth_header, make_brand_profile, make_creator_profile, make_user,
)

SAMPLE_RATE_CARD = {
    "currency": "INR",
    "items": [
        {
            "id": "rc-1",
            "platform": "Instagram",
            "deliverable": "Instagram Reel (60s)",
            "price": 15000,
            "turnaround_days": 5,
            "notes": "Includes 1 story repost",
        },
        {
            "id": "rc-2",
            "platform": "YouTube",
            "deliverable": "Dedicated Review Video",
            "price": 45000,
            "turnaround_days": 10,
        },
    ],
    "usage_rights_charge": "+30% for 30 days paid ad whitelisting",
    "exclusivity_charge": "+25% per month category exclusivity",
    "rush_fee": "+20% for <48h turnaround",
    "included_revisions": 2,
    "payment_terms": "50% advance, 50% on delivery",
    "additional_notes": "All rates exclusive of 18% GST.",
}


async def test_creator_can_save_and_read_commercial_rate_card(client, session_factory):
    creator = await make_user(session_factory, "rc-creator@example.com", "INFLUENCER")
    await make_creator_profile(session_factory, creator.id, full_name="Priya")

    empty = await client.get("/users/creator-profile/rate-card", headers=auth_header(creator))
    assert empty.status_code == 200
    assert empty.json()["items"] == []

    saved = await client.put(
        "/users/creator-profile/rate-card",
        json=SAMPLE_RATE_CARD,
        headers=auth_header(creator),
    )
    assert saved.status_code == 200
    assert len(saved.json()["items"]) == 2
    assert saved.json()["usage_rights_charge"] == SAMPLE_RATE_CARD["usage_rights_charge"]

    fetched = await client.get("/users/creator-profile/rate-card", headers=auth_header(creator))
    assert fetched.status_code == 200
    assert fetched.json()["items"][0]["price"] == 15000
    assert fetched.json()["included_revisions"] == 2


async def test_brand_cannot_modify_creator_rate_card_route(client, session_factory):
    brand = await make_user(session_factory, "rc-brand@example.com", "BRAND")
    res = await client.put(
        "/users/creator-profile/rate-card",
        json=SAMPLE_RATE_CARD,
        headers=auth_header(brand),
    )
    assert res.status_code == 403


async def test_express_interest_with_rate_card_and_brand_visibility(client, session_factory):
    brand = await make_user(session_factory, "b-rc@example.com", "BRAND")
    await make_brand_profile(session_factory, brand.id, brand_name="GlowCo")
    creator = await make_user(session_factory, "c-rc@example.com", "INFLUENCER")
    profile = await make_creator_profile(session_factory, creator.id, full_name="Aarav")

    # Seed creator's rate card & cached deal opportunity attributed to this brand.
    async with session_factory() as db:
        from app.modules.users.models import CreatorProfile
        from sqlalchemy import select
        row = (await db.execute(select(CreatorProfile).where(CreatorProfile.id == profile.id))).scalar()
        row.rate_card = SAMPLE_RATE_CARD
        row.cached_brand_deals = [{
            "brand_id": brand.id,
            "campaign_id": None,
            "opportunity": {
                "opportunity_id": "opp-rate-1",
                "industry_hint": "Beauty",
                "campaign_type": "Product Launch",
                "budget_range": "Mid",
                "terms_are_estimated": True,
            },
        }, {
            "brand_id": brand.id,
            "campaign_id": None,
            "opportunity": {
                "opportunity_id": "opp-rate-2",
                "industry_hint": "Beauty",
                "campaign_type": "Review",
                "budget_range": "Mid",
                "terms_are_estimated": True,
            },
        }]
        await db.commit()

    # Apply WITH rate card attached
    res1 = await client.post(
        "/ai/opportunities/interest",
        json={
            "opportunity_id": "opp-rate-1",
            "message": "Happy to collaborate!",
            "include_rate_card": True,
        },
        headers=auth_header(creator),
    )
    assert res1.status_code == 200

    # Apply WITHOUT rate card attached
    res2 = await client.post(
        "/ai/opportunities/interest",
        json={
            "opportunity_id": "opp-rate-2",
            "message": "Interested without rate card",
            "include_rate_card": False,
        },
        headers=auth_header(creator),
    )
    assert res2.status_code == 200

    # Brand checks interested creators
    responses = await client.get("/ai/interested-creators", headers=auth_header(brand))
    assert responses.status_code == 200
    by_msg = {c["message"]: c for c in responses.json()["creators"]}
    assert by_msg["Happy to collaborate!"]["rate_card"]["items"][0]["price"] == 15000
    assert by_msg["Interested without rate card"]["rate_card"] is None

    # Brand checks full creator profile
    full_prof = await client.get(f"/ai/creators/{creator.id}", headers=auth_header(brand))
    assert full_prof.status_code == 200
    assert full_prof.json()["rate_card"]["items"][1]["price"] == 45000


async def test_creator_can_send_rate_card_in_chat(client, session_factory):
    brand = await make_user(session_factory, "b-chat-rc@example.com", "BRAND")
    await make_brand_profile(session_factory, brand.id, brand_name="ZenBrand")
    creator = await make_user(session_factory, "c-chat-rc@example.com", "INFLUENCER")
    await make_creator_profile(session_factory, creator.id, full_name="Maya")

    # Save rate card for creator
    await client.put(
        "/users/creator-profile/rate-card",
        json=SAMPLE_RATE_CARD,
        headers=auth_header(creator),
    )

    # Start a thread from brand side
    started = await client.post(
        "/messages/start",
        json={"creator_id": creator.id, "message": "Hi Maya, what are your rates?"},
        headers=auth_header(brand),
    )
    assert started.status_code == 200
    interest_id = started.json()["interest_id"]
    # Brand does not automatically get creator's private creator_rate_card field
    assert started.json()["creator_rate_card"] is None

    # Creator opens thread and sees their saved rate card ready to share
    creator_thread = await client.get(
        f"/messages/threads/{interest_id}", headers=auth_header(creator)
    )
    assert creator_thread.status_code == 200
    assert creator_thread.json()["creator_rate_card"]["currency"] == "INR"

    # Brand cannot send a rate card
    brand_attempt = await client.post(
        f"/messages/threads/{interest_id}",
        json={"body": "", "attach_saved_rate_card": True},
        headers=auth_header(brand),
    )
    assert brand_attempt.status_code == 403

    # Creator sends saved commercial rate card in chat
    sent = await client.post(
        f"/messages/threads/{interest_id}",
        json={"body": "", "attach_saved_rate_card": True},
        headers=auth_header(creator),
    )
    assert sent.status_code == 201
    assert "Commercial Rate Card" in sent.json()["body"]
    assert sent.json()["rate_card"]["items"][0]["deliverable"] == "Instagram Reel (60s)"

    # Brand reads the thread and sees the rate card on the message
    brand_thread = await client.get(
        f"/messages/threads/{interest_id}", headers=auth_header(brand)
    )
    assert brand_thread.status_code == 200
    last_msg = brand_thread.json()["messages"][-1]
    assert last_msg["rate_card"]["usage_rights_charge"] == SAMPLE_RATE_CARD["usage_rights_charge"]
