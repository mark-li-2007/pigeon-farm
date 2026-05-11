import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, Date, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.core.database import Base

id_col = lambda: Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
fk_col = lambda tbl, nullable=True: Column(String(36), ForeignKey(tbl, ondelete="CASCADE"), nullable=nullable)


class Pairing(Base):
    __tablename__ = "pairings"
    id = id_col()
    male_pigeon_id = fk_col("pigeons.id", nullable=False)
    female_pigeon_id = fk_col("pigeons.id", nullable=False)
    cage_id = fk_col("cages.id", nullable=False)
    pairing_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=True)
    status = Column(String(20), default="active")
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    cage = relationship("Cage", back_populates="pairings")
    male = relationship("Pigeon", foreign_keys=[male_pigeon_id])
    female = relationship("Pigeon", foreign_keys=[female_pigeon_id])
    egg_records = relationship("EggRecord", back_populates="pairing", cascade="all, delete-orphan")


class EggRecord(Base):
    __tablename__ = "egg_records"
    id = id_col()
    pairing_id = fk_col("pairings.id", nullable=False)
    lay_date = Column(Date, nullable=False)
    egg_count = Column(Integer, default=2)
    fertile_count = Column(Integer, nullable=True)
    pairing = relationship("Pairing", back_populates="egg_records")
    hatching_records = relationship("HatchingRecord", back_populates="egg_record", cascade="all, delete-orphan")


class HatchingRecord(Base):
    __tablename__ = "hatching_records"
    id = id_col()
    egg_record_id = fk_col("egg_records.id", nullable=False)
    hatch_date = Column(Date, nullable=False)
    chicks_count = Column(Integer, default=0)
    notes = Column(Text, nullable=True)
    egg_record = relationship("EggRecord", back_populates="hatching_records")
