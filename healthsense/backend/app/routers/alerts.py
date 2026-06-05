from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc, update
from typing import Optional
from app.database import get_db
from app.models import Alert, AlertStatus, District
from app.auth import get_current_user

router = APIRouter()

@router.get("/")
async def list_alerts(
    status: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = select(Alert).order_by(desc(Alert.triggered_at))
    if status:
        q = q.where(Alert.status == status)
    result = await db.execute(q)
    alerts = result.scalars().all()
    out = []
    for a in alerts:
        district_name = None
        if a.district_id:
            dr = await db.execute(select(District.name).where(District.id == a.district_id))
            district_name = dr.scalar_one_or_none()
        out.append({
            "id": a.id,
            "district": district_name,
            "disease": a.disease,
            "severity": a.severity.value,
            "status": a.status.value,
            "message": a.message,
            "current_count": a.current_count,
            "baseline_count": a.baseline_count,
            "triggered_at": a.triggered_at.isoformat() if a.triggered_at else None,
            "resolved_at": a.resolved_at.isoformat() if a.resolved_at else None,
        })
    return out

@router.patch("/{alert_id}/resolve")
async def resolve_alert(
    alert_id: str,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    from datetime import datetime, timezone
    result = await db.execute(select(Alert).where(Alert.id == alert_id))
    alert = result.scalar_one_or_none()
    if not alert:
        raise HTTPException(404, "Alert not found")
    alert.status = AlertStatus.resolved
    alert.resolved_at = datetime.now(timezone.utc)
    return {"message": "Alert resolved"}
