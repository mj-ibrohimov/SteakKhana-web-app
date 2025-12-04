from sqlalchemy.orm import Session
from sqlalchemy import func
from ..models import User

def get_or_create_user(db: Session, email: str, full_name: str = None, phone: str = None) -> User:
    """
    Finds a user by email (case-insensitive). 
    If not found, creates a new user with the provided details and no password.
    """
    if not email:
        return None
        
    user = db.query(User).filter(func.upper(User.email) == email.upper()).first()
    if user:
        return user
    
    # Create new user
    # Note: hashed_password is left None/Null. The user cannot login via password until they reset it or register properly.
    new_user = User(
        email=email,
        full_name=full_name or f"Guest-{email.split('@')[0]}", # Fallback if no name provided
        phone=phone,
        role="USER",
        hashed_password=None,
        is_active=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user






