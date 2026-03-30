# ⛳ Fairway — Golf Round Analyzer API

A production-ready REST API for tracking golf rounds and generating AI-powered coaching insights. Built with **FastAPI**, **PostgreSQL**, and **Anthropic Claude**.

## What it does

Log your golf rounds — full scorecard or just the headline numbers — and get back targeted, data-driven coaching feedback from Claude. The AI doesn't give generic encouragement. It reads your actual stats and tells you what's costing you strokes.

**Core features:**
- Full round logging with per-hole detail (strokes, putts, GIR, FIR, shot outcome, club selection)
- Handicap index estimation using the World Handicap System differential formula
- Trend analysis across multiple rounds (scoring average, GIR %, FIR %, putt average)
- Two AI insight modes: single-round coaching and multi-round pattern analysis
- JWT authentication with bcrypt password hashing
- Async throughout — SQLAlchemy 2.0 async + asyncpg driver

---

## Tech stack

| Layer | Tech |
|---|---|
| API | FastAPI 0.115, Python 3.12 |
| ORM | SQLAlchemy 2.0 (async) |
| Database | PostgreSQL 16 (asyncpg driver) |
| AI | Anthropic Claude (claude-opus-4-5) |
| Auth | JWT via python-jose, bcrypt via passlib |
| Containers | Docker + Docker Compose |
| Testing | pytest + pytest-asyncio + httpx |

---

## Quickstart

**Prerequisites:** Docker and Docker Compose installed.

```bash
git clone https://github.com/yourusername/fairway-api
cd fairway-api

# Add your Anthropic API key
cp .env.example .env
# Edit .env → set ANTHROPIC_API_KEY=sk-ant-...

# Start Postgres + API
docker compose up --build

# API is live at http://localhost:8000
# Interactive docs at http://localhost:8000/docs
```

**.env.example:**
```
DATABASE_URL=postgresql+asyncpg://postgres:postgres@db:5432/golf_analyzer
ANTHROPIC_API_KEY=sk-ant-your-key-here
SECRET_KEY=change-me-in-production
```

---

## API overview

### Auth
```
POST /auth/register    Register a new user
POST /auth/login       Get a JWT token (OAuth2 form)
```

### Rounds
```
POST   /rounds/              Log a new round (with optional hole data)
GET    /rounds/              List all rounds (paginated)
GET    /rounds/{id}          Get full round with per-hole detail
DELETE /rounds/{id}          Delete a round
GET    /rounds/stats/trends  Aggregate stats across recent rounds
```

### AI Insights
```
POST /insights/{round_id}/analyze   Generate Claude coaching for one round
POST /insights/trend-analysis       Generate Claude trend analysis (N rounds)
GET  /insights/{round_id}/history   Get past insights for a round
```

### Clubs
```
GET    /clubs/        List your bag
POST   /clubs/        Add a club with typical distance
PUT    /clubs/{id}    Update a club
DELETE /clubs/{id}    Remove a club
```

---

## Example: log a round with hole data

```bash
curl -X POST http://localhost:8000/rounds/ \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "course_name": "Sun Peaks Golf",
    "total_score": 82,
    "played_at": "2024-08-15T10:00:00Z",
    "total_putts": 34,
    "fairways_hit": 7,
    "fairways_total": 14,
    "greens_in_regulation": 9,
    "course_rating": 71.2,
    "slope_rating": 128,
    "holes": [
      {"hole_number": 1, "par": 4, "strokes": 5, "putts": 2, "fairway_hit": false, "gir": false, "tee_shot_outcome": "rough"},
      {"hole_number": 2, "par": 3, "strokes": 3, "putts": 1, "gir": true},
      ...
    ]
  }'
```

## Example: get AI coaching on that round

```bash
curl -X POST http://localhost:8000/insights/1/analyze \
  -H "Authorization: Bearer $TOKEN"
```

**Response:**
```json
{
  "content": "Your round at Sun Peaks was held back primarily by tee-to-green consistency off the tee. Hitting only 7 of 14 fairways meant you were scrambling from rough on more than half your par-4s, and with a GIR of only 50%, you were giving yourself very little opportunity to make par without holing pressure putts...",
  "prompt_tokens": 892,
  "completion_tokens": 318,
  "insight_type": "single_round"
}
```

---

## Running tests

```bash
pip install -r requirements.txt
pip install aiosqlite  # for in-memory SQLite test DB
pytest tests/ -v
```

The test suite uses SQLite in-memory so no Postgres is needed. Tests cover registration, login, duplicate prevention, round CRUD, hole validation, club CRUD, and auth enforcement.

---

## Design decisions worth noting

**Why async SQLAlchemy?** FastAPI is async-native. Using `asyncpg` and `async_sessionmaker` means I/O-bound DB operations don't block the event loop — important when calls to the Claude API are also happening concurrently.

**Why store AI responses?** Anthropic API calls have latency and cost. Persisting `RoundInsight` records means the frontend can show historical coaching without re-calling the API. The `getInsightHistory` endpoint lets the dashboard render cached results instantly.

**Why two AI modes?** Single-round insights catch acute problems ("you 3-putted 6 times this round"). Trend analysis catches chronic ones ("your GIR has dropped 8 points over the last 10 rounds"). Different prompts, different value.

**Handicap calculation:** Uses the WHS differential formula: `(113 / slope) × (score - course_rating)`. Estimated index is the average of the best 40% of differentials × 0.96, matching the WHS spec for small sample sizes.
