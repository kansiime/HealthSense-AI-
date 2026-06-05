# app/routers/reports.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from pydantic import BaseModel
from datetime import datetime, timezone
from typing import Optional
from app.database import get_db
from app.models import HealthReport, HealthWorker, ReportSource
from app.auth import get_current_user
import uuid

router = APIRouter()

class ReportCreate(BaseModel):
    worker_phone: str
    malaria: int = 0
    diarrhea: int = 0
    pneumonia: int = 0
    cholera: int = 0
    measles: int = 0
    typhoid: int = 0
    other: int = 0
    deaths: int = 0
    village: Optional[str] = None
    notes: Optional[str] = None

@router.get("/")
async def list_reports(
    limit: int = 50,
    offset: int = 0,
    district_id: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = select(HealthReport).order_by(desc(HealthReport.report_date))
    if district_id:
        q = q.where(HealthReport.district_id == district_id)
    q = q.limit(limit).offset(offset)
    result = await db.execute(q)
    rows = result.scalars().all()
    return [
        {
            "id": r.id,
            "district_id": r.district_id,
            "village": r.village,
            "report_date": r.report_date.isoformat() if r.report_date else None,
            "source": r.source.value if r.source else None,
            "malaria": r.malaria,
            "diarrhea": r.diarrhea,
            "pneumonia": r.pneumonia,
            "cholera": r.cholera,
            "measles": r.measles,
            "typhoid": r.typhoid,
            "total_cases": r.total_cases,
            "deaths": r.deaths,
        }
        for r in rows
    ]

@router.post("/")
async def create_report(req: ReportCreate, db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    result = await db.execute(select(HealthWorker).where(HealthWorker.phone == req.worker_phone))
    worker = result.scalar_one_or_none()
    if not worker:
        raise HTTPException(404, "Worker not found")

    total = req.malaria + req.diarrhea + req.pneumonia + req.cholera + req.measles + req.typhoid + req.other
    report = HealthReport(
        id=str(uuid.uuid4()),
        worker_id=worker.id,
        district_id=worker.district_id,
        village=req.village or worker.village,
        report_date=datetime.now(timezone.utc),
        source=ReportSource.manual,
        malaria=req.malaria, diarrhea=req.diarrhea, pneumonia=req.pneumonia,
        cholera=req.cholera, measles=req.measles, typhoid=req.typhoid,
        other=req.other, deaths=req.deaths, total_cases=total, notes=req.notes,
    )
    db.add(report)
    await db.flush()

    from app.services.outbreak_detector import OutbreakDetector
    detector = OutbreakDetector(db)
    await detector.check_and_alert(worker.district_id, report)

    return {"id": report.id, "total_cases": total}
