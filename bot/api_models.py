from typing import Optional
from pydantic import BaseModel, Field


class UserSyncRequest(BaseModel):
    telegram_id: int
    full_name: str = Field(..., min_length=1, max_length=120)
    username: Optional[str] = None
    phone: Optional[str] = None
    lang: Optional[str] = None


class UserLangRequest(BaseModel):
    telegram_id: Optional[int] = None
    lang: str = Field(..., pattern=r"^(uz|ru|en)$")


class AppointmentCreateRequest(BaseModel):
    user_telegram_id: Optional[int] = None
    patient_name: str = Field(..., min_length=2, max_length=120)
    phone: str = Field(..., min_length=7, max_length=32)
    service_id: int
    doctor_id: int
    date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    time_slot: str = Field(..., pattern=r"^\d{2}:\d{2}$")
    notes: Optional[str] = ""
    lang: Optional[str] = Field(default="uz", pattern=r"^(uz|ru|en)$")


class AppointmentStatusUpdateRequest(BaseModel):
    status: str = Field(..., pattern=r"^(pending|confirmed|completed|cancelled)$")
    actual_amount: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = None


class CancelAppointmentRequest(BaseModel):
    user_telegram_id: Optional[int] = None


class ServiceCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    category: str = Field(..., pattern=r"^(davolash|estetika|implant)$")
    duration_min: int = Field(..., ge=5, le=300)
    price: int = Field(..., ge=0)
    description: Optional[str] = ""
    icon: Optional[str] = "sparkles"
    is_popular: bool = False
    is_active: bool = True


class ServiceUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    category: Optional[str] = Field(default=None, pattern=r"^(davolash|estetika|implant)$")
    duration_min: Optional[int] = Field(default=None, ge=5, le=300)
    price: Optional[int] = Field(default=None, ge=0)
    description: Optional[str] = None
    icon: Optional[str] = None
    is_popular: Optional[bool] = None
    is_active: Optional[bool] = None


class DoctorCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    specialty: str = Field(..., min_length=2, max_length=120)
    experience_years: int = Field(default=3, ge=0, le=60)
    rating: float = Field(default=4.9, ge=1.0, le=5.0)
    photo_url: Optional[str] = "/images/image_1.png"
    is_active: bool = True


class DoctorUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    specialty: Optional[str] = Field(default=None, min_length=2, max_length=120)
    experience_years: Optional[int] = Field(default=None, ge=0, le=60)
    rating: Optional[float] = Field(default=None, ge=1.0, le=5.0)
    photo_url: Optional[str] = None
    is_active: Optional[bool] = None


class BlockedSlotCreateRequest(BaseModel):
    doctor_id: int
    date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    time_slot: Optional[str] = Field(default=None, pattern=r"^\d{2}:\d{2}$")
    reason: Optional[str] = ""


class RescheduleAppointmentRequest(BaseModel):
    new_date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    new_time_slot: str = Field(..., pattern=r"^\d{2}:\d{2}$")
    reason: str = Field(default="", max_length=300)
