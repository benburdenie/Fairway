# Fairway ⛳

![CI](https://github.com/benburdenie/Fairway/actions/workflows/ci.yml/badge.svg)

AI-powered golf performance tracker. Log your rounds, track your stats, and get coaching insights from Claude.

**Stack:** FastAPI · PostgreSQL · React · TypeScript · Anthropic Claude · Docker

---

## Features

- **Round logging:** log full rounds with per-hole detail (strokes, putts, GIR, FIR, club selection, shot outcome)
- **Stats dashboard:** scoring average, handicap index estimate (WHS formula), GIR %, FIR %, putt average across all rounds
- **Trend charts:** score history line chart, game profile radar chart
- **AI coaching:** two Claude-powered modes:
  - *Single-round analysis:* targeted feedback on a specific round based on hole-by-hole data
  - *Trend analysis:* pattern recognition across your last N rounds, identifying chronic vs acute issues
- **Handicap estimation:** World Handicap System differential formula, using the best 40% of differentials × 0.96
- **JWT auth:** register, login, per-user data isolation

---

## Quickstart

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (includes Docker Compose)
- An [Anthropic API key](https://console.anthropic.com) (free tier works)

### 1. Clone the repo

```bash
git clone https://github.com/benburdenie/Fairway.git
cd Fairway/fairway
```

### 2. Add your API key

```bash
cp .env.example .env
```

Open `.env` and set your key:

```
ANTHROPIC_API_KEY=sk-ant-your-key-here
SECRET_KEY=any-random-string-here
```

### 3. Run everything

```bash
docker compose up --build
```

That's it. Docker starts Postgres, the API, and the dashboard together.

| Service | URL |
|---|---|
| Dashboard | http://localhost:5173 |
| API docs (Swagger) | http://localhost:8000/docs |
| API | http://localhost:8000 |

First boot takes ~2 minutes (Node install + Python deps). Subsequent starts are fast.

### Stopping

```bash
docker compose down
```

---

## Project structure

```
fairway/
├── api/                        # FastAPI backend
│   ├── app/
│   │   ├── main.py             # App entrypoint, CORS, lifespan
│   │   ├── config.py           # Pydantic settings (reads .env)
│   │   ├── db/database.py      # Async SQLAlchemy engine + session
│   │   ├── models/models.py    # ORM models (User, Round, HoleScore, Club, RoundInsight)
│   │   ├── schemas/schemas.py  # Pydantic request/response schemas
│   │   ├── routers/
│   │   │   ├── auth.py         # Register, login, JWT middleware
│   │   │   ├── rounds.py       # Round CRUD + trend stats
│   │   │   ├── insights.py     # Claude AI endpoints
│   │   │   └── clubs.py        # Club bag management
│   │   └── services/
│   │       └── insight_service.py  # Claude API integration + prompt logic
│   ├── tests/test_api.py       # pytest test suite (8 tests, SQLite in-memory)
│   ├── Dockerfile
│   └── requirements.txt
│
├── dashboard/                  # React + TypeScript frontend
│   ├── src/
│   │   ├── App.tsx             # Auth context + root view switching
│   │   ├── main.tsx            # Vite entry point
│   │   ├── lib/api.ts          # Typed fetch wrapper for all API calls
│   │   ├── types/index.ts      # Shared TypeScript types
│   │   └── components/
│   │       ├── Dashboard.tsx   # Main view (stats, charts, rounds list, AI panel)
│   │       ├── RoundDetail.tsx # Hole scorecard + per-round Claude coaching
│   │       ├── LogRoundModal.tsx # New round form
│   │       └── Login.tsx       # Auth screen
│   ├── index.html
│   ├── vite.config.ts
│   └── package.json
│
├── docker-compose.yml          # Runs db + api + dashboard together
├── .env.example
└── .gitignore
```

---

## API reference

Full interactive docs at `http://localhost:8000/docs` once running.

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Create account |
| POST | `/auth/login` | Get JWT token |

### Rounds
| Method | Endpoint | Description |
|---|---|---|
| POST | `/rounds/` | Log a new round |
| GET | `/rounds/` | List all rounds (paginated) |
| GET | `/rounds/{id}` | Full round + hole detail |
| DELETE | `/rounds/{id}` | Delete a round |
| GET | `/rounds/stats/trends` | Aggregate stats across recent rounds |

### AI Insights
| Method | Endpoint | Description |
|---|---|---|
| POST | `/insights/{round_id}/analyze` | Claude coaching for one round |
| POST | `/insights/trend-analysis` | Claude trend analysis across N rounds |
| GET | `/insights/{round_id}/history` | Past insights for a round |

### Clubs
| Method | Endpoint | Description |
|---|---|---|
| GET | `/clubs/` | List your bag |
| POST | `/clubs/` | Add a club |
| PUT | `/clubs/{id}` | Update a club |
| DELETE | `/clubs/{id}` | Remove a club |

---

## Running tests

```bash
cd api
pip install -r requirements.txt   # Python 3.11 or 3.12
pytest tests/ -v
```

Uses SQLite in memory, so no Postgres is needed. CI runs the API tests and a dashboard type-check and build on every push.

---

## Tech decisions

**Async SQLAlchemy + asyncpg:** FastAPI is async-native, so blocking the event loop on DB calls would defeat the point. Using `async_sessionmaker` and asyncpg means DB and Claude API calls can run concurrently without blocking.

**Persisted AI responses:** Claude API calls have latency and cost tokens. `RoundInsight` records cache the output so the dashboard can render past coaching instantly without re-calling the API.

**Two AI prompt modes:** single-round prompts catch acute issues in a specific round; trend prompts catch chronic patterns across sessions. Different context windows, different system instructions, different value.

**WHS handicap formula:** `differential = (113 / slope) × (score - course_rating)`. Index estimated as average of best 40% of differentials × 0.96, matching WHS spec for small sample sizes (< 20 rounds).
