from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from app.db.database import engine, Base
from app.routers import rounds, clubs, insights, auth
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting Golf Analyzer API...")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    logger.info("Shutting down...")


app = FastAPI(
    title="Golf Round Analyzer API",
    description="""
    A backend API for tracking golf rounds and generating AI-powered performance insights.
    
    ## Features
    - Log and query golf rounds with per-hole detail
    - Track club usage, distances, and shot outcomes
    - AI-powered coaching insights via Claude (Anthropic)
    - Trend analysis across rounds (GIR, FIR, putts, scoring avg)
    - Handicap index estimation (World Handicap System)
    """,
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/auth", tags=["auth"])
app.include_router(rounds.router, prefix="/rounds", tags=["rounds"])
app.include_router(clubs.router, prefix="/clubs", tags=["clubs"])
app.include_router(insights.router, prefix="/insights", tags=["insights"])


@app.get("/health")
async def health_check():
    return {"status": "ok", "service": "golf-analyzer-api"}
