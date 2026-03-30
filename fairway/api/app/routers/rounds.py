from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from sqlalchemy.orm import selectinload
from app.db.database import get_db
from app.models.models import Round, HoleScore
from app.schemas.schemas import RoundCreate, RoundOut, RoundSummary, TrendStats
from app.routers.auth import get_current_user
from app.models.models import User
import logging

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/", response_model=RoundOut, status_code=status.HTTP_201_CREATED)
async def create_round(
    payload: RoundCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Log a new golf round with optional per-hole detail."""
    round_obj = Round(
        user_id=current_user.id,
        course_name=payload.course_name,
        course_rating=payload.course_rating,
        slope_rating=payload.slope_rating,
        tee_color=payload.tee_color,
        total_score=payload.total_score,
        total_putts=payload.total_putts,
        fairways_hit=payload.fairways_hit,
        fairways_total=payload.fairways_total,
        greens_in_regulation=payload.greens_in_regulation,
        weather_conditions=payload.weather_conditions,
        notes=payload.notes,
        played_at=payload.played_at,
    )
    db.add(round_obj)
    await db.flush()

    for hole_data in payload.holes:
        hole = HoleScore(round_id=round_obj.id, **hole_data.model_dump())
        db.add(hole)

    await db.commit()
    await db.refresh(round_obj)

    result = await db.execute(
        select(Round).options(selectinload(Round.holes)).where(Round.id == round_obj.id)
    )
    return result.scalar_one()


@router.get("/", response_model=list[RoundSummary])
async def list_rounds(
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all rounds for the authenticated user, newest first."""
    result = await db.execute(
        select(Round)
        .where(Round.user_id == current_user.id)
        .order_by(desc(Round.played_at))
        .limit(limit)
        .offset(offset)
    )
    return result.scalars().all()


@router.get("/{round_id}", response_model=RoundOut)
async def get_round(
    round_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a single round with full hole-by-hole detail."""
    result = await db.execute(
        select(Round)
        .options(selectinload(Round.holes))
        .where(Round.id == round_id, Round.user_id == current_user.id)
    )
    round_obj = result.scalar_one_or_none()
    if not round_obj:
        raise HTTPException(status_code=404, detail="Round not found")
    return round_obj


@router.delete("/{round_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_round(
    round_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Round).where(Round.id == round_id, Round.user_id == current_user.id)
    )
    round_obj = result.scalar_one_or_none()
    if not round_obj:
        raise HTTPException(status_code=404, detail="Round not found")
    await db.delete(round_obj)
    await db.commit()


@router.get("/stats/trends", response_model=TrendStats)
async def get_trends(
    last_n: int = Query(10, ge=3, le=50, description="Number of recent rounds to analyze"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return aggregate scoring trends for the user's recent rounds."""
    from app.services.insight_service import _build_trend_stats

    result = await db.execute(
        select(Round)
        .where(Round.user_id == current_user.id)
        .order_by(desc(Round.played_at))
        .limit(last_n)
    )
    rounds = result.scalars().all()

    if len(rounds) < 3:
        raise HTTPException(
            status_code=422,
            detail="Need at least 3 rounds to compute trends"
        )

    stats = _build_trend_stats(rounds)
    return TrendStats(**stats)
