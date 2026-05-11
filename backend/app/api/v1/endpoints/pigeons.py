from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, text
from typing import Optional
import uuid as uuid_mod

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.pigeon import Breed, Pigeon, PigeonPhoto
from app.models.farm import Cage, Loft, Farm
from app.schemas import (BreedCreate, BreedOut, PigeonCreate, PigeonUpdate, PigeonOut,
                         PaginatedResponse)

router = APIRouter(prefix="/pigeons", tags=["鸽子管理"])


# ---- Breeds ----
@router.get("/breeds", response_model=list[BreedOut])
async def list_breeds(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    result = await db.execute(select(Breed).order_by(Breed.name))
    return result.scalars().all()


@router.post("/breeds", response_model=BreedOut)
async def create_breed(data: BreedCreate, db: AsyncSession = Depends(get_db),
                       current_user: User = Depends(get_current_user)):
    if current_user.role not in ("admin", "manager"):
        raise HTTPException(status_code=403, detail="权限不足")
    breed = Breed(**data.model_dump())
    db.add(breed)
    await db.commit()
    await db.refresh(breed)
    return breed


@router.put("/breeds/{breed_id}", response_model=BreedOut)
async def update_breed(breed_id: str, data: BreedCreate, db: AsyncSession = Depends(get_db),
                       current_user: User = Depends(get_current_user)):
    if current_user.role not in ("admin", "manager"):
        raise HTTPException(status_code=403, detail="权限不足")
    result = await db.execute(select(Breed).where(Breed.id == breed_id))
    breed = result.scalar_one_or_none()
    if not breed:
        raise HTTPException(status_code=404, detail="品种不存在")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(breed, key, value)
    await db.commit()
    await db.refresh(breed)
    return breed


# ---- Pigeons ----
def _pigeon_to_out(pigeon) -> dict:
    """Helper to convert pigeon to output dict with joined fields."""
    return {
        "id": str(pigeon.id),
        "ring_number": pigeon.ring_number,
        "auto_id": pigeon.auto_id,
        "breed_id": str(pigeon.breed_id) if pigeon.breed_id else None,
        "breed_name": pigeon.breed.name if pigeon.breed else None,
        "gender": pigeon.gender,
        "color": pigeon.color,
        "birth_date": str(pigeon.birth_date) if pigeon.birth_date else None,
        "source": pigeon.source,
        "father_id": str(pigeon.father_id) if pigeon.father_id else None,
        "father_ring": pigeon.father.ring_number if pigeon.father else None,
        "mother_id": str(pigeon.mother_id) if pigeon.mother_id else None,
        "mother_ring": pigeon.mother.ring_number if pigeon.mother else None,
        "cage_id": str(pigeon.cage_id) if pigeon.cage_id else None,
        "cage_number": pigeon.cage.cage_number if pigeon.cage else None,
        "loft_name": pigeon.cage.loft.name if pigeon.cage and pigeon.cage.loft else None,
        "farm_name": pigeon.cage.loft.farm.name if pigeon.cage and pigeon.cage.loft and pigeon.cage.loft.farm else None,
        "status": pigeon.status,
        "weight_grams": float(pigeon.weight_grams) if pigeon.weight_grams else None,
        "notes": pigeon.notes,
        "tags": pigeon.tags,
        "photos": [{"id": str(p.id), "url": p.url, "is_primary": p.is_primary, "uploaded_at": str(p.uploaded_at)}
                   for p in (pigeon.photos or [])],
        "created_at": pigeon.created_at,
    }


@router.get("", response_model=PaginatedResponse)
async def list_pigeons(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: Optional[str] = None,
    breed_id: Optional[str] = None,
    status: Optional[str] = None,
    gender: Optional[str] = None,
    cage_id: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = select(Pigeon)
    count_query = select(func.count(Pigeon.id))

    if search:
        filter_clause = (Pigeon.ring_number.ilike(f"%{search}%")) | \
                        (Pigeon.auto_id.ilike(f"%{search}%"))
        query = query.where(filter_clause)
        count_query = count_query.where(filter_clause)

    if breed_id:
        query = query.where(Pigeon.breed_id == breed_id)
        count_query = count_query.where(Pigeon.breed_id == breed_id)
    if status:
        query = query.where(Pigeon.status == status)
        count_query = count_query.where(Pigeon.status == status)
    if gender:
        query = query.where(Pigeon.gender == gender)
        count_query = count_query.where(Pigeon.gender == gender)
    if cage_id:
        query = query.where(Pigeon.cage_id == cage_id)
        count_query = count_query.where(Pigeon.cage_id == cage_id)

    total_result = await db.execute(count_query)
    total = total_result.scalar()

    query = query.order_by(Pigeon.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(query)
    pigeons = result.scalars().all()

    return PaginatedResponse(
        items=[_pigeon_to_out(p) for p in pigeons],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size
    )


@router.get("/available-parents")
async def get_available_parents(gender: str, db: AsyncSession = Depends(get_db),
                                current_user: User = Depends(get_current_user)):
    """Get pigeons available as parents (filtered by gender)."""
    result = await db.execute(
        select(Pigeon).where(Pigeon.gender == gender, Pigeon.status.in_(["active", "breeding"]))
        .order_by(Pigeon.ring_number)
    )
    pigeons = result.scalars().all()
    return [{"id": str(p.id), "ring_number": p.ring_number, "auto_id": p.auto_id,
              "breed_name": p.breed.name if p.breed else None, "color": p.color} for p in pigeons]


@router.post("", response_model=PigeonOut)
async def create_pigeon(data: PigeonCreate, db: AsyncSession = Depends(get_db),
                        current_user: User = Depends(get_current_user)):
    existing = await db.execute(select(Pigeon).where(Pigeon.ring_number == data.ring_number))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="脚环号已存在")

    # Generate auto_id: P-YYYYNNNN
    year = data.birth_date[:4] if data.birth_date else "2026"
    seq_result = await db.execute(text("SELECT COUNT(*) FROM pigeons"))
    seq = seq_result.scalar() + 1
    auto_id = f"P-{year}{seq:04d}"

    pigeon = Pigeon(
        auto_id=auto_id,
        **data.model_dump()
    )
    # Update cage status if assigned
    if data.cage_id:
        result = await db.execute(select(Cage).where(Cage.id == data.cage_id))
        cage = result.scalar_one_or_none()
        if cage:
            cage.status = "occupied"
            db.add(cage)

    db.add(pigeon)
    await db.commit()
    await db.refresh(pigeon)
    return _pigeon_to_out(pigeon)


@router.get("/{pigeon_id}", response_model=PigeonOut)
async def get_pigeon(pigeon_id: str, db: AsyncSession = Depends(get_db),
                     current_user: User = Depends(get_current_user)):
    result = await db.execute(select(Pigeon).where(Pigeon.id == pigeon_id))
    pigeon = result.scalar_one_or_none()
    if not pigeon:
        raise HTTPException(status_code=404, detail="鸽子不存在")
    return _pigeon_to_out(pigeon)


@router.put("/{pigeon_id}", response_model=PigeonOut)
async def update_pigeon(pigeon_id: str, data: PigeonUpdate, db: AsyncSession = Depends(get_db),
                        current_user: User = Depends(get_current_user)):
    result = await db.execute(select(Pigeon).where(Pigeon.id == pigeon_id))
    pigeon = result.scalar_one_or_none()
    if not pigeon:
        raise HTTPException(status_code=404, detail="鸽子不存在")

    # Handle cage changes
    if data.cage_id and data.cage_id != str(pigeon.cage_id):
        # Free old cage
        if pigeon.cage_id:
            old_cage = await db.execute(select(Cage).where(Cage.id == pigeon.cage_id))
            oc = old_cage.scalar_one_or_none()
            if oc:
                oc.status = "available"
                db.add(oc)
        # Occupy new cage
        new_cage = await db.execute(select(Cage).where(Cage.id == data.cage_id))
        nc = new_cage.scalar_one_or_none()
        if nc:
            nc.status = "occupied"
            db.add(nc)

    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(pigeon, key, value)
    await db.commit()
    await db.refresh(pigeon)
    return _pigeon_to_out(pigeon)


@router.delete("/{pigeon_id}")
async def delete_pigeon(pigeon_id: str, db: AsyncSession = Depends(get_db),
                        current_user: User = Depends(get_current_user)):
    if current_user.role not in ("admin", "manager"):
        raise HTTPException(status_code=403, detail="权限不足")
    result = await db.execute(select(Pigeon).where(Pigeon.id == pigeon_id))
    pigeon = result.scalar_one_or_none()
    if not pigeon:
        raise HTTPException(status_code=404, detail="鸽子不存在")

    # Free cage
    if pigeon.cage_id:
        cage = await db.execute(select(Cage).where(Cage.id == pigeon.cage_id))
        c = cage.scalar_one_or_none()
        if c:
            c.status = "available"
            db.add(c)

    await db.delete(pigeon)
    await db.commit()
    return {"message": "已删除"}


@router.post("/{pigeon_id}/photos")
async def upload_photo(pigeon_id: str, file: UploadFile = File(...),
                       db: AsyncSession = Depends(get_db),
                       current_user: User = Depends(get_current_user)):
    result = await db.execute(select(Pigeon).where(Pigeon.id == pigeon_id))
    pigeon = result.scalar_one_or_none()
    if not pigeon:
        raise HTTPException(status_code=404, detail="鸽子不存在")

    # For now, store as base64 placeholder — MinIO integration in production
    import base64
    content = await file.read()
    b64 = base64.b64encode(content).decode()
    url = f"data:{file.content_type};base64,{b64}"

    # Check if this is first photo (make it primary)
    count_result = await db.execute(
        select(func.count(PigeonPhoto.id)).where(PigeonPhoto.pigeon_id == pigeon_id)
    )
    is_primary = count_result.scalar() == 0

    photo = PigeonPhoto(pigeon_id=pigeon_id, url=url, is_primary=is_primary)
    db.add(photo)
    await db.commit()
    return {"id": str(photo.id), "url": url, "is_primary": is_primary}


@router.delete("/{pigeon_id}/photos/{photo_id}")
async def delete_photo(pigeon_id: str, photo_id: str, db: AsyncSession = Depends(get_db),
                       current_user: User = Depends(get_current_user)):
    result = await db.execute(
        select(PigeonPhoto).where(PigeonPhoto.id == photo_id, PigeonPhoto.pigeon_id == pigeon_id)
    )
    photo = result.scalar_one_or_none()
    if not photo:
        raise HTTPException(status_code=404, detail="照片不存在")
    await db.delete(photo)
    await db.commit()
    return {"message": "已删除"}


@router.get("/{pigeon_id}/pedigree")
async def get_pedigree(pigeon_id: str, db: AsyncSession = Depends(get_db),
                       current_user: User = Depends(get_current_user)):
    """Get 3-generation pedigree tree."""
    async def build_ancestors(p_id: str, depth: int = 3):
        if depth == 0 or not p_id:
            return None
        result = await db.execute(select(Pigeon).where(Pigeon.id == p_id))
        pigeon = result.scalar_one_or_none()
        if not pigeon:
            return None
        return {
            "id": str(pigeon.id),
            "ring_number": pigeon.ring_number,
            "auto_id": pigeon.auto_id,
            "breed_name": pigeon.breed.name if pigeon.breed else None,
            "color": pigeon.color,
            "father": await build_ancestors(str(pigeon.father_id) if pigeon.father_id else None, depth - 1),
            "mother": await build_ancestors(str(pigeon.mother_id) if pigeon.mother_id else None, depth - 1),
        }

    result = await db.execute(select(Pigeon).where(Pigeon.id == pigeon_id))
    pigeon = result.scalar_one_or_none()
    if not pigeon:
        raise HTTPException(status_code=404, detail="鸽子不存在")

    return {
        "pigeon": {
            "id": str(pigeon.id),
            "ring_number": pigeon.ring_number,
            "auto_id": pigeon.auto_id,
        },
        "pedigree": {
            "father": await build_ancestors(str(pigeon.father_id) if pigeon.father_id else None, 3),
            "mother": await build_ancestors(str(pigeon.mother_id) if pigeon.mother_id else None, 3),
        }
    }
