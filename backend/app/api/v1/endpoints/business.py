from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import Optional

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.business import Customer, Supplier, Sale, SaleItem, Purchase, PurchaseItem, Inventory
from app.models.farm import Farm
from app.schemas import (CustomerCreate, CustomerOut, SupplierCreate, SupplierOut,
                         SaleCreate, SaleOut, PurchaseCreate, PurchaseOut,
                         InventoryOut, PaginatedResponse)

router = APIRouter(prefix="/business", tags=["销售采购"])


# ---- Customers ----
@router.get("/customers", response_model=list[CustomerOut])
async def list_customers(search: Optional[str] = None, db: AsyncSession = Depends(get_db),
                         current_user: User = Depends(get_current_user)):
    query = select(Customer)
    if search:
        query = query.where(Customer.name.ilike(f"%{search}%"))
    result = await db.execute(query.order_by(Customer.name))
    return result.scalars().all()


@router.post("/customers", response_model=CustomerOut)
async def create_customer(data: CustomerCreate, db: AsyncSession = Depends(get_db),
                          current_user: User = Depends(get_current_user)):
    customer = Customer(**data.model_dump())
    db.add(customer)
    await db.commit()
    await db.refresh(customer)
    return customer


# ---- Suppliers ----
@router.get("/suppliers", response_model=list[SupplierOut])
async def list_suppliers(search: Optional[str] = None, supplier_type: Optional[str] = None,
                         db: AsyncSession = Depends(get_db),
                         current_user: User = Depends(get_current_user)):
    query = select(Supplier)
    if search:
        query = query.where(Supplier.name.ilike(f"%{search}%"))
    if supplier_type:
        query = query.where(Supplier.supplier_type == supplier_type)
    result = await db.execute(query.order_by(Supplier.name))
    return result.scalars().all()


@router.post("/suppliers", response_model=SupplierOut)
async def create_supplier(data: SupplierCreate, db: AsyncSession = Depends(get_db),
                          current_user: User = Depends(get_current_user)):
    supplier = Supplier(**data.model_dump())
    db.add(supplier)
    await db.commit()
    await db.refresh(supplier)
    return supplier


# ---- Sales ----
@router.get("/sales", response_model=PaginatedResponse)
async def list_sales(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    customer_id: Optional[str] = None,
    payment_status: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = select(Sale)
    count_query = select(func.count(Sale.id))
    if customer_id:
        query = query.where(Sale.customer_id == customer_id)
        count_query = count_query.where(Sale.customer_id == customer_id)
    if payment_status:
        query = query.where(Sale.payment_status == payment_status)
        count_query = count_query.where(Sale.payment_status == payment_status)

    total_result = await db.execute(count_query)
    total = total_result.scalar()
    query = query.order_by(Sale.sale_date.desc()).offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(query)
    sales = result.scalars().all()

    items = []
    for s in sales:
        cust = await db.execute(select(Customer).where(Customer.id == s.customer_id))
        c = cust.scalar_one_or_none()
        sitems = await db.execute(select(SaleItem).where(SaleItem.sale_id == s.id))
        items.append(SaleOut(
            id=str(s.id), sale_type=s.sale_type,
            customer_id=str(s.customer_id),
            customer_name=c.name if c else None,
            sale_date=str(s.sale_date),
            total_amount=float(s.total_amount),
            payment_status=s.payment_status,
            notes=s.notes,
            items=[{"id": str(i.id), "pigeon_id": str(i.pigeon_id) if i.pigeon_id else None,
                    "item_name": i.item_name, "quantity": i.quantity,
                    "unit_price": float(i.unit_price)}
                   for i in sitems.scalars().all()],
            created_at=s.created_at,
        ))

    return PaginatedResponse(items=items, total=total, page=page, page_size=page_size,
                             total_pages=(total + page_size - 1) // page_size)


@router.post("/sales", response_model=SaleOut)
async def create_sale(data: SaleCreate, db: AsyncSession = Depends(get_db),
                      current_user: User = Depends(get_current_user)):
    items_data = data.items
    sale_data = data.model_dump(exclude={"items"})
    sale = Sale(**sale_data)
    db.add(sale)
    await db.flush()

    for item_data in items_data:
        item = SaleItem(sale_id=sale.id, **item_data.model_dump())
        db.add(item)
        # Update pigeon status if sold
        if item.pigeon_id:
            from app.models.pigeon import Pigeon
            p = await db.execute(select(Pigeon).where(Pigeon.id == item.pigeon_id))
            pigeon = p.scalar_one_or_none()
            if pigeon:
                pigeon.status = "sold"
                db.add(pigeon)

    await db.commit()
    await db.refresh(sale)

    cust = await db.execute(select(Customer).where(Customer.id == sale.customer_id))
    c = cust.scalar_one_or_none()
    sitems = await db.execute(select(SaleItem).where(SaleItem.sale_id == sale.id))
    return SaleOut(
        id=str(sale.id), sale_type=sale.sale_type,
        customer_id=str(sale.customer_id), customer_name=c.name if c else None,
        sale_date=str(sale.sale_date), total_amount=float(sale.total_amount),
        payment_status=sale.payment_status, notes=sale.notes,
        items=[{"id": str(i.id), "pigeon_id": str(i.pigeon_id) if i.pigeon_id else None,
                "item_name": i.item_name, "quantity": i.quantity,
                "unit_price": float(i.unit_price)}
               for i in sitems.scalars().all()],
        created_at=sale.created_at,
    )


@router.put("/sales/{sale_id}/payment")
async def update_payment(sale_id: str, payment_status: str, db: AsyncSession = Depends(get_db),
                         current_user: User = Depends(get_current_user)):
    if current_user.role not in ("admin", "manager"):
        raise HTTPException(status_code=403, detail="权限不足")
    result = await db.execute(select(Sale).where(Sale.id == sale_id))
    sale = result.scalar_one_or_none()
    if not sale:
        raise HTTPException(status_code=404, detail="销售单不存在")
    sale.payment_status = payment_status
    await db.commit()
    return {"message": "更新成功"}


# ---- Purchases ----
@router.get("/purchases", response_model=PaginatedResponse)
async def list_purchases(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    supplier_id: Optional[str] = None,
    purchase_type: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = select(Purchase)
    count_query = select(func.count(Purchase.id))
    if supplier_id:
        query = query.where(Purchase.supplier_id == supplier_id)
        count_query = count_query.where(Purchase.supplier_id == supplier_id)
    if purchase_type:
        query = query.where(Purchase.purchase_type == purchase_type)
        count_query = count_query.where(Purchase.purchase_type == purchase_type)

    total_result = await db.execute(count_query)
    total = total_result.scalar()
    query = query.order_by(Purchase.purchase_date.desc()).offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(query)
    purchases = result.scalars().all()

    items = []
    for p in purchases:
        supp = await db.execute(select(Supplier).where(Supplier.id == p.supplier_id))
        s = supp.scalar_one_or_none()
        pitems = await db.execute(select(PurchaseItem).where(PurchaseItem.purchase_id == p.id))
        items.append(PurchaseOut(
            id=str(p.id), purchase_type=p.purchase_type,
            supplier_id=str(p.supplier_id), supplier_name=s.name if s else None,
            purchase_date=str(p.purchase_date), total_amount=float(p.total_amount),
            payment_status=p.payment_status, notes=p.notes,
            items=[{"id": str(pi.id), "item_name": pi.item_name,
                    "quantity": float(pi.quantity), "unit": pi.unit,
                    "unit_price": float(pi.unit_price)}
                   for pi in pitems.scalars().all()],
            created_at=p.created_at,
        ))

    return PaginatedResponse(items=items, total=total, page=page, page_size=page_size,
                             total_pages=(total + page_size - 1) // page_size)


@router.post("/purchases", response_model=PurchaseOut)
async def create_purchase(data: PurchaseCreate, db: AsyncSession = Depends(get_db),
                          current_user: User = Depends(get_current_user)):
    items_data = data.items
    purchase_data = data.model_dump(exclude={"items"})
    purchase = Purchase(**purchase_data)
    db.add(purchase)
    await db.flush()

    for item_data in items_data:
        item = PurchaseItem(purchase_id=purchase.id, **item_data.model_dump())
        db.add(item)
        # Update inventory
        inv_result = await db.execute(
            select(Inventory).where(
                Inventory.item_name == item.item_name,
                Inventory.item_type == data.purchase_type
            )
        )
        inv = inv_result.scalar_one_or_none()
        if inv:
            inv.current_stock += item.quantity
            db.add(inv)
        else:
            inv = Inventory(
                item_name=item.item_name,
                item_type=data.purchase_type,
                current_stock=item.quantity,
                unit=item.unit,
                min_stock_alert=0,
            )
            db.add(inv)

    await db.commit()
    await db.refresh(purchase)

    supp = await db.execute(select(Supplier).where(Supplier.id == purchase.supplier_id))
    s = supp.scalar_one_or_none()
    pitems = await db.execute(select(PurchaseItem).where(PurchaseItem.purchase_id == purchase.id))
    return PurchaseOut(
        id=str(purchase.id), purchase_type=purchase.purchase_type,
        supplier_id=str(purchase.supplier_id), supplier_name=s.name if s else None,
        purchase_date=str(purchase.purchase_date), total_amount=float(purchase.total_amount),
        payment_status=purchase.payment_status, notes=purchase.notes,
        items=[{"id": str(pi.id), "item_name": pi.item_name,
                "quantity": float(pi.quantity), "unit": pi.unit,
                "unit_price": float(pi.unit_price)}
               for pi in pitems.scalars().all()],
        created_at=purchase.created_at,
    )


# ---- Inventory ----
@router.get("/inventory", response_model=list[InventoryOut])
async def list_inventory(item_type: Optional[str] = None, low_stock: bool = False,
                         db: AsyncSession = Depends(get_db),
                         current_user: User = Depends(get_current_user)):
    query = select(Inventory)
    if item_type:
        query = query.where(Inventory.item_type == item_type)
    if low_stock:
        query = query.where(Inventory.current_stock <= Inventory.min_stock_alert,
                            Inventory.min_stock_alert > 0)
    result = await db.execute(query.order_by(Inventory.item_name))
    return result.scalars().all()


@router.put("/inventory/{inventory_id}")
async def update_inventory(inventory_id: str, min_stock_alert: float = 0,
                           db: AsyncSession = Depends(get_db),
                           current_user: User = Depends(get_current_user)):
    if current_user.role not in ("admin", "manager"):
        raise HTTPException(status_code=403, detail="权限不足")
    result = await db.execute(select(Inventory).where(Inventory.id == inventory_id))
    inv = result.scalar_one_or_none()
    if not inv:
        raise HTTPException(status_code=404, detail="库存记录不存在")
    inv.min_stock_alert = min_stock_alert
    await db.commit()
    return {"message": "更新成功"}
