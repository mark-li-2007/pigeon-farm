import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base

id_col = lambda: Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
fk_col = lambda tbl, nullable=True: Column(String(36), ForeignKey(tbl, ondelete="CASCADE"), nullable=nullable)


class Farm(Base):
    __tablename__ = "farms"
    id = id_col()
    name = Column(String(100), nullable=False)
    address = Column(String(500), nullable=True)
    contact_person = Column(String(50), nullable=True)
    contact_phone = Column(String(20), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    lofts = relationship("Loft", back_populates="farm", cascade="all, delete-orphan")


class Loft(Base):
    __tablename__ = "lofts"
    id = id_col()
    farm_id = fk_col("farms.id", nullable=False)
    name = Column(String(100), nullable=False)
    loft_type = Column(String(20), default="breeding")
    capacity = Column(Integer, default=0)
    description = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    farm = relationship("Farm", back_populates="lofts")
    cages = relationship("Cage", back_populates="loft", cascade="all, delete-orphan")
    assignments = relationship("UserLoftAssignment", back_populates="loft")


class Cage(Base):
    __tablename__ = "cages"
    id = id_col()
    loft_id = fk_col("lofts.id", nullable=False)
    cage_number = Column(String(50), nullable=False)
    row_position = Column(Integer, default=1)
    col_position = Column(Integer, default=1)
    max_capacity = Column(Integer, default=2)
    status = Column(String(20), default="available")
    notes = Column(String(500), nullable=True)
    loft = relationship("Loft", back_populates="cages")
    pigeons = relationship("Pigeon", back_populates="cage")
    pairings = relationship("Pairing", back_populates="cage")


class UserLoftAssignment(Base):
    __tablename__ = "user_loft_assignments"
    id = id_col()
    user_id = fk_col("users.id", nullable=False)
    loft_id = fk_col("lofts.id", nullable=False)
    assigned_at = Column(DateTime, default=datetime.utcnow)
    user = relationship("User", back_populates="loft_assignments")
    loft = relationship("Loft", back_populates="assignments")
