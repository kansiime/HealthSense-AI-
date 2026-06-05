"""
SMS Ingestion Router
Handles incoming SMS from Africa's Talking webhook.

SMS format CHWs use:
  REPORT <disease> <count> [<disease> <count> ...] [VILLAGE <name>]
  Example: REPORT malaria 3 diarrhea 2 VILLAGE Nakawa
"""
import re
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, Request, Form, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models import HealthWorker, HealthReport, ReportSource
from app.services.outbreak_detector import OutbreakDetector
import uuid

router = APIRouter()

DISEASE_KEYWORDS = ["malaria", "diarrhea", "diarrhoea", "pneumonia", "cholera", "measles", "typhoid"]

def parse_sms(text: str) -> dict:
    """Parse structured SMS report into disease counts."""
    text = text.lower().strip()
    result = {d: 0 for d in ["malaria", "diarrhea", "pneumonia", "cholera", "measles", "typhoid", "other"]}
    result["village"] = ""
    result["notes"] = text

    # Extract village
    village_match = re.search(r'village\s+([a-z\s]+?)(?:\s+report|\s+\d|$)', text)
    if village_match:
        result["village"] = village_match.group(1).strip().title()

    # Extract disease counts: word followed by number
    pattern = r'(\b(?:' + '|'.join(DISEASE_KEYWORDS + ['diarrhoea', 'other']) + r')\b)\s+(\d+)'
    matches = re.findall(pattern, text)
    for disease, count in matches:
        if disease == "diarrhoea":
            disease = "diarrhea"
        if disease in result:
            result[disease] = int(count)

    result["total_cases"] = sum(result[d] for d in ["malaria", "diarrhea", "pneumonia", "cholera", "measles", "typhoid", "other"])
    return result

@router.post("/incoming")
async def receive_sms(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """Africa's Talking webhook endpoint."""
    form = await request.form()
    from_phone = form.get("from", "").strip()
    text       = form.get("text", "").strip()
    date_str   = form.get("date", "")

    if not text.upper().startswith("REPORT"):
        return {"message": "Not a health report, ignored"}

    # Look up worker by phone
    result = await db.execute(select(HealthWorker).where(HealthWorker.phone == from_phone))
    worker = result.scalar_one_or_none()
    if not worker:
        return {"message": "Unknown worker phone number"}

    parsed = parse_sms(text)
    report = HealthReport(
        id=str(uuid.uuid4()),
        worker_id=worker.id,
        district_id=worker.district_id,
        village=parsed.get("village") or worker.village,
        report_date=datetime.now(timezone.utc),
        source=ReportSource.sms,
        raw_text=text,
        malaria=parsed["malaria"],
        diarrhea=parsed["diarrhea"],
        pneumonia=parsed["pneumonia"],
        cholera=parsed["cholera"],
        measles=parsed["measles"],
        typhoid=parsed["typhoid"],
        other=parsed["other"],
        total_cases=parsed["total_cases"],
    )
    db.add(report)
    await db.flush()

    # Run outbreak detection
    detector = OutbreakDetector(db)
    await detector.check_and_alert(worker.district_id, report)

    return {"message": "Report received", "report_id": report.id}

@router.post("/manual")
async def manual_report(
    phone: str,
    text: str,
    db: AsyncSession = Depends(get_db),
):
    """Manual SMS submission for testing."""
    result = await db.execute(select(HealthWorker).where(HealthWorker.phone == phone))
    worker = result.scalar_one_or_none()
    if not worker:
        raise HTTPException(404, "Worker not found")

    parsed = parse_sms(text)
    report = HealthReport(
        id=str(uuid.uuid4()),
        worker_id=worker.id,
        district_id=worker.district_id,
        village=parsed.get("village") or worker.village,
        report_date=datetime.now(timezone.utc),
        source=ReportSource.manual,
        raw_text=text,
        malaria=parsed["malaria"],
        diarrhea=parsed["diarrhea"],
        pneumonia=parsed["pneumonia"],
        cholera=parsed["cholera"],
        measles=parsed["measles"],
        typhoid=parsed["typhoid"],
        other=parsed["other"],
        total_cases=parsed["total_cases"],
    )
    db.add(report)
    await db.flush()

    detector = OutbreakDetector(db)
    await detector.check_and_alert(worker.district_id, report)

    return {"message": "Report submitted", "report_id": report.id, "parsed": parsed}
