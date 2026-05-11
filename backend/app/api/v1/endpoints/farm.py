from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from typing import Optional

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.farm import Farm, Loft, Cage, UserLoftAssignment
from app.models.pigeon import Pigeon
from app.schemas import (FarmCreate, FarmOut, LoftCreate, LoftOut, CageCreate, CageOut,
                         UserLoftAssign, PaginatedResponse)

router = APIRouter(prefix="/farm", tags=["鸽舍管理"])


# ---- Farms ----
@router.get("/farms", response_model=list[FarmOut])
async def list_farms(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    result = await db.execute(select(Farm).order_by(Farm.created_at.desc()))
    farms = result.scalars().all()
    out = []
    for f in farms:
        loft_count = await db.execute(select(func.count(Loft.id)).where(Loft.farm_id == f.id))
        out.append(FarmOut(
            id=str(f.id), name=f.name, address=f.address,
            contact_person=f.contact_person, contact_phone=f.contact_phone,
            created_at=f.created_at, loft_count=loft_count.scalar()
        ))
    return out


@router.post("/farms", response_model=FarmOut)
async def create_farm(data: FarmCreate, db: AsyncSession = Depends(get_db),
                      current_user: User = Depends(get_current_user)):
    if current_user.role not in ("admin", "manager"):
        raise HTTPException(status_code=403, detail="权限不足")
    farm = Farm(**data.model_dump())
    db.add(farm)
    await db.commit()
    await db.refresh(farm)
    return FarmOut(id=str(farm.id), **data.model_dump(), created_at=farm.created_at, loft_count=0)


@router.put("/farms/{farm_id}", response_model=FarmOut)
async def update_farm(farm_id: str, data: FarmCreate, db: AsyncSession = Depends(get_db),
                      current_user: User = Depends(get_current_user)):
    if current_user.role not in ("admin", "manager"):
        raise HTTPException(status_code=403, detail="权限不足")
    result = await db.execute(select(Farm).where(Farm.id == farm_id))
    farm = result.scalar_one_or_none()
    if not farm:
        raise HTTPException(status_code=404, detail="基地不存在")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(farm, key, value)
    await db.commit()
    return FarmOut(id=str(farm.id), name=farm.name, address=farm.address,
                   contact_person=farm.contact_person, contact_phone=farm.contact_phone,
                   created_at=farm.created_at, loft_count=0)


# ---- Lofts ----
@router.get("/lofts", response_model=list[LoftOut])
async def list_lofts(farm_id: Optional[str] = None, db: AsyncSession = Depends(get_db),
                     current_user: User = Depends(get_current_user)):
    query = select(Loft)
    if farm_id:
        query = query.where(Loft.farm_id == farm_id)
    result = await db.execute(query.order_by(Loft.name))
    lofts = result.scalars().all()
    out = []
    for l in lofts:
        cage_count = await db.execute(select(func.count(Cage.id)).where(Cage.loft_id == l.id))
        out.append(LoftOut(
            id=str(l.id), farm_id=str(l.farm_id), name=l.name, loft_type=l.loft_type,
            capacity=l.capacity, description=l.description, created_at=l.created_at,
            cage_count=cage_count.scalar()
        ))
    return out


@router.post("/lofts", response_model=LoftOut)
async def create_loft(data: LoftCreate, db: AsyncSession = Depends(get_db),
                      current_user: User = Depends(get_current_user)):
    if current_user.role not in ("admin", "manager"):
        raise HTTPException(status_code=403, detail="权限不足")
    loft = Loft(**data.model_dump())
    db.add(loft)
    await db.commit()
    await db.refresh(loft)
    return LoftOut(id=str(loft.id), farm_id=str(loft.farm_id), name=loft.name,
                   loft_type=loft.loft_type, capacity=loft.capacity,
                   description=loft.description, created_at=loft.created_at, cage_count=0)


@router.put("/lofts/{loft_id}", response_model=LoftOut)
async def update_loft(loft_id: str, data: LoftCreate, db: AsyncSession = Depends(get_db),
                      current_user: User = Depends(get_current_user)):
    if current_user.role not in ("admin", "manager"):
        raise HTTPException(status_code=403, detail="权限不足")
    result = await db.execute(select(Loft).where(Loft.id == loft_id))
    loft = result.scalar_one_or_none()
    if not loft:
        raise HTTPException(status_code=404, detail="鸽舍不存在")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(loft, key, value)
    await db.commit()
    cage_count = await db.execute(select(func.count(Cage.id)).where(Cage.loft_id == loft_id))
    return LoftOut(id=str(loft.id), farm_id=str(loft.farm_id), name=loft.name,
                   loft_type=loft.loft_type, capacity=loft.capacity,
                   description=loft.description, created_at=loft.created_at,
                   cage_count=cage_count.scalar())


# ---- Cages ----
@router.get("/cages", response_model=list[CageOut])
async def list_cages(loft_id: Optional[str] = None, db: AsyncSession = Depends(get_db),
                     current_user: User = Depends(get_current_user)):
    query = select(Cage)
    if loft_id:
        query = query.where(Cage.loft_id == loft_id)
    result = await db.execute(query.order_by(Cage.row_position, Cage.col_position))
    cages = result.scalars().all()
    out = []
    for c in cages:
        pigeon_count = await db.execute(select(func.count(Pigeon.id)).where(Pigeon.cage_id == c.id))
        pigeon_result = await db.execute(select(Pigeon).where(Pigeon.cage_id == c.id))
        pigeons = [{"id": str(p.id), "ring_number": p.ring_number, "auto_id": p.auto_id,
                     "color": p.color, "gender": p.gender}
                    for p in pigeon_result.scalars().all()]
        out.append(CageOut(
            id=str(c.id), loft_id=str(c.loft_id), cage_number=c.cage_number,
            row_position=c.row_position, col_position=c.col_position,
            max_capacity=c.max_capacity, notes=c.notes, status=c.status,
            pigeon_count=pigeon_count.scalar(), pigeons=pigeons
        ))
    return out


@router.post("/cages/batch", response_model=list[CageOut])
async def create_cages_batch(data: CageCreate, count: int = Query(1, ge=1, le=500),
                             db: AsyncSession = Depends(get_db),
                             current_user: User = Depends(get_current_user)):
    """Batch create cages with sequential numbering."""
    if current_user.role not in ("admin", "manager"):
        raise HTTPException(status_code=403, detail="权限不足")

    # Get existing max row/col for this loft
    max_result = await db.execute(
        select(func.max(Cage.row_position)).where(Cage.loft_id == data.loft_id)
    )
    max_row = max_result.scalar() or 0
    max_col_result = await db.execute(
        select(func.max(Cage.col_position)).where(Cage.loft_id == data.loft_id, Cage.row_position == max_row)
    )
    max_col = max_col_result.scalar() or 0

    created = []
    for i in range(count):
        col = max_col + 1
        if col > 20:  # start new row
            max_row += 1
            col = 1
        max_col = col
        cage = Cage(
            loft_id=data.loft_id,
            cage_number=f"{data.cage_number}-{max_row:02d}-{col:02d}",
            row_position=max_row,
            col_position=col,
            max_capacity=data.max_capacity,
            notes=data.notes
        )
        db.add(cage)
        created.append(cage)

    # Update loft capacity
    loft_result = await db.execute(select(Loft).where(Loft.id == data.loft_id))
    loft = loft_result.scalar_one_or_none()
    if loft:
        total_result = await db.execute(select(func.count(Cage.id)).where(Cage.loft_id == data.loft_id))
        loft.capacity = total_result.scalar() + count
        db.add(loft)

    await db.commit()
    return [CageOut(id=str(c.id), loft_id=str(c.loft_id), cage_number=c.cage_number,
                    row_position=c.row_position, col_position=c.col_position,
                    max_capacity=c.max_capacity, notes=c.notes, status=c.status,
                    pigeon_count=0, pigeons=[]) for c in created]


@router.put("/cages/{cage_id}", response_model=CageOut)
async def update_cage(cage_id: str, data: CageCreate, db: AsyncSession = Depends(get_db),
                      current_user: User = Depends(get_current_user)):
    if current_user.role not in ("admin", "manager"):
        raise HTTPException(status_code=403, detail="权限不足")
    result = await db.execute(select(Cage).where(Cage.id == cage_id))
    cage = result.scalar_one_or_none()
    if not cage:
        raise HTTPException(status_code=404, detail="笼位不存在")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(cage, key, value)
    await db.commit()
    pigeon_count = await db.execute(select(func.count(Pigeon.id)).where(Pigeon.cage_id == cage_id))
    return CageOut(id=str(cage.id), loft_id=str(cage.loft_id), cage_number=cage.cage_number,
                   row_position=cage.row_position, col_position=cage.col_position,
                   max_capacity=cage.max_capacity, notes=cage.notes, status=cage.status,
                   pigeon_count=pigeon_count.scalar(), pigeons=[])


# ---- User-Loft Assignments ----
@router.post("/assignments")
async def assign_user_to_loft(data: UserLoftAssign, db: AsyncSession = Depends(get_db),
                               current_user: User = Depends(get_current_user)):
    if current_user.role not in ("admin", "manager"):
        raise HTTPException(status_code=403, detail="权限不足")
    existing = await db.execute(
        select(UserLoftAssignment).where(
            and_(UserLoftAssignment.user_id == data.user_id, UserLoftAssignment.loft_id == data.loft_id)
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="已分配")
    assignment = UserLoftAssignment(user_id=data.user_id, loft_id=data.loft_id)
    db.add(assignment)
    await db.commit()
    return {"message": "分配成功"}


@router.delete("/assignments/{assignment_id}")
async def remove_assignment(assignment_id: str, db: AsyncSession = Depends(get_db),
                            current_user: User = Depends(get_current_user)):
    if current_user.role not in ("admin", "manager"):
        raise HTTPException(status_code=403, detail="权限不足")
    result = await db.execute(select(UserLoftAssignment).where(UserLoftAssignment.id == assignment_id))
    assignment = result.scalar_one_or_none()
    if not assignment:
        raise HTTPException(status_code=404, detail="分配记录不存在")
    await db.delete(assignment)
    await db.commit()
    return {"message": "已取消分配"}
