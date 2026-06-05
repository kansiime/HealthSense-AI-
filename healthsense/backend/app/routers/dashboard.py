from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from datetime import datetime, timedelta, timezone
from app.database import get_db
from app.models import HealthReport, Alert, HealthWorker, AlertStatus, District
from app.auth import get_current_user

router = APIRouter()

@router.get("/summary")
async def get_dashboard_summary(
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    now = datetime.now(timezone.utc)
    week_ago = now - timedelta(days=7)
    month_ago = now - timedelta(days=30)

    # Total cases this week
    r = await db.execute(select(func.sum(HealthReport.total_cases)).where(HealthReport.report_date >= week_ago))
    weekly_cases = int(r.scalar_one_or_none() or 0)

    # Active alerts
    r = await db.execute(select(func.count()).select_from(Alert).where(Alert.status == AlertStatus.active))
    active_alerts = int(r.scalar_one_or_none() or 0)

    # Total reports this month
    r = await db.execute(select(func.count()).select_from(HealthReport).where(HealthReport.report_date >= month_ago))
    monthly_reports = int(r.scalar_one_or_none() or 0)

    # Active workers (reported in last 30 days)
    r = await db.execute(
        select(func.count(func.distinct(HealthReport.worker_id)))
        .where(HealthReport.report_date >= month_ago)
    )
    active_workers = int(r.scalar_one_or_none() or 0)

    # Disease breakdown this week
    diseases = ["malaria", "diarrhea", "pneumonia", "cholera", "measles", "typhoid"]
    disease_breakdown = {}
    for d in diseases:
        r = await db.execute(
            select(func.sum(getattr(HealthReport, d))).where(HealthReport.report_date >= week_ago)
        )
        disease_breakdown[d] = int(r.scalar_one_or_none() or 0)

    # Weekly trend (last 8 weeks)
    weekly_trend = []
    for i in range(7, -1, -1):
        start = now - timedelta(days=(i + 1) * 7)
        end   = now - timedelta(days=i * 7)
        r = await db.execute(
            select(func.sum(HealthReport.total_cases))
            .where(HealthReport.report_date >= start, HealthReport.report_date < end)
        )
        total = int(r.scalar_one_or_none() or 0)
        weekly_trend.append({"week": start.strftime("W%U"), "date": start.strftime("%b %d"), "cases": total})

    # Recent alerts
    r = await db.execute(
        select(Alert)
        .where(Alert.status == AlertStatus.active)
        .order_by(desc(Alert.triggered_at))
        .limit(5)
    )
    recent_alerts = [
        {
            "id": a.id,
            "disease": a.disease,
            "severity": a.severity.value,
            "message": a.message,
            "triggered_at": a.triggered_at.isoformat() if a.triggered_at else None,
        }
        for a in r.scalars().all()
    ]

    # District hotspots
    r = await db.execute(
        select(District.name, func.sum(HealthReport.total_cases).label("total"))
        .join(HealthReport, HealthReport.district_id == District.id)
        .where(HealthReport.report_date >= week_ago)
        .group_by(District.id, District.name)
        .order_by(desc("total"))
        .limit(5)
    )
    hotspots = [{"district": row.name, "cases": int(row.total)} for row in r.all()]

    return {
        "stats": {
            "weekly_cases": weekly_cases,
            "active_alerts": active_alerts,
            "monthly_reports": monthly_reports,
            "active_workers": active_workers,
        },
        "disease_breakdown": disease_breakdown,
        "weekly_trend": weekly_trend,
        "recent_alerts": recent_alerts,
        "hotspots": hotspots,
    }
