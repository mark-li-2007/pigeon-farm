from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.pigeon import Pigeon
from app.models.breeding import Pairing
from app.models.farm import Loft, Cage
from app.models.business import Inventory
from app.models.daily import VaccineRecord
from app.models.system import Notification
from app.schemas import DashboardStats, NotificationOut, PaginatedResponse

router = APIRouter(prefix="/dashboard", tags=["仪表盘"])


@router.get("/stats", response_model=DashboardStats)
async def get_dashboard_stats(db: AsyncSession = Depends(get_db),
                              current_user: User = Depends(get_current_user)):
    # Total pigeons
    total_pigeons = await db.execute(select(func.count(Pigeon.id)))
    active_pigeons = await db.execute(
        select(func.count(Pigeon.id)).where(Pigeon.status.in_(["active", "breeding"]))
    )
    active_pairings = await db.execute(
        select(func.count(Pairing.id)).where(Pairing.status == "active")
    )
    total_lofts = await db.execute(select(func.count(Loft.id)))
    total_cages = await db.execute(select(func.count(Cage.id)))
    occupied_cages = await db.execute(
        select(func.count(Cage.id)).where(Cage.status == "occupied")
    )

    # Vaccine due (next 7 days)
    from datetime import date, timedelta
    today = date.today()
    next_week = today + timedelta(days=7)
    vaccine_due = await db.execute(
        select(func.count(VaccineRecord.id)).where(
            VaccineRecord.next_due_date.isnot(None),
            VaccineRecord.next_due_date <= next_week
        )
    )

    # Low stock
    low_stock = await db.execute(
        select(func.count(Inventory.id)).where(
            Inventory.current_stock <= Inventory.min_stock_alert,
            Inventory.min_stock_alert > 0
        )
    )

    return DashboardStats(
        total_pigeons=total_pigeons.scalar() or 0,
        active_pigeons=active_pigeons.scalar() or 0,
        breeding_pairs=active_pairings.scalar() or 0,
        total_lofts=total_lofts.scalar() or 0,
        total_cages=total_cages.scalar() or 0,
        occupied_cages=occupied_cages.scalar() or 0,
        vaccine_due_count=vaccine_due.scalar() or 0,
        low_stock_count=low_stock.scalar() or 0,
    )


@router.get("/notifications", response_model=PaginatedResponse)
async def get_notifications(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    unread_only: bool = False,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = select(Notification).where(Notification.user_id == current_user.id)
    count_query = select(func.count(Notification.id)).where(Notification.user_id == current_user.id)
    if unread_only:
        query = query.where(Notification.is_read == False)
        count_query = count_query.where(Notification.is_read == False)

    total_result = await db.execute(count_query)
    total = total_result.scalar()
    query = query.order_by(Notification.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(query)
    notifications = result.scalars().all()

    return PaginatedResponse(
        items=[NotificationOut(
            id=str(n.id), title=n.title, content=n.content,
            notification_type=n.notification_type, is_read=n.is_read,
            created_at=n.created_at,
        ) for n in notifications],
        total=total, page=page, page_size=page_size,
        total_pages=(total + page_size - 1) // page_size
    )


@router.get("/notifications/unread-count")
async def get_unread_count(db: AsyncSession = Depends(get_db),
                           current_user: User = Depends(get_current_user)):
    result = await db.execute(
        select(func.count(Notification.id)).where(
            Notification.user_id == current_user.id,
            Notification.is_read == False
        )
    )
    return {"count": result.scalar()}


@router.put("/notifications/{notification_id}/read")
async def mark_read(notification_id: str, db: AsyncSession = Depends(get_db),
                    current_user: User = Depends(get_current_user)):
    result = await db.execute(
        select(Notification).where(
            Notification.id == notification_id,
            Notification.user_id == current_user.id
        )
    )
    n = result.scalar_one_or_none()
    if n:
        n.is_read = True
        await db.commit()
    return {"message": "ok"}


@router.put("/notifications/read-all")
async def mark_all_read(db: AsyncSession = Depends(get_db),
                        current_user: User = Depends(get_current_user)):
    result = await db.execute(
        select(Notification).where(
            Notification.user_id == current_user.id,
            Notification.is_read == False
        )
    )
    for n in result.scalars().all():
        n.is_read = True
    await db.commit()
    return {"message": "ok"}
