from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.database import get_db
from app.models.models import Club, User
from app.schemas.schemas import ClubCreate, ClubOut
from app.routers.auth import get_current_user

router = APIRouter()


@router.post("/", response_model=ClubOut, status_code=status.HTTP_201_CREATED)
async def add_club(
    payload: ClubCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    club = Club(user_id=current_user.id, **payload.model_dump())
    db.add(club)
    await db.commit()
    await db.refresh(club)
    return club


@router.get("/", response_model=list[ClubOut])
async def list_clubs(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Club).where(Club.user_id == current_user.id))
    return result.scalars().all()


@router.put("/{club_id}", response_model=ClubOut)
async def update_club(
    club_id: int,
    payload: ClubCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Club).where(Club.id == club_id, Club.user_id == current_user.id)
    )
    club = result.scalar_one_or_none()
    if not club:
        raise HTTPException(status_code=404, detail="Club not found")
    for k, v in payload.model_dump().items():
        setattr(club, k, v)
    await db.commit()
    await db.refresh(club)
    return club


@router.delete("/{club_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_club(
    club_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Club).where(Club.id == club_id, Club.user_id == current_user.id)
    )
    club = result.scalar_one_or_none()
    if not club:
        raise HTTPException(status_code=404, detail="Club not found")
    await db.delete(club)
    await db.commit()
