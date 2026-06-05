from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.database import engine, Base
from app.routers import auth, reports, alerts, workers, sms, analytics, dashboard, users, audit

@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield

app = FastAPI(
    title="HealthSense AI API",
    description="AI-Powered Community Health Intelligence Platform",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router,       prefix="/api/auth",       tags=["Auth"])
app.include_router(users.router,      prefix="/api/users",      tags=["Users"])
app.include_router(workers.router,    prefix="/api/workers",    tags=["Workers"])
app.include_router(reports.router,    prefix="/api/reports",    tags=["Reports"])
app.include_router(alerts.router,     prefix="/api/alerts",     tags=["Alerts"])
app.include_router(sms.router,        prefix="/api/sms",        tags=["SMS"])
app.include_router(analytics.router,  prefix="/api/analytics",  tags=["Analytics"])
app.include_router(dashboard.router,  prefix="/api/dashboard",  tags=["Dashboard"])
app.include_router(audit.router,      prefix="/api/audit",      tags=["Audit"])

@app.get("/health")
async def health_check():
    return {"status": "ok", "service": "HealthSense AI", "version": "2.0.0"}
