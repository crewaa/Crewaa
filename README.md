# Crewaa

**Crewaa** ([crewaa.in](https://crewaa.in)) is an AI-powered two-sided influencer marketing platform that connects **brands** and **creators (influencers)** across the full collaboration lifecycle—from verified social telemetry and AI-assisted matching to immutable deal negotiation, deliverable verification, and direct PDF invoicing.

> **Interview & Video Demo Guide:** For a complete interview storyline (30s / 2min / 5min pitches, architecture talking points, and Q&A) plus a scene-by-scene recording script covering every workflow, see **[docs/CREWAA-STORYLINE-AND-DEMO-GUIDE.md](docs/CREWAA-STORYLINE-AND-DEMO-GUIDE.md)**.

---

## Why Crewaa Exists

Influencer collaborations usually break in two places:
1. **Discovery on vanity metrics:** Brands struggle to distinguish authentic creator engagement from inflated follower counts, while creators receive untargeted cold outreach.
2. **No closed-loop workflow:** Once both sides want to collaborate, negotiations, deliverable approvals, and invoicing scatter across DMs and spreadsheets.

Crewaa solves both in one dark-mode workspace (**Web + Mobile + FastAPI Backend**):
- **Live telemetry + deterministic math first:** Instagram (Apify) and YouTube (YouTube Data API v3) stats are ingested in background jobs, and engagement benchmarks plus a **0–100 Authenticity Score** are computed in Python before any LLM runs.
- **Privacy-preserving AI matching:** Google Gemini (`gemini-2.5-flash` + `gemini-embedding-001` pre-filtering) ranks creators for brands and streams personalized, **anonymized** brand opportunities to creators—redacting brand identities until mutual interest is established.
- **End-to-end deal execution:** Once matched, both sides collaborate in one thread with real-time messaging, **immutable counter-offer chains**, deliverable submission & approval, **Decimal-exact PDF invoicing**, and **blinded mutual reviews**.

---

## Core Personas & End-to-End Workflows

| Persona | Key Workflows |
|---|---|
| **Creator (`INFLUENCER`)** | Sign up (Email/Password or Google OAuth) → Link Instagram/YouTube handles → Background scrape & **Authenticity Score (0–100)** → **AI Growth Analyzer** → Publish **Commercial Rate Card** → Browse streaming **Anonymized Brand Deals** & **Campaigns** → Apply with optional rate-card snapshot → Negotiate offers, submit deliverables, send PDF invoices, and leave blinded reviews |
| **Brand (`BRAND`)** | Sign up → Complete Brand Profile → Publish structured **Campaigns** → Run **AI Creator Discovery** (semantic pre-match + Gemini structured ranking) → Inspect creator analytics, authenticity breakdown & rate card → Accept interested creators (unlocking brand identity) → Chat, propose/accept deal offers, verify deliverables, mark invoices paid, and review |
| **Admin (`ADMIN`)** | Seeded via `backend/seed_admin.py` → Platform KPIs (`/dashboard/admin`) → User activation & CRUD → Trust & Safety moderation (manual verification, user reports, deal disputes) → AI Influencers waitlist management |

### All Platform Workflows (Quick Map for Demo Videos)
1. **Public Site & Waitlist:** `/` (Royal Peacock landing page), `/collabs`, `/grow`, `/ai-influencers` (waitlist), `/marketing-suite`, `/crew`.
2. **Auth & Per-Tab Multi-Account Sessions:** `/signup` (role split), `/signup/brand`, `/signup/influencer`, `/login`, `/set-password` — password visibility toggle (`Eye`/`EyeOff`) and per-tab `sessionStorage` + `x-refresh-token` isolation so Brand and Creator tabs can run side by side in the same browser.
3. **Creator Onboarding & Telemetry:** `/dashboard/influencer` → `/dashboard/profile` → `/dashboard/analytics/influencer` (Instagram + YouTube charts, data freshness, Authenticity Score).
4. **Creator AI & Commercials:** `/dashboard/influencer/growth-analyzer`, `/dashboard/commercials` (rate card editor), `/dashboard/influencer/deals` (NDJSON streaming deals + brand campaigns).
5. **Brand Campaigns & AI Discovery:** `/dashboard/brand` → `/dashboard/brand-profile` → `/dashboard/brand/campaigns` → `/dashboard/brand/discover` → `/dashboard/brand/creators/[id]`.
6. **Closed-Loop Deal Workspace:** `/dashboard/brand/interested` → `/dashboard/messages/[interestId]` (chat → immutable offers/counter-offers → deliverable verification → direct PDF invoice → blinded mutual reviews).
7. **Trust, Safety & Notifications:** Bidirectional blocks, confidential reports, deal disputes, manual verification, in-app notification bell, and rate-limited Resend email outbox with unsubscribe preferences.
8. **Admin Console:** `/dashboard/admin`, `/dashboard/admin/users`, `/dashboard/admin/trust`, `/dashboard/admin/waitlist`.
9. **Mobile App (`mobile/`):** Expo Router app covering discovery, campaigns, deals, rate card editor, chat, deliverables, and invoicing.
10. **AI Reliability & CI/CD:** Offline replay evals (`python -m evals.runner`), LLM-as-a-Judge calibration (`evals/calibration.py`), pytest suite, schema-parity checks, secret scan, Docker GHCR publishing, and weekly live drift evals.

---

## Tech Stack

- **Web Frontend (`frontend/`):** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui + Radix UI, Framer Motion, Recharts, Axios, Google OAuth, Sentry.
- **Mobile App (`mobile/`):** Expo 57 (Expo Router), React Native 0.86, TypeScript, NativeWind, TanStack Query, Expo SecureStore.
- **Backend (`backend/`):** FastAPI (async modular monolith), Python 3.12+, SQLAlchemy 2.0 (`asyncpg`), Alembic, PostgreSQL (Neon in production), Redis, Loguru, Sentry.
- **AI & Data Ingestion:** Google Gemini (`google-genai`), `gemini-embedding-001` semantic pre-matching, Apify Instagram Scraper, YouTube Data API v3, Resend email outbox.
- **DevOps & Quality:** Docker & Docker Compose, GitHub Actions CI/CD (`.github/workflows/ci.yml`, `evals-live.yml`, `keep-alive.yml`), Pytest + offline/live AI evals.

---

## Repository Structure

```text
.
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, CORS, request-id middleware, error handling
│   │   ├── core/                # Config, async DB engine, security (JWT/bcrypt), logging, Sentry
│   │   ├── common/              # Shared dependencies (get_db, get_current_user) & rate limiting
│   │   ├── migrations/          # Alembic database migrations
│   │   └── modules/             # auth, users, admin, ai, instagram, youtube, scraping,
│   │                            # campaigns, deals, messaging, notifications, trust,
│   │                            # authenticity, email, waitlist, health
│   ├── evals/                   # Golden cases, deterministic guardrails, LLM judge, calibration
│   ├── tests/                   # SQLite-backed async pytest suite
│   ├── Dockerfile               # Non-root production container image
│   └── seed_admin.py            # CLI script to seed an ADMIN account
├── frontend/
│   ├── app/                     # (landing-page), (auth), and (app)/dashboard routes
│   ├── components/              # UI primitives, site sections, auth, and deal workspace panels
│   └── lib/                     # Per-tab token storage, Axios refresh interceptor, typed API clients
├── mobile/                      # Expo / React Native companion app
├── docs/                        # Architecture, API, domain model, product, hardening & demo guides
├── docker-compose.yml           # Local backend + Postgres 16 + Redis 7 + evals profile
└── .github/workflows/           # CI tests/migrations/Docker build, live evals, keep-alive
```

---

## System Requirements

- **Node.js:** v22+ (tested with v24.12.0) & **pnpm** 10+
- **Python:** 3.11+ (3.12 recommended)
- **PostgreSQL:** 16+ (or SQLite for running the test suite)

---

## Getting Started Locally

### 1. Backend (FastAPI)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
```

Configure `backend/.env` with at minimum the required variables (`APP_NAME`, `ENV`, `DATABASE_URL`, `JWT_SECRET_KEY`, `JWT_ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES`, `REFRESH_TOKEN_EXPIRE_DAYS`, `GOOGLE_CLIENT_ID`). Example local DB URL:

```env
APP_NAME=crewaa
ENV=dev
DATABASE_URL=postgresql+asyncpg://postgres:password@localhost:5432/crewaa_db
JWT_SECRET_KEY=change-me-in-dev
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
REFRESH_TOKEN_EXPIRE_DAYS=7
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
```

Run migrations and start the API:

```bash
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

Seed an admin account (optional):

```bash
python seed_admin.py --email admin@crewaa.in --password "your-strong-password"
```

### 2. Frontend (Next.js)

```bash
cd frontend
pnpm install
pnpm dev
```

Set `NEXT_PUBLIC_API_URL=http://localhost:8000` and `NEXT_PUBLIC_GOOGLE_CLIENT_ID` in `frontend/.env.local`, then open [http://localhost:3000](http://localhost:3000).

### 3. Mobile (Expo / React Native)

```bash
cd mobile
npm install
npm start
```

### 4. Docker Compose (Backend + Postgres + Redis)

```bash
docker compose up --build
```

Run offline AI evals via Docker:

```bash
docker compose --profile evals run --rm evals
```

---

## Testing, Linting & AI Evaluations

```bash
# Backend unit & integration tests (SQLite-backed, no network required)
cd backend && pytest -q

# Offline AI prompt replay & deterministic guardrail evals
cd backend && python -m evals.runner

# Frontend typecheck, lint & production build
cd frontend && npx tsc --noEmit && pnpm lint && pnpm build
```

---

## Additional Documentation

- **[docs/CREWAA-STORYLINE-AND-DEMO-GUIDE.md](docs/CREWAA-STORYLINE-AND-DEMO-GUIDE.md)** — Interview storyline, pitch scripts, technical Q&A, and full scene-by-scene demo video script for all workflows.
- **[docs/01-product.md](docs/01-product.md)** — Product overview and personas.
- **[docs/02-architecture.md](docs/02-architecture.md)** — Runtime architecture and request flows.
- **[docs/03-domain-model.md](docs/03-domain-model.md)** — Database schema and migration history.
- **[docs/04-api.md](docs/04-api.md)** — Endpoint reference and auth boundaries.
- **[docs/05-ai-system.md](docs/05-ai-system.md)** — Gemini matching engines, prompts, and caching.
- **[docs/06-frontend.md](docs/06-frontend.md)** — Frontend routes, components, and session handling.
- **[docs/07-risks-and-gaps.md](docs/07-risks-and-gaps.md)** & **[docs/08-hardening-log.md](docs/08-hardening-log.md)** — Security audit findings and hardening log.
