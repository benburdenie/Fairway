import anthropic
import json
import logging
from app.models.models import Round, HoleScore
from app.config import settings

logger = logging.getLogger(__name__)

client = anthropic.AsyncAnthropic(api_key=settings.anthropic_api_key)


def _build_round_stats(round: Round) -> dict:
    """Extract structured stats from a round for the LLM prompt."""
    holes_data = []
    for h in round.holes:
        holes_data.append({
            "hole": h.hole_number,
            "par": h.par,
            "strokes": h.strokes,
            "score_label": h.score_label,
            "putts": h.putts,
            "fairway_hit": h.fairway_hit,
            "gir": h.gir,
            "tee_shot_outcome": h.tee_shot_outcome.value if h.tee_shot_outcome else None,
            "approach_distance_yards": h.approach_distance_yards,
            "club_tee": h.club_used_tee,
            "club_approach": h.club_used_approach,
            "penalty_strokes": h.penalty_strokes,
        })

    par3s = [h for h in round.holes if h.par == 3]
    par4s = [h for h in round.holes if h.par == 4]
    par5s = [h for h in round.holes if h.par == 5]

    return {
        "course": round.course_name,
        "date": round.played_at.strftime("%Y-%m-%d"),
        "total_score": round.total_score,
        "score_differential": round.score_differential,
        "total_putts": round.total_putts,
        "gir_percentage": round.gir_percentage,
        "fir_percentage": round.fir_percentage,
        "weather": round.weather_conditions,
        "avg_score_par3": round(sum(h.strokes for h in par3s) / len(par3s), 2) if par3s else None,
        "avg_score_par4": round(sum(h.strokes for h in par4s) / len(par4s), 2) if par4s else None,
        "avg_score_par5": round(sum(h.strokes for h in par5s) / len(par5s), 2) if par5s else None,
        "penalty_strokes_total": sum(h.penalty_strokes for h in round.holes),
        "holes": holes_data,
    }


def _build_trend_stats(rounds: list[Round]) -> dict:
    """Aggregate stats across multiple rounds for trend analysis."""
    scores = [r.total_score for r in rounds]
    putts = [r.total_putts for r in rounds if r.total_putts is not None]
    gir = [r.gir_percentage for r in rounds if r.gir_percentage is not None]
    fir = [r.fir_percentage for r in rounds if r.fir_percentage is not None]
    diffs = [r.score_differential for r in rounds if r.score_differential is not None]

    # Linear trend (positive = scores going up = declining, negative = improving)
    n = len(scores)
    trend = 0.0
    if n >= 3:
        xs = list(range(n))
        x_mean = sum(xs) / n
        y_mean = sum(scores) / n
        num = sum((xs[i] - x_mean) * (scores[i] - y_mean) for i in range(n))
        den = sum((xs[i] - x_mean) ** 2 for i in range(n))
        trend = round(num / den, 3) if den != 0 else 0.0

    handicap = None
    if len(diffs) >= 3:
        best_diffs = sorted(diffs)[:max(1, len(diffs) // 2)]
        handicap = round(sum(best_diffs) / len(best_diffs) * 0.96, 1)

    return {
        "rounds_analyzed": n,
        "courses": list({r.course_name for r in rounds}),
        "date_range": {
            "from": min(r.played_at for r in rounds).strftime("%Y-%m-%d"),
            "to": max(r.played_at for r in rounds).strftime("%Y-%m-%d"),
        },
        "scoring_avg": round(sum(scores) / n, 1),
        "best_score": min(scores),
        "worst_score": max(scores),
        "avg_putts": round(sum(putts) / len(putts), 1) if putts else None,
        "avg_gir_pct": round(sum(gir) / len(gir), 1) if gir else None,
        "avg_fir_pct": round(sum(fir) / len(fir), 1) if fir else None,
        "handicap_estimate": handicap,
        "score_trend_per_round": trend,
        "trend_direction": "improving" if trend < -0.3 else "declining" if trend > 0.3 else "stable",
    }


async def generate_round_insight(round: Round) -> tuple[str, int, int]:
    """Generate a single-round coaching insight using Claude."""
    stats = _build_round_stats(round)

    system_prompt = """You are a PGA-certified golf coach analyzing a player's round data. 
Your job is to provide honest, specific, actionable coaching feedback — not generic encouragement.

Guidelines:
- Lead with the 1-2 most impactful issues, backed by the data
- Reference specific holes or patterns when relevant
- Be direct. A player who hit 3/14 fairways doesn't need sympathy, they need a drill
- Suggest one specific practice focus and one on-course adjustment
- Keep the response to 3-4 concise paragraphs
- Use golf terminology naturally (GIR, FIR, scoring differential, etc.)
- Do not use bullet points — write in flowing coaching prose"""

    user_prompt = f"""Analyze this golf round and give me targeted coaching feedback:

{json.dumps(stats, indent=2)}

Focus on: what cost the most strokes, what the data reveals about the weakest part of this game, and what to work on next."""

    logger.info(f"Generating round insight for round_id={round.id}")

    message = await client.messages.create(
        model="claude-opus-4-5",
        max_tokens=800,
        system=system_prompt,
        messages=[{"role": "user", "content": user_prompt}],
    )

    content = message.content[0].text
    return content, message.usage.input_tokens, message.usage.output_tokens, stats


async def generate_trend_insight(rounds: list[Round]) -> tuple[str, int, int, dict]:
    """Generate a multi-round trend analysis using Claude."""
    stats = _build_trend_stats(rounds)

    system_prompt = """You are a performance analyst for a competitive golfer. You analyze trends across multiple rounds to identify systemic patterns — not just what happened in one round, but what keeps happening.

Guidelines:
- Identify the single biggest recurring issue holding back the scoring average
- Call out any patterns in specific par categories (par 3s, 4s, 5s) if data supports it
- Note whether the trend is encouraging or concerning, with evidence
- Recommend one technical focus and one course management adjustment
- Write like a coach talking to a motivated amateur, not a beginner
- 3-4 paragraphs, no bullet points"""

    user_prompt = f"""Analyze this player's performance trend across {stats['rounds_analyzed']} rounds:

{json.dumps(stats, indent=2)}

Identify the patterns, what's improving, what's consistently costing strokes, and where to focus next."""

    logger.info(f"Generating trend insight across {len(rounds)} rounds")

    message = await client.messages.create(
        model="claude-opus-4-5",
        max_tokens=900,
        system=system_prompt,
        messages=[{"role": "user", "content": user_prompt}],
    )

    content = message.content[0].text
    return content, message.usage.input_tokens, message.usage.output_tokens, stats
