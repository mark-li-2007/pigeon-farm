import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, Date, DateTime, ForeignKey, DECIMAL, Text, Boolean
from sqlalchemy.orm import relationship
from app.core.database import Base

id_col = lambda: Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
fk_col = lambda tbl, nullable=True: Column(String(36), ForeignKey(tbl, ondelete="CASCADE"), nullable=nullable)


class Breed(Base):
    __tablename__ = "breeds"
    id = id_col()
    name = Column(String(100), nullable=False, unique=True)
    category = Column(String(20), default="meat")
    feed_formula = Column(Text, nullable=True)
    vaccine_schedule = Column(Text, nullable=True)
    breeding_cycle_days = Column(Integer, default=45)
    incubation_days = Column(Integer, default=18)
    description = Column(Text, nullable=True)
    pigeons = relationship("Pigeon", back_populates="breed")


class Pigeon(Base):
    __tablename__ = "pigeons"
    id = id_col()
    ring_number = Column(String(50), unique=True, nullable=False, index=True)
    auto_id = Column(String(20), unique=True, nullable=True)
    breed_id = fk_col("breeds.id")
    gender = Column(String(10), default="unknown")
    color = Column(String(50), nullable=True)
    birth_date = Column(Date, nullable=True)
    source = Column(String(20), default="self_raised")
    father_id = fk_col("pigeons.id")
    mother_id = fk_col("pigeons.id")
    cage_id = fk_col("cages.id")
    status = Column(String(20), default="active")
    weight_grams = Column(DECIMAL(10, 1), nullable=True)
    notes = Column(Text, nullable=True)
    tags = Column(String(200), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    breed = relationship("Breed", back_populates="pigeons")
    cage = relationship("Cage", back_populates="pigeons")
    father = relationship("Pigeon", remote_side="Pigeon.id", foreign_keys=[father_id], backref="children_as_father")
    mother = relationship("Pigeon", remote_side="Pigeon.id", foreign_keys=[mother_id], backref="children_as_mother")
    photos = relationship("PigeonPhoto", back_populates="pigeon", cascade="all, delete-orphan")
    health_records = relationship("HealthRecord", back_populates="pigeon")
    vaccine_records = relationship("VaccineRecord", back_populates="pigeon")
    medication_records = relationship("MedicationRecord", back_populates="pigeon")
    sold_in_items = relationship("SaleItem", back_populates="pigeon")


class PigeonPhoto(Base):
    __tablename__ = "pigeon_photos"
    id = id_col()
    pigeon_id = fk_col("pigeons.id", nullable=False)
    url = Column(String(500), nullable=False)
    is_primary = Column(Boolean, default=False)
    uploaded_at = Column(DateTime, default=datetime.utcnow)
    pigeon = relationship("Pigeon", back_populates="photos")
