from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from app.database import get_db
from app.models import AuditLog, User
from app.permissions import require_permission

router = APIRouter()

@router.get("/")
async def get_audit_logs(
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("audit:read")),
):
    result = await db.execute(
        select(AuditLog, User.name, User.email)
        .outerjoin(User, AuditLog.user_id == User.id)
        .order_by(desc(AuditLog.created_at))
        .limit(limit)
    )
    rows = result.all()
    return [
        {
            "id": log.id,
            "user_name": name,
            "user_email": email,
            "role": log.role,
            "action": log.action,
            "resource": log.resource,
            "detail": log.detail,
            "ip_address": log.ip_address,
            "created_at": log.created_at.isoformat() if log.created_at else None,
        }
        for log, name, email in rows
    ]
