from pydantic import BaseModel, EmailStr, Field, field_validator
from typing import Optional
from datetime import datetime


# ---- Auth ----
class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=6)
    phone: Optional[str] = None


class UserLogin(BaseModel):
    username: str
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserOut"


class UserOut(BaseModel):
    id: str
    username: str
    email: str
    role: str
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True

    @field_validator('id', mode='before')
    @classmethod
    def uuid_to_str(cls, v):
        return str(v) if v is not None else v


class UserUpdate(BaseModel):
    role: Optional[str] = None
    phone: Optional[str] = None
    is_active: Optional[bool] = None


# ---- Farm ----
class FarmCreate(BaseModel):
    name: str
    address: Optional[str] = None
    contact_person: Optional[str] = None
    contact_phone: Optional[str] = None


class FarmOut(FarmCreate):
    id: str
    created_at: datetime
    loft_count: Optional[int] = 0

    class Config:
        from_attributes = True


class LoftCreate(BaseModel):
    farm_id: str
    name: str
    loft_type: str = "breeding"
    capacity: int = 0
    description: Optional[str] = None


class LoftOut(LoftCreate):
    id: str
    created_at: datetime
    cage_count: Optional[int] = 0

    class Config:
        from_attributes = True


class CageCreate(BaseModel):
    loft_id: str
    cage_number: str
    row_position: int = 1
    col_position: int = 1
    max_capacity: int = 2
    notes: Optional[str] = None


class CageOut(CageCreate):
    id: str
    status: str
    pigeon_count: Optional[int] = 0
    pigeons: Optional[list] = None

    class Config:
        from_attributes = True


class UserLoftAssign(BaseModel):
    user_id: str
    loft_id: str


# ---- Breed ----
class BreedCreate(BaseModel):
    name: str
    category: str = "meat"
    feed_formula: Optional[str] = None
    vaccine_schedule: Optional[str] = None
    breeding_cycle_days: int = 45
    incubation_days: int = 18
    description: Optional[str] = None


class BreedOut(BreedCreate):
    id: str

    class Config:
        from_attributes = True


# ---- Pigeon ----
class PigeonCreate(BaseModel):
    ring_number: str
    breed_id: Optional[str] = None
    gender: str = "unknown"
    color: Optional[str] = None
    birth_date: Optional[str] = None
    source: str = "self_raised"
    father_id: Optional[str] = None
    mother_id: Optional[str] = None
    cage_id: Optional[str] = None
    status: str = "active"
    weight_grams: Optional[float] = None
    notes: Optional[str] = None
    tags: Optional[str] = None


class PigeonUpdate(BaseModel):
    ring_number: Optional[str] = None
    breed_id: Optional[str] = None
    gender: Optional[str] = None
    color: Optional[str] = None
    birth_date: Optional[str] = None
    source: Optional[str] = None
    father_id: Optional[str] = None
    mother_id: Optional[str] = None
    cage_id: Optional[str] = None
    status: Optional[str] = None
    weight_grams: Optional[float] = None
    notes: Optional[str] = None
    tags: Optional[str] = None


class PigeonOut(BaseModel):
    id: str
    ring_number: str
    auto_id: Optional[str] = None
    breed_id: Optional[str] = None
    breed_name: Optional[str] = None
    gender: str
    color: Optional[str] = None
    birth_date: Optional[str] = None
    source: str
    father_id: Optional[str] = None
    father_ring: Optional[str] = None
    mother_id: Optional[str] = None
    mother_ring: Optional[str] = None
    cage_id: Optional[str] = None
    cage_number: Optional[str] = None
    loft_name: Optional[str] = None
    farm_name: Optional[str] = None
    status: str
    weight_grams: Optional[float] = None
    notes: Optional[str] = None
    tags: Optional[str] = None
    photos: list = []
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ---- Breeding ----
class PairingCreate(BaseModel):
    male_pigeon_id: str
    female_pigeon_id: str
    cage_id: str
    pairing_date: str
    notes: Optional[str] = None


class PairingOut(BaseModel):
    id: str
    male_pigeon_id: str
    male_ring: Optional[str] = None
    female_pigeon_id: str
    female_ring: Optional[str] = None
    cage_id: str
    cage_number: Optional[str] = None
    pairing_date: str
    end_date: Optional[str] = None
    status: str
    notes: Optional[str] = None

    class Config:
        from_attributes = True


class EggRecordCreate(BaseModel):
    pairing_id: str
    lay_date: str
    egg_count: int = 2
    fertile_count: Optional[int] = None


class EggRecordOut(BaseModel):
    id: str
    pairing_id: str
    lay_date: str
    egg_count: int
    fertile_count: Optional[int] = None

    class Config:
        from_attributes = True


class HatchingRecordCreate(BaseModel):
    egg_record_id: str
    hatch_date: str
    chicks_count: int = 0
    notes: Optional[str] = None


class HatchingRecordOut(BaseModel):
    id: str
    egg_record_id: str
    hatch_date: str
    chicks_count: int
    notes: Optional[str] = None

    class Config:
        from_attributes = True


# ---- Daily Logs ----
class FeedingLogCreate(BaseModel):
    loft_id: str
    log_date: str
    feed_type: Optional[str] = None
    feed_amount_kg: Optional[float] = None
    water_check: bool = False
    grit_check: bool = False
    supplements: Optional[str] = None
    notes: Optional[str] = None


class FeedingLogOut(FeedingLogCreate):
    id: str
    logged_by: str
    logger_name: Optional[str] = None
    loft_name: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class HealthRecordCreate(BaseModel):
    pigeon_id: str
    check_date: str
    spirit: Optional[str] = None
    droppings: Optional[str] = None
    flying: Optional[str] = None
    weight_grams: Optional[float] = None
    notes: Optional[str] = None


class HealthRecordOut(HealthRecordCreate):
    id: str
    checked_by: str
    checker_name: Optional[str] = None

    class Config:
        from_attributes = True


class VaccineRecordCreate(BaseModel):
    pigeon_id: Optional[str] = None
    loft_id: Optional[str] = None
    vaccine_name: str
    vaccinated_date: str
    next_due_date: Optional[str] = None
    batch_number: Optional[str] = None
    notes: Optional[str] = None


class VaccineRecordOut(VaccineRecordCreate):
    id: str
    administered_by: str

    class Config:
        from_attributes = True


class MedicationRecordCreate(BaseModel):
    pigeon_id: str
    medication_name: str
    dosage: Optional[str] = None
    start_date: str
    end_date: Optional[str] = None
    reason: Optional[str] = None
    notes: Optional[str] = None


class MedicationRecordOut(MedicationRecordCreate):
    id: str
    administered_by: str

    class Config:
        from_attributes = True


# ---- Business ----
class CustomerCreate(BaseModel):
    name: str
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    notes: Optional[str] = None


class CustomerOut(CustomerCreate):
    id: str
    created_at: datetime

    class Config:
        from_attributes = True


class SupplierCreate(BaseModel):
    name: str
    contact_person: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    supplier_type: str = "feed"
    notes: Optional[str] = None


class SupplierOut(SupplierCreate):
    id: str
    created_at: datetime

    class Config:
        from_attributes = True


class SaleItemCreate(BaseModel):
    pigeon_id: Optional[str] = None
    item_name: str
    quantity: int = 1
    unit_price: float = 0


class SaleCreate(BaseModel):
    sale_type: str = "pigeon"
    customer_id: str
    sale_date: str
    total_amount: float = 0
    payment_status: str = "unpaid"
    notes: Optional[str] = None
    items: list[SaleItemCreate] = []


class SaleOut(BaseModel):
    id: str
    sale_type: str
    customer_id: str
    customer_name: Optional[str] = None
    sale_date: str
    total_amount: float
    payment_status: str
    notes: Optional[str] = None
    items: list = []
    created_at: datetime

    class Config:
        from_attributes = True


class PurchaseItemCreate(BaseModel):
    item_name: str
    quantity: float = 1
    unit: str = "kg"
    unit_price: float = 0


class PurchaseCreate(BaseModel):
    purchase_type: str = "feed"
    supplier_id: str
    purchase_date: str
    total_amount: float = 0
    payment_status: str = "unpaid"
    notes: Optional[str] = None
    items: list[PurchaseItemCreate] = []


class PurchaseOut(BaseModel):
    id: str
    purchase_type: str
    supplier_id: str
    supplier_name: Optional[str] = None
    purchase_date: str
    total_amount: float
    payment_status: str
    notes: Optional[str] = None
    items: list = []
    created_at: datetime

    class Config:
        from_attributes = True


class InventoryOut(BaseModel):
    id: str
    item_name: str
    item_type: str
    current_stock: float
    unit: str
    min_stock_alert: float
    farm_id: Optional[str] = None

    class Config:
        from_attributes = True


# ---- Notification ----
class NotificationOut(BaseModel):
    id: str
    title: str
    content: Optional[str] = None
    notification_type: str
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True


# ---- Dashboard ----
class DashboardStats(BaseModel):
    total_pigeons: int = 0
    active_pigeons: int = 0
    breeding_pairs: int = 0
    total_lofts: int = 0
    total_cages: int = 0
    occupied_cages: int = 0
    monthly_sales: float = 0
    monthly_purchases: float = 0
    vaccine_due_count: int = 0
    low_stock_count: int = 0


# ---- Pagination ----
class PaginatedResponse(BaseModel):
    items: list
    total: int
    page: int
    page_size: int
    total_pages: int
