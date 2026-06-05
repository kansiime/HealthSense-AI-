"""
User Management Router
Only admin and it_admin can manage users.
district_officer can view workers in their district.
"""
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime, timezone

from app.database import get_db
from app.models import User, District, AuditLog, Organization
from app.auth import hash_password, get_current_user
from app.permissions import require_permission, get_role_config, ROLE_PERMISSIONS, Role
import uuid

router = APIRouter()

ALLOWED_ROLES = [r.value for r in Role]

class UserCreate(BaseModel):
    email: EmailStr
    name: str
    password: str
    role: str
    org_id: Optional[str] = None
    district_id: Optional[str] = None
    village: Optional[str] = None
    phone: Optional[str] = None

class UserUpdate(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None
    district_id: Optional[str] = None
    org_id: Optional[str] = None

async def _log(db, user: User, action: str, resource: str = "", detail: str = "", request: Request = None):
    log = AuditLog(
        id=str(uuid.uuid4()),
        user_id=user.id,
        role=user.role,
        action=action,
        resource=resource,
        detail=detail,
        ip_address=request.client.host if request else None,
    )
    db.add(log)

@router.get("/")
async def list_users(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("users:read")),
):
    result = await db.execute(select(User).order_by(User.created_at.desc()))
    users = result.scalars().all()
    return [
        {
            "id": u.id,
            "email": u.email,
            "name": u.name,
            "role": u.role,
            "role_label": get_role_config(u.role).get("label", u.role),
            "role_color": get_role_config(u.role).get("color", "#64748B"),
            "is_active": u.is_active,
            "org_id": u.org_id,
            "district_id": u.district_id,
            "last_login": u.last_login.isoformat() if u.last_login else None,
            "created_at": u.created_at.isoformat() if u.created_at else None,
        }
        for u in users
    ]

@router.post("/")
async def create_user(
    req: UserCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("users:write")),
):
    if req.role not in ALLOWED_ROLES:
        raise HTTPException(400, f"Invalid role. Choose from: {ALLOWED_ROLES}")

    # Only admin can create other admins
    if req.role in ("admin", "it_admin") and current_user.role != "admin":
        raise HTTPException(403, "Only admins can create admin/it_admin accounts.")

    existing = await db.execute(select(User).where(User.email == req.email))
    if existing.scalar_one_or_none():
        raise HTTPException(400, "Email already registered")

    user = User(
        id=str(uuid.uuid4()),
        email=req.email,
        name=req.name,
        hashed_password=hash_password(req.password),
        role=req.role,
        org_id=req.org_id or current_user.org_id,
        district_id=req.district_id,
        village=req.village,
        phone=req.phone,
        created_by=current_user.id,
    )
    db.add(user)
    await db.flush()
    await _log(db, current_user, "user.create", f"user:{user.id}", f"Created {req.role} account for {req.email}", request)
    return {"id": user.id, "email": user.email, "role": user.role}

@router.patch("/{user_id}")
async def update_user(
    user_id: str,
    req: UserUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("users:write")),
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(404, "User not found")

    if req.role and req.role not in ALLOWED_ROLES:
        raise HTTPException(400, f"Invalid role: {req.role}")
    if req.role in ("admin", "it_admin") and current_user.role != "admin":
        raise HTTPException(403, "Only admins can assign admin roles.")

    changes = []
    if req.name is not None:        user.name = req.name;              changes.append("name")
    if req.role is not None:        user.role = req.role;              changes.append(f"role→{req.role}")
    if req.is_active is not None:   user.is_active = req.is_active;    changes.append(f"active→{req.is_active}")
    if req.district_id is not None: user.district_id = req.district_id; changes.append("district")
    if req.org_id is not None:      user.org_id = req.org_id;          changes.append("org")

    await _log(db, current_user, "user.update", f"user:{user_id}", ", ".join(changes), request)
    return {"message": "User updated", "changes": changes}

@router.delete("/{user_id}")
async def deactivate_user(
    user_id: str,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("users:delete")),
):
    if user_id == current_user.id:
        raise HTTPException(400, "Cannot deactivate your own account")
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(404, "User not found")
    user.is_active = False
    await _log(db, current_user, "user.deactivate", f"user:{user_id}", f"Deactivated {user.email}", request)
    return {"message": "User deactivated"}

@router.get("/roles/all")
async def get_roles(current_user: User = Depends(get_current_user)):
    """Return all roles with their labels, colors, and permissions."""
    return [
        {
            "value": role.value,
            "label": get_role_config(role.value).get("label"),
            "color": get_role_config(role.value).get("color"),
            "nav": get_role_config(role.value).get("nav"),
            "permissions": list(ROLE_PERMISSIONS.get(role.value, set())),
        }
        for role in Role
    ]

@router.get("/me/config")
async def get_my_config(current_user: User = Depends(get_current_user)):
    """Returns the dashboard config for the current user's role."""
    config = get_role_config(current_user.role)
    perms = list(ROLE_PERMISSIONS.get(current_user.role, set()))
    district_name = None
    return {
        "user": {
            "id": current_user.id,
            "name": current_user.name,
            "email": current_user.email,
            "role": current_user.role,
            "district_id": current_user.district_id,
            "org_id": current_user.org_id,
        },
        "dashboard_type": config["dashboard_type"],
        "label": config["label"],
        "color": config["color"],
        "nav": config["nav"],
        "can_see_all_districts": config["can_see_all_districts"],
        "can_manage_users": config["can_manage_users"],
        "show_pii": config["show_pii"],
        "permissions": perms,
    }
