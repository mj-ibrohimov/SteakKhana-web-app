from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from ..database import get_db
from ..models import Reservation, User
from ..schemas import ReservationCreate, ReservationOut
from .auth import get_current_user
from ..services.user_service import get_or_create_user

router = APIRouter(
    prefix="/reservations",
    tags=["reservations"]
)

@router.post("/", response_model=ReservationOut)
def create_reservation(res: ReservationCreate, db: Session = Depends(get_db)):
    # Check if time slot is busy (1 hour timeline, strict unique slot)
    existing = db.query(Reservation).filter(
        Reservation.date == res.date,
        Reservation.time == res.time,
        Reservation.status != "CANCELLED"
    ).first()
    
    if existing:
        raise HTTPException(status_code=400, detail="Time slot busy. Please choose another time.")

    # Determine user based on email (overriding session if needed)
    user = get_or_create_user(db, res.guest_email, res.guest_name, res.guest_phone)
    user_id = user.id if user else None

    new_res = Reservation(
        date=res.date,
        time=res.time,
        party_size=res.party_size,
        region_code=res.region_code,
        guest_name=res.guest_name,
        guest_email=res.guest_email,
        guest_phone=res.guest_phone,
        user_id=user_id, # Link to user if found
        status="CONFIRMED"
    )
    db.add(new_res)
    db.commit()
    db.refresh(new_res)
    return new_res

@router.get("/slots")
def get_available_slots(date: str, region_code: str = "UZB", db: Session = Depends(get_db)):
    # Define all possible slots (10:00 to 21:00, 30 min intervals)
    all_slots = [
        "10:00:00", "10:30:00", "11:00:00", "11:30:00",
        "12:00:00", "12:30:00", "13:00:00", "13:30:00",
        "14:00:00", "14:30:00", "15:00:00", "15:30:00",
        "16:00:00", "16:30:00", "17:00:00", "17:30:00",
        "18:00:00", "18:30:00", "19:00:00", "19:30:00",
        "20:00:00", "20:30:00", "21:00:00"
    ]
    
    # Simple capacity: max 5 reservations per slot per region
    MAX_CAPACITY = 5
    
    # Query counts per slot for this date and region
    from sqlalchemy import func
    busy_slots = db.query(Reservation.time, func.count(Reservation.id))\
        .filter(Reservation.date == date, Reservation.region_code == region_code, Reservation.status != "CANCELLED")\
        .group_by(Reservation.time)\
        .all()
        
    busy_map = {str(t): c for t, c in busy_slots}
    
    available = []
    for slot in all_slots:
        # Check if slot is full
        # Note: slot string format from DB might vary (HH:MM:SS), ensure matching
        count = busy_map.get(slot, 0)
        if count < MAX_CAPACITY:
            # Convert to frontend friendly format (12h) or keep 24h?
            # Frontend expects 10:00 AM. Let's return 24h and let frontend format, 
            # OR return simple list and let frontend match.
            # Let's return the list of available slots in 24h format, frontend Reserve.js has convert logic.
            available.append(slot)
            
    return available

@router.get("/", response_model=List[ReservationOut])
def get_my_reservations(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    # Return reservations linked by user_id OR guest_email
    from sqlalchemy import func
    return db.query(Reservation).filter(
        (Reservation.user_id == current_user.id) | 
        (func.upper(Reservation.guest_email) == current_user.email.upper())
    ).all()

