from sqlalchemy import Column, String, Integer, Float, DateTime, Boolean, Text, ForeignKey, Enum as SAEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
import uuid
from app.database import Base

def gen_uuid():
    return str(uuid.uuid4())

# ─── Enums ───────────────────────────────────────────────────

class AlertSeverity(str, enum.Enum):
    low    = "low"
    medium = "medium"
    high   = "high"
    critical = "critical"

class AlertStatus(str, enum.Enum):
    active   = "active"
    resolved = "resolved"
    dismissed = "dismissed"

class ReportSource(str, enum.Enum):
    sms   = "sms"
    voice = "voice"
    app   = "app"
    manual = "manual"

# ─── Models ──────────────────────────────────────────────────

class Organization(Base):
    __tablename__ = "organizations"
    id          = Column(String, primary_key=True, default=gen_uuid)
    name        = Column(String, nullable=False)
    type        = Column(String)  # ngo, ministry, district
    country     = Column(String, default="Uganda")
    created_at  = Column(DateTime(timezone=True), server_default=func.now())
    users       = relationship("User", back_populates="organization")
    workers     = relationship("HealthWorker", back_populates="organization")

class User(Base):
    __tablename__ = "users"
    id              = Column(String, primary_key=True, default=gen_uuid)
    email           = Column(String, unique=True, nullable=False, index=True)
    name            = Column(String, nullable=False)
    hashed_password = Column(String, nullable=False)
    role            = Column(String, default="vht")
    # admin | it_admin | ministry | district_officer | ngo_analyst | health_worker | vht | donor_viewer
    org_id          = Column(String, ForeignKey("organizations.id"), nullable=True)
    district_id     = Column(String, ForeignKey("districts.id"), nullable=True)  # scoped access
    village         = Column(String, nullable=True)
    phone           = Column(String, nullable=True)
    is_active       = Column(Boolean, default=True)
    last_login      = Column(DateTime(timezone=True), nullable=True)
    created_at      = Column(DateTime(timezone=True), server_default=func.now())
    created_by      = Column(String, nullable=True)   # who created this user
    organization    = relationship("Organization", back_populates="users")
    audit_logs      = relationship("AuditLog", back_populates="user", foreign_keys="AuditLog.user_id")

class District(Base):
    __tablename__ = "districts"
    id         = Column(String, primary_key=True, default=gen_uuid)
    name       = Column(String, nullable=False, unique=True)
    region     = Column(String)
    latitude   = Column(Float)
    longitude  = Column(Float)
    population = Column(Integer)
    workers    = relationship("HealthWorker", back_populates="district")
    reports    = relationship("HealthReport", back_populates="district")
    alerts     = relationship("Alert", back_populates="district")

class HealthWorker(Base):
    __tablename__ = "health_workers"
    id          = Column(String, primary_key=True, default=gen_uuid)
    name        = Column(String, nullable=False)
    phone       = Column(String, unique=True, nullable=False, index=True)
    village     = Column(String)
    district_id = Column(String, ForeignKey("districts.id"))
    org_id      = Column(String, ForeignKey("organizations.id"))
    is_active   = Column(Boolean, default=True)
    created_at  = Column(DateTime(timezone=True), server_default=func.now())
    district    = relationship("District", back_populates="workers")
    organization = relationship("Organization", back_populates="workers")
    reports     = relationship("HealthReport", back_populates="worker")

class HealthReport(Base):
    __tablename__ = "health_reports"
    id           = Column(String, primary_key=True, default=gen_uuid)
    worker_id    = Column(String, ForeignKey("health_workers.id"))
    district_id  = Column(String, ForeignKey("districts.id"))
    village      = Column(String)
    report_date  = Column(DateTime(timezone=True), nullable=False)
    source       = Column(SAEnum(ReportSource), default=ReportSource.sms)
    raw_text     = Column(Text)           # original SMS/voice text
    # Disease counts
    malaria      = Column(Integer, default=0)
    diarrhea     = Column(Integer, default=0)
    pneumonia    = Column(Integer, default=0)
    cholera      = Column(Integer, default=0)
    measles      = Column(Integer, default=0)
    typhoid      = Column(Integer, default=0)
    other        = Column(Integer, default=0)
    total_cases  = Column(Integer, default=0)
    deaths       = Column(Integer, default=0)
    notes        = Column(Text)
    created_at   = Column(DateTime(timezone=True), server_default=func.now())
    worker       = relationship("HealthWorker", back_populates="reports")
    district     = relationship("District", back_populates="reports")

class Alert(Base):
    __tablename__ = "alerts"
    id           = Column(String, primary_key=True, default=gen_uuid)
    district_id  = Column(String, ForeignKey("districts.id"))
    disease      = Column(String, nullable=False)
    severity     = Column(SAEnum(AlertSeverity), default=AlertSeverity.medium)
    status       = Column(SAEnum(AlertStatus), default=AlertStatus.active)
    message      = Column(Text)
    current_count = Column(Integer)
    baseline_count = Column(Integer)
    threshold_multiplier = Column(Float)
    triggered_at = Column(DateTime(timezone=True), server_default=func.now())
    resolved_at  = Column(DateTime(timezone=True), nullable=True)
    district     = relationship("District", back_populates="alerts")

class AuditLog(Base):
    """Every significant action is logged with user, role, and context."""
    __tablename__ = "audit_logs"
    id          = Column(String, primary_key=True, default=gen_uuid)
    user_id     = Column(String, ForeignKey("users.id"), nullable=True)
    role        = Column(String)
    action      = Column(String, nullable=False)   # e.g. "alert.resolve", "report.create"
    resource    = Column(String)                   # e.g. "alert:abc123"
    detail      = Column(Text)
    ip_address  = Column(String)
    created_at  = Column(DateTime(timezone=True), server_default=func.now())
    user        = relationship("User", back_populates="audit_logs", foreign_keys=[user_id])

class GeneratedReport(Base):
    __tablename__ = "generated_reports"
    id           = Column(String, primary_key=True, default=gen_uuid)
    title        = Column(String)
    org_id       = Column(String, ForeignKey("organizations.id"))
    period_start = Column(DateTime(timezone=True))
    period_end   = Column(DateTime(timezone=True))
    pdf_path     = Column(String)
    generated_at = Column(DateTime(timezone=True), server_default=func.now())
    generated_by = Column(String, ForeignKey("users.id"))
