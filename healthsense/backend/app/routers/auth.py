from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from pydantic import BaseModel, EmailStr
from datetime import datetime, timezone
from app.database import get_db
from app.models import User, Organization
from app.auth import hash_password, verify_password, create_access_token, get_current_user
from app.permissions import get_role_config, ROLE_PERMISSIONS
import uuid

router = APIRouter()

class RegisterRequest(BaseModel):
    email: EmailStr
    name: str
    password: str
    org_name: str
    role: str = "ngo_analyst"

def _user_payload(user: User) -> dict:
    config = get_role_config(user.role)
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "role_label": config.get("label", user.role),
        "role_color": config.get("color", "#028090"),
        "district_id": user.district_id,
        "org_id": user.org_id,
        "dashboard_type": config.get("dashboard_type"),
        "nav": config.get("nav", []),
        "permissions": list(ROLE_PERMISSIONS.get(user.role, set())),
        "can_see_all_districts": config.get("can_see_all_districts", False),
        "show_pii": config.get("show_pii", False),
        "can_manage_users": config.get("can_manage_users", False),
    }

@router.post("/register")
async def register(req: RegisterRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == req.email))
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")

    org = Organization(id=str(uuid.uuid4()), name=req.org_name, type="ngo")
    db.add(org)
    await db.flush()

    user = User(
        id=str(uuid.uuid4()),
        email=req.email,
        name=req.name,
        hashed_password=hash_password(req.password),
        role=req.role,
        org_id=org.id,
        last_login=datetime.now(timezone.utc),
    )
    db.add(user)
    await db.flush()

    token = create_access_token({"sub": user.id})
    return {"access_token": token, "token_type": "bearer", "user": _user_payload(user)}

@router.post("/token")
async def login(form: OAuth2PasswordRequestForm = Depends(), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == form.username))
    user = result.scalar_one_or_none()
    if not user or not verify_password(form.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is deactivated. Contact your administrator.")

    user.last_login = datetime.now(timezone.utc)
    token = create_access_token({"sub": user.id})
    return {"access_token": token, "token_type": "bearer", "user": _user_payload(user)}

@router.get("/me")
async def me(current_user: User = Depends(get_current_user)):
    return _user_payload(current_user)
