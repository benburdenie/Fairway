from pydantic import BaseModel, EmailStr, Field, field_validator
from datetime import datetime
from typing import Optional
from app.models.models import ShotOutcome


# --- Auth ---

class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=8)

class UserOut(BaseModel):
    id: int
    username: str
    email: str
    handicap_index: Optional[float] = None
    created_at: datetime
    model_config = {"from_attributes": True}

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"

class TokenData(BaseModel):
    user_id: Optional[int] = None


# --- Hole Score ---

class HoleScoreCreate(BaseModel):
    hole_number: int = Field(..., ge=1, le=18)
    par: int = Field(..., ge=3, le=5)
    strokes: int = Field(..., ge=1, le=20)
    putts: Optional[int] = Field(None, ge=0, le=10)
    fairway_hit: Optional[bool] = None
    gir: Optional[bool] = None
    tee_shot_outcome: Optional[ShotOutcome] = None
    approach_distance_yards: Optional[int] = Field(None, ge=0, le=300)
    club_used_tee: Optional[str] = None
    club_used_approach: Optional[str] = None
    penalty_strokes: int = Field(0, ge=0)
    notes: Optional[str] = None

class HoleScoreOut(HoleScoreCreate):
    id: int
    round_id: int
    score_to_par: int
    score_label: str
    model_config = {"from_attributes": True}


# --- Round ---

class RoundCreate(BaseModel):
    course_name: str = Field(..., min_length=2, max_length=200)
    course_rating: Optional[float] = Field(None, ge=60.0, le=80.0)
    slope_rating: Optional[int] = Field(None, ge=55, le=155)
    tee_color: Optional[str] = None
    # 9-hole rounds are allowed, so the floor is one stroke per hole, not 50
    total_score: int = Field(..., ge=9, le=180)
    total_putts: Optional[int] = Field(None, ge=0, le=72)
    fairways_hit: Optional[int] = Field(None, ge=0, le=14)
    fairways_total: Optional[int] = Field(None, ge=0, le=14)
    greens_in_regulation: Optional[int] = Field(None, ge=0, le=18)
    weather_conditions: Optional[str] = None
    notes: Optional[str] = None
    played_at: datetime
    holes: list[HoleScoreCreate] = Field(default_factory=list)

    @field_validator("holes")
    @classmethod
    def validate_holes(cls, holes):
        if holes and len(holes) not in (9, 18):
            raise ValueError("Must provide exactly 9 or 18 holes, or none")
        numbers = [h.hole_number for h in holes]
        if len(numbers) != len(set(numbers)):
            raise ValueError("Duplicate hole numbers detected")
        return holes

class RoundOut(BaseModel):
    id: int
    user_id: int
    course_name: str
    course_rating: Optional[float]
    slope_rating: Optional[int]
    tee_color: Optional[str]
    total_score: int
    total_putts: Optional[int]
    fairways_hit: Optional[int]
    fairways_total: Optional[int]
    greens_in_regulation: Optional[int]
    weather_conditions: Optional[str]
    notes: Optional[str]
    played_at: datetime
    created_at: datetime
    score_differential: Optional[float]
    gir_percentage: Optional[float]
    fir_percentage: Optional[float]
    holes: list[HoleScoreOut] = []
    model_config = {"from_attributes": True}

class RoundSummary(BaseModel):
    id: int
    course_name: str
    total_score: int
    played_at: datetime
    score_differential: Optional[float]
    gir_percentage: Optional[float]
    fir_percentage: Optional[float]
    total_putts: Optional[int]
    model_config = {"from_attributes": True}


# --- Clubs ---

class ClubCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=50)
    typical_distance_yards: Optional[int] = Field(None, ge=10, le=400)
    club_type: Optional[str] = None

class ClubOut(ClubCreate):
    id: int
    user_id: int
    model_config = {"from_attributes": True}


# --- Insights ---

class InsightOut(BaseModel):
    id: int
    round_id: int
    insight_type: str
    content: str
    raw_stats: Optional[dict] = None
    prompt_tokens: Optional[int]
    completion_tokens: Optional[int]
    created_at: datetime
    model_config = {"from_attributes": True}


# --- Analytics ---

class TrendStats(BaseModel):
    rounds_analyzed: int
    scoring_avg: float
    best_score: int
    worst_score: int
    avg_putts: Optional[float]
    avg_gir_pct: Optional[float]
    avg_fir_pct: Optional[float]
    handicap_estimate: Optional[float]
    trend_direction: str  # "improving" | "declining" | "stable"
    score_trend_per_round: float
