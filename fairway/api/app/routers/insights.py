from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from sqlalchemy.orm import selectinload
from app.db.database import get_db
from app.models.models import Round, RoundInsight, User
from app.schemas.schemas import InsightOut
from app.routers.auth import get_current_user
from app.services.insight_service import generate_round_insight, generate_trend_insight
import logging

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/{round_id}/analyze", response_model=InsightOut)
async def analyze_round(
    round_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Generate an AI coaching insight for a specific round using Claude.
    
    This endpoint calls the Anthropic API to analyze hole-by-hole data
    and return personalized coaching feedback. Results are persisted to DB.
    """
    result = await db.execute(
        select(Round)
        .options(selectinload(Round.holes))
        .where(Round.id == round_id, Round.user_id == current_user.id)
    )
    round_obj = result.scalar_one_or_none()
    if not round_obj:
        raise HTTPException(status_code=404, detail="Round not found")

    if not round_obj.holes:
        raise HTTPException(
            status_code=422,
            detail="Round has no hole-by-hole data. Add hole scores to get AI insights."
        )

    try:
        content, prompt_tokens, completion_tokens, raw_stats = await generate_round_insight(round_obj)
    except Exception as e:
        logger.error(f"Claude API error for round {round_id}: {e}")
        raise HTTPException(status_code=502, detail="AI insight generation failed. Try again.")

    insight = RoundInsight(
        round_id=round_id,
        insight_type="single_round",
        content=content,
        prompt_tokens=prompt_tokens,
        completion_tokens=completion_tokens,
        raw_stats=raw_stats,
    )
    db.add(insight)
    await db.commit()
    await db.refresh(insight)

    logger.info(
        f"Generated insight for round {round_id} | "
        f"tokens: {prompt_tokens}+{completion_tokens}"
    )
    return insight


@router.post("/trend-analysis", response_model=InsightOut)
async def analyze_trends(
    last_n: int = 10,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Generate an AI trend analysis across the user's last N rounds.
    
    Identifies systemic patterns, improvement/decline trends, and
    provides targeted recommendations across multiple rounds.
    """
    result = await db.execute(
        select(Round)
        .options(selectinload(Round.holes))
        .where(Round.user_id == current_user.id)
        .order_by(desc(Round.played_at))
        .limit(last_n)
    )
    rounds = result.scalars().all()

    if len(rounds) < 3:
        raise HTTPException(
            status_code=422,
            detail=f"Need at least 3 rounds for trend analysis. You have {len(rounds)}."
        )

    # Use the first round as the anchor for the insight record
    anchor_round = rounds[0]

    try:
        content, prompt_tokens, completion_tokens, raw_stats = await generate_trend_insight(rounds)
    except Exception as e:
        logger.error(f"Claude API trend error for user {current_user.id}: {e}")
        raise HTTPException(status_code=502, detail="AI trend analysis failed. Try again.")

    insight = RoundInsight(
        round_id=anchor_round.id,
        insight_type="trend",
        content=content,
        prompt_tokens=prompt_tokens,
        completion_tokens=completion_tokens,
        raw_stats=raw_stats,
    )
    db.add(insight)
    await db.commit()
    await db.refresh(insight)
    return insight


@router.get("/{round_id}/history", response_model=list[InsightOut])
async def get_insight_history(
    round_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all previously generated insights for a round."""
    result = await db.execute(
        select(Round).where(Round.id == round_id, Round.user_id == current_user.id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Round not found")

    result = await db.execute(
        select(RoundInsight)
        .where(RoundInsight.round_id == round_id)
        .order_by(desc(RoundInsight.created_at))
    )
    return result.scalars().all()
