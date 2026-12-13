"""Tests for per-tab refresh/logout isolation via `x-refresh-token`."""

from jose import jwt

from app.core.config import settings
from app.modules.auth.service import create_setup_token
from tests.conftest import make_user


async def test_refresh_prefers_tab_header_over_shared_cookie(client, session_factory):
    """
    In a browser, cookies are shared across tabs while sessionStorage is per-tab.
    If tab 1 logs in as a brand and tab 2 logs in as a creator, tab 2 overwrites
    the shared cookie; tab 1's `x-refresh-token` header must still refresh the
    brand account rather than switching tab 1 to the creator.
    """
    brand = await make_user(session_factory, "tab-brand@example.com", "BRAND")
    creator = await make_user(session_factory, "tab-creator@example.com", "INFLUENCER")

    brand_login = await client.post(
        "/auth/login",
        json={"email": "tab-brand@example.com", "password": "correct-horse-battery"},
    )
    assert brand_login.status_code == 200
    brand_refresh = brand_login.json()["refresh_token"]

    creator_login = await client.post(
        "/auth/login",
        json={"email": "tab-creator@example.com", "password": "correct-horse-battery"},
    )
    assert creator_login.status_code == 200
    # Shared cookie now belongs to creator, not brand.
    assert client.cookies.get("refresh_token") == creator_login.json()["refresh_token"]

    refreshed = await client.post(
        "/auth/refresh",
        headers={"x-refresh-token": brand_refresh},
    )
    assert refreshed.status_code == 200
    assert refreshed.json()["role"] == "BRAND"
    claims = jwt.decode(
        refreshed.json()["access_token"],
        settings.jwt_secret_key,
        algorithms=[settings.jwt_algorithm],
    )
    assert claims["sub"] == str(brand.id)

    # Creator tab's refresh token still refreshes as creator.
    creator_refreshed = await client.post(
        "/auth/refresh",
        headers={"x-refresh-token": creator_login.json()["refresh_token"]},
    )
    assert creator_refreshed.status_code == 200
    assert creator_refreshed.json()["role"] == "INFLUENCER"
    creator_claims = jwt.decode(
        creator_refreshed.json()["access_token"],
        settings.jwt_secret_key,
        algorithms=[settings.jwt_algorithm],
    )
    assert creator_claims["sub"] == str(creator.id)


async def test_logout_with_tab_header_only_revokes_that_tabs_user(client, session_factory):
    await make_user(session_factory, "logout-brand@example.com", "BRAND")
    await make_user(session_factory, "logout-creator@example.com", "INFLUENCER")

    brand_login = await client.post(
        "/auth/login",
        json={"email": "logout-brand@example.com", "password": "correct-horse-battery"},
    )
    creator_login = await client.post(
        "/auth/login",
        json={"email": "logout-creator@example.com", "password": "correct-horse-battery"},
    )
    brand_refresh = brand_login.json()["refresh_token"]
    creator_refresh = creator_login.json()["refresh_token"]

    # Brand tab logs out even though shared cookie belongs to creator.
    res = await client.post("/auth/logout", headers={"x-refresh-token": brand_refresh})
    assert res.status_code == 204

    # Brand's refresh token is now revoked, while creator's still works.
    assert (
        await client.post("/auth/refresh", headers={"x-refresh-token": brand_refresh})
    ).status_code == 401
    assert (
        await client.post("/auth/refresh", headers={"x-refresh-token": creator_refresh})
    ).status_code == 200


async def test_set_password_returns_refresh_token_in_body(client, session_factory):
    await make_user(session_factory, "google-tab@example.com", "INFLUENCER", password=None)
    setup_token = create_setup_token("google-tab@example.com", "INFLUENCER")

    res = await client.post(
        "/auth/set-password",
        json={"setup_token": setup_token, "password": "a-strong-password"},
    )
    assert res.status_code == 200
    assert res.json()["refresh_token"]
