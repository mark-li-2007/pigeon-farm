from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import Optional

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.daily import FeedingLog, HealthRecord, VaccineRecord, MedicationRecord
from app.models.farm import Loft
from app.schemas import (FeedingLogCreate, FeedingLogOut, HealthRecordCreate, HealthRecordOut,
                         VaccineRecordCreate, VaccineRecordOut, MedicationRecordCreate,
                         MedicationRecordOut, PaginatedResponse)

router = APIRouter(prefix="/daily", tags=["日常管理"])


# ---- Feeding Logs ----
@router.get("/feeding", response_model=PaginatedResponse)
async def list_feeding_logs(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    loft_id: Optional[str] = None,
    log_date: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = select(FeedingLog)
    count_query = select(func.count(FeedingLog.id))

    if loft_id:
        query = query.where(FeedingLog.loft_id == loft_id)
        count_query = count_query.where(FeedingLog.loft_id == loft_id)
    if log_date:
        query = query.where(FeedingLog.log_date == log_date)
        count_query = count_query.where(FeedingLog.log_date == log_date)

    total_result = await db.execute(count_query)
    total = total_result.scalar()

    query = query.order_by(FeedingLog.log_date.desc(), FeedingLog.created_at.desc())
    query = query.offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(query)
    logs = result.scalars().all()

    items = []
    for log in logs:
        loft = await db.execute(select(Loft).where(Loft.id == log.loft_id))
        user = await db.execute(select(User).where(User.id == log.logged_by))
        l = loft.scalar_one_or_none()
        u = user.scalar_one_or_none()
        items.append(FeedingLogOut(
            id=str(log.id),
            loft_id=str(log.loft_id),
            loft_name=l.name if l else None,
            log_date=str(log.log_date),
            feed_type=log.feed_type,
            feed_amount_kg=float(log.feed_amount_kg) if log.feed_amount_kg else None,
            water_check=log.water_check,
            grit_check=log.grit_check,
            supplements=log.supplements,
            notes=log.notes,
            logged_by=str(log.logged_by),
            logger_name=u.username if u else None,
            created_at=log.created_at,
        ))

    return PaginatedResponse(items=items, total=total, page=page, page_size=page_size,
                             total_pages=(total + page_size - 1) // page_size)


@router.post("/feeding", response_model=FeedingLogOut)
async def create_feeding_log(data: FeedingLogCreate, db: AsyncSession = Depends(get_db),
                             current_user: User = Depends(get_current_user)):
    log = FeedingLog(logged_by=str(current_user.id), **data.model_dump())
    db.add(log)
    await db.commit()
    await db.refresh(log)

    loft = await db.execute(select(Loft).where(Loft.id == log.loft_id))
    l = loft.scalar_one_or_none()
    return FeedingLogOut(
        id=str(log.id), loft_id=str(log.loft_id),
        loft_name=l.name if l else None,
        log_date=str(log.log_date),
        feed_type=log.feed_type,
        feed_amount_kg=float(log.feed_amount_kg) if log.feed_amount_kg else None,
        water_check=log.water_check,
        grit_check=log.grit_check,
        supplements=log.supplements,
        notes=log.notes,
        logged_by=str(log.logged_by),
        logger_name=current_user.username,
        created_at=log.created_at,
    )


# ---- Health Records ----
@router.get("/health", response_model=PaginatedResponse)
async def list_health_records(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    pigeon_id: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = select(HealthRecord)
    count_query = select(func.count(HealthRecord.id))
    if pigeon_id:
        query = query.where(HealthRecord.pigeon_id == pigeon_id)
        count_query = count_query.where(HealthRecord.pigeon_id == pigeon_id)

    total_result = await db.execute(count_query)
    total = total_result.scalar()
    query = query.order_by(HealthRecord.check_date.desc()).offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(query)
    records = result.scalars().all()

    items = []
    for r in records:
        u = await db.execute(select(User).where(User.id == r.checked_by))
        user = u.scalar_one_or_none()
        items.append(HealthRecordOut(
            id=str(r.id),
            pigeon_id=str(r.pigeon_id),
            check_date=str(r.check_date),
            spirit=r.spirit,
            droppings=r.droppings,
            flying=r.flying,
            weight_grams=float(r.weight_grams) if r.weight_grams else None,
            notes=r.notes,
            checked_by=str(r.checked_by),
            checker_name=user.username if user else None,
        ))

    return PaginatedResponse(items=items, total=total, page=page, page_size=page_size,
                             total_pages=(total + page_size - 1) // page_size)


@router.post("/health", response_model=HealthRecordOut)
async def create_health_record(data: HealthRecordCreate, db: AsyncSession = Depends(get_db),
                               current_user: User = Depends(get_current_user)):
    record = HealthRecord(checked_by=str(current_user.id), **data.model_dump())
    db.add(record)
    await db.commit()
    await db.refresh(record)
    return HealthRecordOut(
        id=str(record.id), pigeon_id=str(record.pigeon_id),
        check_date=str(record.check_date), spirit=record.spirit,
        droppings=record.droppings, flying=record.flying,
        weight_grams=float(record.weight_grams) if record.weight_grams else None,
        notes=record.notes, checked_by=str(record.checked_by),
        checker_name=current_user.username,
    )


# ---- Vaccine Records ----
@router.get("/vaccines", response_model=list[VaccineRecordOut])
async def list_vaccine_records(
    pigeon_id: Optional[str] = None,
    loft_id: Optional[str] = None,
    upcoming: bool = False,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = select(VaccineRecord)
    if pigeon_id:
        query = query.where(VaccineRecord.pigeon_id == pigeon_id)
    if loft_id:
        query = query.where(VaccineRecord.loft_id == loft_id)
    if upcoming:
        query = query.where(VaccineRecord.next_due_date.isnot(None)).order_by(VaccineRecord.next_due_date)
    else:
        query = query.order_by(VaccineRecord.vaccinated_date.desc())

    result = await db.execute(query)
    records = result.scalars().all()
    return [VaccineRecordOut(
        id=str(r.id), pigeon_id=str(r.pigeon_id) if r.pigeon_id else None,
        loft_id=str(r.loft_id) if r.loft_id else None,
        vaccine_name=r.vaccine_name, vaccinated_date=str(r.vaccinated_date),
        next_due_date=str(r.next_due_date) if r.next_due_date else None,
        batch_number=r.batch_number, notes=r.notes,
        administered_by=str(r.administered_by),
    ) for r in records]


@router.post("/vaccines", response_model=VaccineRecordOut)
async def create_vaccine_record(data: VaccineRecordCreate, db: AsyncSession = Depends(get_db),
                                current_user: User = Depends(get_current_user)):
    record = VaccineRecord(administered_by=str(current_user.id), **data.model_dump())
    db.add(record)
    await db.commit()
    await db.refresh(record)
    return VaccineRecordOut(
        id=str(record.id), pigeon_id=str(record.pigeon_id) if record.pigeon_id else None,
        loft_id=str(record.loft_id) if record.loft_id else None,
        vaccine_name=record.vaccine_name, vaccinated_date=str(record.vaccinated_date),
        next_due_date=str(record.next_due_date) if record.next_due_date else None,
        batch_number=record.batch_number, notes=record.notes,
        administered_by=str(record.administered_by),
    )


# ---- Medication Records ----
@router.get("/medications", response_model=list[MedicationRecordOut])
async def list_medication_records(
    pigeon_id: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = select(MedicationRecord).order_by(MedicationRecord.start_date.desc())
    if pigeon_id:
        query = query.where(MedicationRecord.pigeon_id == pigeon_id)
    result = await db.execute(query)
    records = result.scalars().all()
    return [MedicationRecordOut(
        id=str(r.id), pigeon_id=str(r.pigeon_id),
        medication_name=r.medication_name, dosage=r.dosage,
        start_date=str(r.start_date), end_date=str(r.end_date) if r.end_date else None,
        reason=r.reason, notes=r.notes, administered_by=str(r.administered_by),
    ) for r in records]


@router.post("/medications", response_model=MedicationRecordOut)
async def create_medication_record(data: MedicationRecordCreate, db: AsyncSession = Depends(get_db),
                                   current_user: User = Depends(get_current_user)):
    record = MedicationRecord(administered_by=str(current_user.id), **data.model_dump())
    db.add(record)
    await db.commit()
    await db.refresh(record)
    return MedicationRecordOut(
        id=str(record.id), pigeon_id=str(record.pigeon_id),
        medication_name=record.medication_name, dosage=record.dosage,
        start_date=str(record.start_date), end_date=str(record.end_date) if record.end_date else None,
        reason=record.reason, notes=record.notes,
        administered_by=str(record.administered_by),
    )
