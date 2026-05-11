import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, Date, DateTime, ForeignKey, DECIMAL, Text
from sqlalchemy import JSON as JSONColumn
from sqlalchemy.orm import relationship
from app.core.database import Base

id_col = lambda: Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
fk_col = lambda tbl, nullable=True: Column(String(36), ForeignKey(tbl, ondelete="CASCADE"), nullable=nullable)


class Customer(Base):
    __tablename__ = "customers"
    id = id_col()
    name = Column(String(100), nullable=False)
    phone = Column(String(20), nullable=True)
    email = Column(String(100), nullable=True)
    address = Column(String(500), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    sales = relationship("Sale", back_populates="customer")


class Supplier(Base):
    __tablename__ = "suppliers"
    id = id_col()
    name = Column(String(100), nullable=False)
    contact_person = Column(String(50), nullable=True)
    phone = Column(String(20), nullable=True)
    email = Column(String(100), nullable=True)
    address = Column(String(500), nullable=True)
    supplier_type = Column(String(20), default="feed")
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    purchases = relationship("Purchase", back_populates="supplier")


class Sale(Base):
    __tablename__ = "sales"
    id = id_col()
    sale_type = Column(String(20), default="pigeon")
    customer_id = fk_col("customers.id", nullable=False)
    sale_date = Column(Date, nullable=False)
    total_amount = Column(DECIMAL(12, 2), default=0)
    payment_status = Column(String(20), default="unpaid")
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    customer = relationship("Customer", back_populates="sales")
    items = relationship("SaleItem", back_populates="sale", cascade="all, delete-orphan")


class SaleItem(Base):
    __tablename__ = "sale_items"
    id = id_col()
    sale_id = fk_col("sales.id", nullable=False)
    pigeon_id = fk_col("pigeons.id")
    item_name = Column(String(100), nullable=False)
    quantity = Column(Integer, default=1)
    unit_price = Column(DECIMAL(12, 2), default=0)
    sale = relationship("Sale", back_populates="items")
    pigeon = relationship("Pigeon", back_populates="sold_in_items")


class Purchase(Base):
    __tablename__ = "purchases"
    id = id_col()
    purchase_type = Column(String(20), default="feed")
    supplier_id = fk_col("suppliers.id", nullable=False)
    purchase_date = Column(Date, nullable=False)
    total_amount = Column(DECIMAL(12, 2), default=0)
    payment_status = Column(String(20), default="unpaid")
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    supplier = relationship("Supplier", back_populates="purchases")
    items = relationship("PurchaseItem", back_populates="purchase", cascade="all, delete-orphan")


class PurchaseItem(Base):
    __tablename__ = "purchase_items"
    id = id_col()
    purchase_id = fk_col("purchases.id", nullable=False)
    item_name = Column(String(100), nullable=False)
    quantity = Column(DECIMAL(10, 2), default=1)
    unit = Column(String(20), default="kg")
    unit_price = Column(DECIMAL(12, 2), default=0)
    purchase = relationship("Purchase", back_populates="items")


class Inventory(Base):
    __tablename__ = "inventory"
    id = id_col()
    item_name = Column(String(100), nullable=False)
    item_type = Column(String(20), default="feed")
    current_stock = Column(DECIMAL(10, 2), default=0)
    unit = Column(String(20), default="kg")
    min_stock_alert = Column(DECIMAL(10, 2), default=0)
    farm_id = fk_col("farms.id")
    farm = relationship("Farm")
