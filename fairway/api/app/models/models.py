from sqlalchemy import (
    Column, Integer, String, Float, Boolean,
    ForeignKey, DateTime, Enum, Text, JSON
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.database import Base
import enum


class ShotOutcome(str, enum.Enum):
    fairway = "fairway"
    rough = "rough"
    bunker = "bunker"
    water = "water"
    ob = "ob"
    green = "green"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    email = Column(String(255), unique=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    handicap_index = Column(Float, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    rounds = relationship("Round", back_populates="user", cascade="all, delete-orphan")
    clubs = relationship("Club", back_populates="user", cascade="all, delete-orphan")


class Round(Base):
    __tablename__ = "rounds"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    course_name = Column(String(200), nullable=False)
    course_rating = Column(Float, nullable=True)
    slope_rating = Column(Integer, nullable=True)
    tee_color = Column(String(30), nullable=True)
    total_score = Column(Integer, nullable=False)
    total_putts = Column(Integer, nullable=True)
    fairways_hit = Column(Integer, nullable=True)
    fairways_total = Column(Integer, nullable=True)
    greens_in_regulation = Column(Integer, nullable=True)
    weather_conditions = Column(String(100), nullable=True)
    notes = Column(Text, nullable=True)
    played_at = Column(DateTime(timezone=True), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="rounds")
    holes = relationship("HoleScore", back_populates="round", cascade="all, delete-orphan", order_by="HoleScore.hole_number")
    insights = relationship("RoundInsight", back_populates="round", cascade="all, delete-orphan")

    @property
    def score_differential(self) -> float | None:
        if self.course_rating and self.slope_rating:
            return round((113 / self.slope_rating) * (self.total_score - self.course_rating), 1)
        return None

    @property
    def gir_percentage(self) -> float | None:
        if self.greens_in_regulation is not None:
            return round((self.greens_in_regulation / 18) * 100, 1)
        return None

    @property
    def fir_percentage(self) -> float | None:
        if self.fairways_hit is not None and self.fairways_total:
            return round((self.fairways_hit / self.fairways_total) * 100, 1)
        return None


class HoleScore(Base):
    __tablename__ = "hole_scores"

    id = Column(Integer, primary_key=True, index=True)
    round_id = Column(Integer, ForeignKey("rounds.id"), nullable=False)
    hole_number = Column(Integer, nullable=False)
    par = Column(Integer, nullable=False)
    strokes = Column(Integer, nullable=False)
    putts = Column(Integer, nullable=True)
    fairway_hit = Column(Boolean, nullable=True)
    gir = Column(Boolean, nullable=True)
    tee_shot_outcome = Column(Enum(ShotOutcome), nullable=True)
    approach_distance_yards = Column(Integer, nullable=True)
    club_used_tee = Column(String(50), nullable=True)
    club_used_approach = Column(String(50), nullable=True)
    penalty_strokes = Column(Integer, default=0)
    notes = Column(Text, nullable=True)

    round = relationship("Round", back_populates="holes")

    @property
    def score_to_par(self) -> int:
        return self.strokes - self.par

    @property
    def score_label(self) -> str:
        diff = self.score_to_par
        labels = {-3: "Albatross", -2: "Eagle", -1: "Birdie", 0: "Par", 1: "Bogey", 2: "Double Bogey"}
        return labels.get(diff, f"+{diff}" if diff > 0 else str(diff))


class Club(Base):
    __tablename__ = "clubs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String(50), nullable=False)
    typical_distance_yards = Column(Integer, nullable=True)
    club_type = Column(String(30), nullable=True)  # driver, iron, wedge, putter

    user = relationship("User", back_populates="clubs")


class RoundInsight(Base):
    __tablename__ = "round_insights"

    id = Column(Integer, primary_key=True, index=True)
    round_id = Column(Integer, ForeignKey("rounds.id"), nullable=False)
    insight_type = Column(String(50), nullable=False)  # "single_round" | "trend"
    prompt_tokens = Column(Integer, nullable=True)
    completion_tokens = Column(Integer, nullable=True)
    content = Column(Text, nullable=False)
    raw_stats = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    round = relationship("Round", back_populates="insights")
