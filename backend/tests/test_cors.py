"""Tests for CORS headers across normal, preflight, and unhandled-500 responses."""

import pytest
from httpx import ASGITransport, AsyncClient

from app.common.dependencies import get_db
from app.core.config import Settings
from app.main import app
from tests.conftest import auth_header, make_creator_profile, make_user

PROD_WWW_ORIGIN = "https://www.crewaa.in"
PROD_APEX_ORIGIN = "https://crewaa.in"


@pytest.fixture
async def error_client(session_factory):
    """HTTP client that surfaces the app's 500 handler instead of re-raising."""

    async def override_get_db():
        async with session_factory() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    transport = ASGITransport(app=app, raise_app_exceptions=False)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
    app.dependency_overrides.clear()


@pytest.mark.parametrize("origin", [PROD_WWW_ORIGIN, PROD_APEX_ORIGIN])
async def test_creator_profile_preflight_allows_production_origins(client, origin):
    res = await client.options(
        "/users/creator-profile",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "GET",
            "Access-Control-Request-Headers": "authorization,content-type",
        },
    )

    assert res.status_code == 200
    assert res.headers.get("access-control-allow-origin") == origin
    assert res.headers.get("access-control-allow-credentials") == "true"


async def test_creator_profile_get_includes_cors_headers(client, session_factory):
    creator = await make_user(session_factory, "cors-creator@example.com", "INFLUENCER")
    await make_creator_profile(session_factory, creator.id, full_name="Cors Creator")

    res = await client.get(
        "/users/creator-profile",
        headers={**auth_header(creator), "Origin": PROD_WWW_ORIGIN},
    )

    assert res.status_code == 200
    assert res.headers.get("access-control-allow-origin") == PROD_WWW_ORIGIN
    assert res.headers.get("access-control-allow-credentials") == "true"


async def test_unhandled_500_preserves_cors_headers_for_allowed_origin(error_client):
    @app.get("/_cors_500_test")
    async def boom():
        raise RuntimeError("simulated backend crash")

    try:
        res = await error_client.get(
            "/_cors_500_test",
            headers={"Origin": PROD_WWW_ORIGIN},
        )
        assert res.status_code == 500
        assert res.headers.get("access-control-allow-origin") == PROD_WWW_ORIGIN
        assert res.headers.get("access-control-allow-credentials") == "true"
        assert res.headers.get("vary") == "Origin"
        assert res.headers.get("x-request-id") == res.json()["request_id"]
    finally:
        app.router.routes = [
            r for r in app.router.routes if getattr(r, "path", None) != "/_cors_500_test"
        ]


async def test_unhandled_500_omits_cors_headers_for_disallowed_origin(error_client):
    @app.get("/_cors_500_disallowed_test")
    async def boom():
        raise RuntimeError("simulated backend crash")

    try:
        res = await error_client.get(
            "/_cors_500_disallowed_test",
            headers={"Origin": "https://evil.example"},
        )
        assert res.status_code == 500
        assert "access-control-allow-origin" not in res.headers
    finally:
        app.router.routes = [
            r for r in app.router.routes
            if getattr(r, "path", None) != "/_cors_500_disallowed_test"
        ]


async def test_creator_profile_tolerates_malformed_rate_card(client, session_factory):
    from sqlalchemy import select
    from app.modules.users.models import CreatorProfile

    creator = await make_user(session_factory, "legacy-rc@example.com", "INFLUENCER")
    profile = await make_creator_profile(session_factory, creator.id, full_name="Legacy")

    async with session_factory() as db:
        row = (
            await db.execute(select(CreatorProfile).where(CreatorProfile.id == profile.id))
        ).scalar()
        row.rate_card = {"items": "not-a-list"}
        await db.commit()

    res = await client.get(
        "/users/creator-profile",
        headers={**auth_header(creator), "Origin": PROD_WWW_ORIGIN},
    )

    assert res.status_code == 200
    assert res.json()["rate_card"] is None
    assert res.headers.get("access-control-allow-origin") == PROD_WWW_ORIGIN


def test_cors_origin_list_normalizes_slashes_quotes_and_spaces():
    cfg = Settings(
        app_name="test",
        env="test",
        database_url="sqlite+aiosqlite:///:memory:",
        jwt_secret_key="secret",
        jwt_algorithm="HS256",
        access_token_expire_minutes=60,
        refresh_token_expire_days=7,
        google_client_id="client-id",
        cors_origins=' "https://www.crewaa.in/", https://crewaa.in/ , ',
    )
    assert cfg.cors_origin_list == ["https://www.crewaa.in", "https://crewaa.in"]
