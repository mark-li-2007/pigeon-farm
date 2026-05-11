from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import Optional

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.breeding import Pairing, EggRecord, HatchingRecord
from app.models.pigeon import Pigeon
from app.models.farm import Cage
from app.schemas import (PairingCreate, PairingOut, EggRecordCreate, EggRecordOut,
                         HatchingRecordCreate, HatchingRecordOut)

router = APIRouter(prefix="/breeding", tags=["配对繁殖"])


@router.get("/pairings", response_model=list[PairingOut])
async def list_pairings(status: Optional[str] = None, db: AsyncSession = Depends(get_db),
                        current_user: User = Depends(get_current_user)):
    query = select(Pairing)
    if status:
        query = query.where(Pairing.status == status)
    result = await db.execute(query.order_by(Pairing.pairing_date.desc()))
    pairings = result.scalars().all()

    out = []
    for p in pairings:
        male = await db.execute(select(Pigeon).where(Pigeon.id == p.male_pigeon_id))
        female = await db.execute(select(Pigeon).where(Pigeon.id == p.female_pigeon_id))
        cage = await db.execute(select(Cage).where(Cage.id == p.cage_id))
        m = male.scalar_one_or_none()
        f = female.scalar_one_or_none()
        c = cage.scalar_one_or_none()
        out.append(PairingOut(
            id=str(p.id),
            male_pigeon_id=str(p.male_pigeon_id),
            male_ring=m.ring_number if m else None,
            female_pigeon_id=str(p.female_pigeon_id),
            female_ring=f.ring_number if f else None,
            cage_id=str(p.cage_id),
            cage_number=c.cage_number if c else None,
            pairing_date=str(p.pairing_date),
            end_date=str(p.end_date) if p.end_date else None,
            status=p.status,
            notes=p.notes,
        ))
    return out


@router.post("/pairings", response_model=PairingOut)
async def create_pairing(data: PairingCreate, db: AsyncSession = Depends(get_db),
                         current_user: User = Depends(get_current_user)):
    # Validate gender
    male = await db.execute(select(Pigeon).where(Pigeon.id == data.male_pigeon_id))
    female = await db.execute(select(Pigeon).where(Pigeon.id == data.female_pigeon_id))
    m = male.scalar_one_or_none()
    f = female.scalar_one_or_none()
    if not m or not f:
        raise HTTPException(status_code=404, detail="鸽子不存在")
    if m.gender != "male":
        raise HTTPException(status_code=400, detail=f"公鸽性别应为公，实际为{m.gender}")
    if f.gender != "female":
        raise HTTPException(status_code=400, detail=f"母鸽性别应为母，实际为{f.gender}")

    # Check active pairings
    active_male = await db.execute(
        select(Pairing).where(Pairing.male_pigeon_id == data.male_pigeon_id, Pairing.status == "active")
    )
    if active_male.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="公鸽已有活跃配对")

    active_female = await db.execute(
        select(Pairing).where(Pairing.female_pigeon_id == data.female_pigeon_id, Pairing.status == "active")
    )
    if active_female.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="母鸽已有活跃配对")

    # Update cage status
    cage = await db.execute(select(Cage).where(Cage.id == data.cage_id))
    c = cage.scalar_one_or_none()
    if c:
        c.status = "occupied"
        db.add(c)

    # Update pigeon statuses
    m.status = "breeding"
    f.status = "breeding"
    db.add(m)
    db.add(f)

    pairing = Pairing(**data.model_dump())
    db.add(pairing)
    await db.commit()
    await db.refresh(pairing)

    return PairingOut(
        id=str(pairing.id),
        male_pigeon_id=str(pairing.male_pigeon_id), male_ring=m.ring_number,
        female_pigeon_id=str(pairing.female_pigeon_id), female_ring=f.ring_number,
        cage_id=str(pairing.cage_id), cage_number=c.cage_number if c else None,
        pairing_date=str(pairing.pairing_date),
        end_date=None, status=pairing.status, notes=pairing.notes,
    )


@router.put("/pairings/{pairing_id}/complete")
async def complete_pairing(pairing_id: str, db: AsyncSession = Depends(get_db),
                           current_user: User = Depends(get_current_user)):
    result = await db.execute(select(Pairing).where(Pairing.id == pairing_id))
    pairing = result.scalar_one_or_none()
    if not pairing:
        raise HTTPException(status_code=404, detail="配对不存在")

    pairing.status = "completed"
    db.add(pairing)

    # Update pigeon statuses back to active
    male = await db.execute(select(Pigeon).where(Pigeon.id == pairing.male_pigeon_id))
    female = await db.execute(select(Pigeon).where(Pigeon.id == pairing.female_pigeon_id))
    m = male.scalar_one_or_none()
    f = female.scalar_one_or_none()
    if m:
        m.status = "active"
        db.add(m)
    if f:
        f.status = "active"
        db.add(f)

    await db.commit()
    return {"message": "配对已结束"}


# ---- Egg Records ----
@router.post("/egg-records", response_model=EggRecordOut)
async def create_egg_record(data: EggRecordCreate, db: AsyncSession = Depends(get_db),
                            current_user: User = Depends(get_current_user)):
    egg = EggRecord(**data.model_dump())
    db.add(egg)
    await db.commit()
    await db.refresh(egg)
    return EggRecordOut(id=str(egg.id), pairing_id=str(egg.pairing_id),
                        lay_date=str(egg.lay_date), egg_count=egg.egg_count,
                        fertile_count=egg.fertile_count)


@router.get("/egg-records/{pairing_id}", response_model=list[EggRecordOut])
async def get_egg_records(pairing_id: str, db: AsyncSession = Depends(get_db),
                          current_user: User = Depends(get_current_user)):
    result = await db.execute(
        select(EggRecord).where(EggRecord.pairing_id == pairing_id).order_by(EggRecord.lay_date)
    )
    records = result.scalars().all()
    return [EggRecordOut(id=str(r.id), pairing_id=str(r.pairing_id),
                         lay_date=str(r.lay_date), egg_count=r.egg_count,
                         fertile_count=r.fertile_count) for r in records]


# ---- Hatching Records ----
@router.post("/hatching-records", response_model=HatchingRecordOut)
async def create_hatching_record(data: HatchingRecordCreate, db: AsyncSession = Depends(get_db),
                                 current_user: User = Depends(get_current_user)):
    hatch = HatchingRecord(**data.model_dump())
    db.add(hatch)

    # Auto-create young pigeon records
    if data.chicks_count > 0:
        egg_record = await db.execute(select(EggRecord).where(EggRecord.id == data.egg_record_id))
        er = egg_record.scalar_one_or_none()
        if er:
            pairing = await db.execute(select(Pairing).where(Pairing.id == er.pairing_id))
            p = pairing.scalar_one_or_none()
            if p:
                for i in range(data.chicks_count):
                    seq_result = await db.execute(select(func.count(Pigeon.id)))
                    seq = seq_result.scalar() + 1
                    chick = Pigeon(
                        ring_number=f"{p.male.ring_number}-{p.female.ring_number}-{i+1}" if hasattr(p, 'male') else f"CHICK-{seq:04d}",
                        auto_id=f"P-2026{seq:04d}",
                        father_id=p.male_pigeon_id,
                        mother_id=p.female_pigeon_id,
                        source="self_raised",
                        gender="unknown",
                        birth_date=data.hatch_date,
                    )
                    db.add(chick)

    await db.commit()
    await db.refresh(hatch)
    return HatchingRecordOut(id=str(hatch.id), egg_record_id=str(hatch.egg_record_id),
                             hatch_date=str(hatch.hatch_date), chicks_count=hatch.chicks_count,
                             notes=hatch.notes)
