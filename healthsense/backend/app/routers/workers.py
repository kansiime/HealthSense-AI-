from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import Optional
from app.database import get_db
from app.models import HealthWorker, District
from app.auth import get_current_user
import uuid

router = APIRouter()

class WorkerCreate(BaseModel):
    name: str
    phone: str
    village: Optional[str] = None
    district_name: str

@router.get("/")
async def list_workers(db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    result = await db.execute(select(HealthWorker).where(HealthWorker.is_active == True))
    workers = result.scalars().all()
    out = []
    for w in workers:
        district_name = None
        if w.district_id:
            dr = await db.execute(select(District.name).where(District.id == w.district_id))
            district_name = dr.scalar_one_or_none()
        out.append({"id": w.id, "name": w.name, "phone": w.phone, "village": w.village, "district": district_name})
    return out

@router.post("/")
async def create_worker(req: WorkerCreate, db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    # Find or create district
    result = await db.execute(select(District).where(District.name == req.district_name))
    district = result.scalar_one_or_none()
    if not district:
        district = District(id=str(uuid.uuid4()), name=req.district_name)
        db.add(district)
        await db.flush()

    worker = HealthWorker(
        id=str(uuid.uuid4()),
        name=req.name,
        phone=req.phone,
        village=req.village,
        district_id=district.id,
        org_id=current_user.org_id,
    )
    db.add(worker)
    await db.flush()
    return {"id": worker.id, "name": worker.name, "phone": worker.phone}
