from pydantic import BaseModel
from typing import Optional
from datetime import date, time

class ReservationBase(BaseModel):
    date: date
    time: time
    party_size: int
    region_code: str
    guest_name: Optional[str] = None
    guest_email: Optional[str] = None
    guest_phone: Optional[str] = None

class ReservationCreate(ReservationBase):
    pass

class ReservationOut(ReservationBase):
    id: int
    user_id: Optional[int] = None
    status: str

    class Config:
        orm_mode = True

