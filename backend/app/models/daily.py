import uuid
from datetime import datetime
from sqlalchemy import Column, String, Date, DateTime, ForeignKey, DECIMAL, Boolean, Text
from sqlalchemy.orm import relationship
from app.core.database import Base

id_col = lambda: Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
fk_col = lambda tbl, nullable=True: Column(String(36), ForeignKey(tbl, ondelete="CASCADE"), nullable=nullable)


class FeedingLog(Base):
    __tablename__ = "feeding_logs"
    id = id_col()
    loft_id = fk_col("lofts.id", nullable=False)
    logged_by = fk_col("users.id", nullable=False)
    log_date = Column(Date, nullable=False, index=True)
    feed_type = Column(String(100), nullable=True)
    feed_amount_kg = Column(DECIMAL(10, 2), nullable=True)
    water_check = Column(Boolean, default=False)
    grit_check = Column(Boolean, default=False)
    supplements = Column(String(200), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    loft = relationship("Loft")
    logger = relationship("User")


class HealthRecord(Base):
    __tablename__ = "health_records"
    id = id_col()
    pigeon_id = fk_col("pigeons.id", nullable=False)
    checked_by = fk_col("users.id", nullable=False)
    check_date = Column(Date, nullable=False, index=True)
    spirit = Column(String(20), nullable=True)
    droppings = Column(String(20), nullable=True)
    flying = Column(String(20), nullable=True)
    weight_grams = Column(DECIMAL(10, 1), nullable=True)
    notes = Column(Text, nullable=True)
    pigeon = relationship("Pigeon", back_populates="health_records")
    checker = relationship("User")


class VaccineRecord(Base):
    __tablename__ = "vaccine_records"
    id = id_col()
    pigeon_id = fk_col("pigeons.id")
    loft_id = fk_col("lofts.id")
    vaccine_name = Column(String(100), nullable=False)
    vaccinated_date = Column(Date, nullable=False)
    next_due_date = Column(Date, nullable=True)
    administered_by = fk_col("users.id", nullable=False)
    batch_number = Column(String(50), nullable=True)
    notes = Column(Text, nullable=True)
    pigeon = relationship("Pigeon", back_populates="vaccine_records")
    loft = relationship("Loft")
    administrator = relationship("User")


class MedicationRecord(Base):
    __tablename__ = "medication_records"
    id = id_col()
    pigeon_id = fk_col("pigeons.id", nullable=False)
    medication_name = Column(String(100), nullable=False)
    dosage = Column(String(50), nullable=True)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=True)
    reason = Column(String(200), nullable=True)
    administered_by = fk_col("users.id", nullable=False)
    notes = Column(Text, nullable=True)
    pigeon = relationship("Pigeon", back_populates="medication_records")
    administrator = relationship("User")
