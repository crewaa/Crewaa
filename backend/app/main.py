import time
import uuid

from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response

from app.common.dependencies import get_current_user
from app.core.config import settings
from app.core.database import AsyncSessionLocal
from app.core.logging import logger
from app.core.observability import capture, init_error_tracking, note_request
from app.modules.users.models import User
from app.modules.scraping.service import reap_stalled_jobs
from app.modules.auth.router import router as auth_router
from app.modules.health.router import router as health_router
from app.modules.users.router import router as users_router
from app.modules.instagram.routes.instagram import router as instagram_router
from app.modules.youtube.routes import router as youtube_router
from app.modules.ai.router import router as ai_router
from app.modules.admin.router import router as admin_router
from app.modules.campaigns.router import router as campaigns_router
from app.modules.messaging.router import router as messaging_router
from app.modules.notifications.router import router as notifications_router
from app.modules.trust.router import router as trust_router
from app.modules.trust.admin_router import router as trust_admin_router
from app.modules.deals.offer_router import router as deal_terms_router
from app.modules.authenticity.router import router as authenticity_router
from app.modules.scraping.refresh import router as refresh_router
from app.modules.waitlist.router import router as waitlist_router
from app.modules.email.router import router as email_router
from app.modules.ai.eval_router import eval_router


# Before the app is built, so the ASGI integration wraps everything below.
_error_tracking_enabled = init_error_tracking()

app = FastAPI(title=settings.app_name)


def _cors_headers_for(request: Request) -> dict[str, str]:
    """
    Mirror CORSMiddleware headers for error responses built outside user_middleware.

    FastAPI attaches `@app.exception_handler(Exception)` to Starlette's
    `ServerErrorMiddleware`, which wraps outside `CORSMiddleware`. Without
    these headers on the 500 fallback, browsers block the error response as a
    CORS failure and hide the underlying 500 from the client.
    """
    origin = request.headers.get("origin")
    if not origin:
        return {}
    allowed_origins = settings.cors_origin_list
    if "*" not in allowed_origins and origin not in allowed_origins:
        return {}
    return {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Credentials": "true",
        "Vary": "Origin",
    }


@app.middleware("http")
async def request_context(request: Request, call_next):
    """
    Attach a request id and emit one structured access log line per request.

    Without this there is no way to correlate a user's report with server logs,
    and no visibility into which endpoints are slow.
    """
    request_id = request.headers.get("x-request-id") or uuid.uuid4().hex[:12]
    request.state.request_id = request_id
    # Same id as the access log line below, so an issue points at real logs.
    note_request(request_id)

    started = time.perf_counter()
    try:
        response = await call_next(request)
    except Exception:
        duration_ms = (time.perf_counter() - started) * 1000
        logger.exception(
            "request_id={} {} {} -> unhandled exception after {:.1f}ms",
            request_id, request.method, request.url.path, duration_ms,
        )
        raise

    duration_ms = (time.perf_counter() - started) * 1000
    response.headers["X-Request-ID"] = request_id

    # Health checks are frequent and uninteresting; keep them at debug.
    log = logger.debug if request.url.path == "/health" else logger.info
    log(
        "request_id={} {} {} {} {:.1f}ms",
        request_id, request.method, request.url.path,
        response.status_code, duration_ms,
    )
    return response


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    """
    Catch-all so an unexpected error returns a clean JSON body and a traceable
    id, instead of leaking a stack trace or an empty 500 to the browser.
    """
    request_id = getattr(request.state, "request_id", "unknown")
    logger.exception("request_id={} unhandled error on {}", request_id, request.url.path)
    # Handling the exception here stops it propagating to the ASGI integration,
    # so report it explicitly or the tracker stays silent. See observability.capture.
    capture(exc, request_id)
    return JSONResponse(
        status_code=500,
        content={
            "detail": "An unexpected error occurred. Please try again.",
            "request_id": request_id,
        },
        headers={
            "X-Request-ID": request_id,
            **_cors_headers_for(request),
        },
    )


# Registered after `request_context` so CORSMiddleware sits outermost among
# user_middleware (Starlette prepends each `add_middleware` call).
# Origins come from config (CORS_ORIGINS, comma-separated) so that adding an
# environment is a config change rather than a code deploy.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def log_startup_configuration():
    """Surface which optional integrations are actually usable at boot."""
    missing = [
        name for name, value in (
            ("GEMINI_API_KEY", settings.gemini_api_key),
            ("APIFY_TOKEN", settings.apify_token),
            ("YOUTUBE_API_KEY", settings.youtube_api_key),
        ) if not value
    ]
    logger.info("{} starting (env={})", settings.app_name, settings.env)
    # Said out loud because a tracker everyone believes is running, but which is
    # silently disabled, is worse than having none at all.
    logger.info(
        "Error tracking {}",
        "enabled" if _error_tracking_enabled else "disabled (no SENTRY_DSN)",
    )
    if missing:
        logger.warning(
            "Optional integrations disabled, missing config: {}", ", ".join(missing)
        )

    # Scrapes are in-process background tasks, so anything a previous process
    # had in flight died with it. Clear those out now rather than leaving
    # creators watching a spinner that resolves only when they happen to poll.
    try:
        async with AsyncSessionLocal() as db:
            await reap_stalled_jobs(db)
    except Exception as e:
        # Never let housekeeping stop the app from booting.
        logger.warning("Startup scrape-job sweep failed: {}", e)


app.include_router(auth_router)
app.include_router(health_router)
app.include_router(users_router)
app.include_router(instagram_router)
app.include_router(youtube_router)
app.include_router(ai_router)
app.include_router(admin_router)
app.include_router(campaigns_router)
app.include_router(messaging_router)
app.include_router(deal_terms_router)
app.include_router(notifications_router)
app.include_router(trust_router)
app.include_router(trust_admin_router)
app.include_router(authenticity_router)
app.include_router(refresh_router)
app.include_router(waitlist_router)
app.include_router(email_router)
app.include_router(eval_router)


@app.get("/proxy/image")
async def proxy_image(
    url: str,
    current_user: User = Depends(get_current_user),
):
    if not (url.startswith("http://") or url.startswith("https://")):
        return Response(status_code=400)
    import httpx
    async with httpx.AsyncClient() as client:
        try:
            resp = await client.get(url, headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                "Accept": "image/*",
            })
            if resp.status_code != 200:
                return Response(status_code=resp.status_code)
            return Response(
                content=resp.content,
                media_type=resp.headers.get("content-type", "image/jpeg"),
                headers={
                    "Cache-Control": "public, max-age=86400",
                    "Cross-Origin-Resource-Policy": "cross-origin",
                    "Access-Control-Allow-Origin": "*",
                },
            )
        except Exception:
            return Response(status_code=502)

