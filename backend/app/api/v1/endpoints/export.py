from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import io
import pandas as pd
from typing import Optional

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.pigeon import Pigeon
from app.models.business import Sale, SaleItem, Purchase, PurchaseItem, Customer, Supplier
from app.models.daily import FeedingLog
from app.models.farm import Loft

router = APIRouter(prefix="/export", tags=["数据导出"])


def _create_excel_response(df: pd.DataFrame, filename: str):
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine="openpyxl") as writer:
        df.to_excel(writer, index=False, sheet_name="Sheet1")
    output.seek(0)
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={filename}.xlsx"}
    )


@router.get("/pigeons")
async def export_pigeons(db: AsyncSession = Depends(get_db),
                         current_user: User = Depends(get_current_user)):
    result = await db.execute(select(Pigeon))
    pigeons = result.scalars().all()
    data = []
    for p in pigeons:
        data.append({
            "系统编号": p.auto_id,
            "脚环号": p.ring_number,
            "品种": p.breed.name if p.breed else "",
            "性别": {"male": "公", "female": "母", "unknown": "未知"}.get(p.gender, p.gender),
            "羽色": p.color,
            "出生日期": str(p.birth_date) if p.birth_date else "",
            "来源": {"self_raised": "自繁", "purchased": "购入"}.get(p.source, p.source),
            "状态": {"active": "正常", "breeding": "育种中", "treatment": "治疗中",
                    "culled": "已淘汰", "sold": "已售出"}.get(p.status, p.status),
            "体重(g)": float(p.weight_grams) if p.weight_grams else "",
            "备注": p.notes,
        })
    df = pd.DataFrame(data)
    return _create_excel_response(df, "鸽子档案")


@router.get("/sales")
async def export_sales(db: AsyncSession = Depends(get_db),
                       current_user: User = Depends(get_current_user)):
    result = await db.execute(select(Sale).order_by(Sale.sale_date.desc()))
    sales = result.scalars().all()
    data = []
    for s in sales:
        cust = await db.execute(select(Customer).where(Customer.id == s.customer_id))
        c = cust.scalar_one_or_none()
        items = await db.execute(select(SaleItem).where(SaleItem.sale_id == s.id))
        for item in items.scalars().all():
            data.append({
                "销售日期": str(s.sale_date),
                "客户": c.name if c else "",
                "类型": {"pigeon": "鸽子", "egg": "鸽蛋", "meat": "肉鸽"}.get(s.sale_type, s.sale_type),
                "品名": item.item_name,
                "数量": item.quantity,
                "单价": float(item.unit_price),
                "总金额": float(s.total_amount),
                "付款状态": {"paid": "已付", "partial_paid": "部分付", "unpaid": "未付"}.get(s.payment_status, s.payment_status),
            })
    df = pd.DataFrame(data)
    return _create_excel_response(df, "销售记录")


@router.get("/purchases")
async def export_purchases(db: AsyncSession = Depends(get_db),
                           current_user: User = Depends(get_current_user)):
    result = await db.execute(select(Purchase).order_by(Purchase.purchase_date.desc()))
    purchases = result.scalars().all()
    data = []
    for p in purchases:
        supp = await db.execute(select(Supplier).where(Supplier.id == p.supplier_id))
        s = supp.scalar_one_or_none()
        items = await db.execute(select(PurchaseItem).where(PurchaseItem.purchase_id == p.id))
        for item in items.scalars().all():
            data.append({
                "采购日期": str(p.purchase_date),
                "供应商": s.name if s else "",
                "类型": {"feed": "饲料", "medicine": "药品", "pigeon": "种鸽", "supplies": "用品"}.get(p.purchase_type, p.purchase_type),
                "品名": item.item_name,
                "数量": float(item.quantity),
                "单位": item.unit,
                "单价": float(item.unit_price),
                "总金额": float(p.total_amount),
                "付款状态": {"paid": "已付", "partial_paid": "部分付", "unpaid": "未付"}.get(p.payment_status, p.payment_status),
            })
    df = pd.DataFrame(data)
    return _create_excel_response(df, "采购记录")


@router.get("/feeding")
async def export_feeding(loft_id: Optional[str] = None, db: AsyncSession = Depends(get_db),
                         current_user: User = Depends(get_current_user)):
    query = select(FeedingLog)
    if loft_id:
        query = query.where(FeedingLog.loft_id == loft_id)
    result = await db.execute(query.order_by(FeedingLog.log_date.desc()))
    logs = result.scalars().all()
    data = []
    for log in logs:
        loft = await db.execute(select(Loft).where(Loft.id == log.loft_id))
        user = await db.execute(select(User).where(User.id == log.logged_by))
        l = loft.scalar_one_or_none()
        u = user.scalar_one_or_none()
        data.append({
            "日期": str(log.log_date),
            "鸽舍": l.name if l else "",
            "饲料类型": log.feed_type,
            "用量(kg)": float(log.feed_amount_kg) if log.feed_amount_kg else "",
            "饮水检查": "✓" if log.water_check else "✗",
            "保健砂": "✓" if log.grit_check else "✗",
            "添加剂": log.supplements,
            "备注": log.notes,
            "记录人": u.username if u else "",
        })
    df = pd.DataFrame(data)
    return _create_excel_response(df, "饲养日志")
