from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from datetime import datetime, timedelta, timezone
from app.database import get_db
from app.models import HealthReport, District
from app.auth import get_current_user

router = APIRouter()

DISEASES = ["malaria", "diarrhea", "pneumonia", "cholera", "measles", "typhoid"]

@router.get("/trends")
async def get_disease_trends(
    weeks: int = 12,
    district_id: str = None,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Weekly disease trends for the past N weeks."""
    now = datetime.now(timezone.utc)
    trend_data = {d: [] for d in DISEASES}

    for i in range(weeks - 1, -1, -1):
        start = now - timedelta(days=(i + 1) * 7)
        end   = now - timedelta(days=i * 7)
        week_label = start.strftime("%b %d")

        for disease in DISEASES:
            q = select(func.sum(getattr(HealthReport, disease))).where(
                HealthReport.report_date >= start,
                HealthReport.report_date < end,
            )
            if district_id:
                q = q.where(HealthReport.district_id == district_id)
            r = await db.execute(q)
            count = int(r.scalar_one_or_none() or 0)
            trend_data[disease].append({"week": week_label, "count": count})

    return trend_data

@router.get("/forecast/{disease}")
async def get_forecast(
    disease: str,
    district_id: str = None,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Prophet-based 4-week forecast for a disease."""
    if disease not in DISEASES:
        return {"error": "Unknown disease"}

    now = datetime.now(timezone.utc)
    # Collect 52 weeks of historical data
    weekly_data = []
    for i in range(51, -1, -1):
        start = now - timedelta(days=(i + 1) * 7)
        end   = now - timedelta(days=i * 7)
        q = select(func.sum(getattr(HealthReport, disease))).where(
            HealthReport.report_date >= start,
            HealthReport.report_date < end,
        )
        if district_id:
            q = q.where(HealthReport.district_id == district_id)
        r = await db.execute(q)
        count = int(r.scalar_one_or_none() or 0)
        weekly_data.append({"ds": start.strftime("%Y-%m-%d"), "y": count})

    from app.services.outbreak_detector import ForecastEngine
    forecast = ForecastEngine.forecast(weekly_data, disease, periods=4)
    return {"disease": disease, "historical": weekly_data[-8:], "forecast": forecast}

@router.get("/districts")
async def get_district_breakdown(
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Cases per district for the past 30 days."""
    cutoff = datetime.now(timezone.utc) - timedelta(days=30)
    r = await db.execute(
        select(District.name, District.latitude, District.longitude,
               func.sum(HealthReport.total_cases).label("total"))
        .join(HealthReport, HealthReport.district_id == District.id)
        .where(HealthReport.report_date >= cutoff)
        .group_by(District.id, District.name, District.latitude, District.longitude)
        .order_by(func.sum(HealthReport.total_cases).desc())
    )
    return [
        {"district": row.name, "total": int(row.total), "lat": row.latitude, "lng": row.longitude}
        for row in r.all()
    ]
