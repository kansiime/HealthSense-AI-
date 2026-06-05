"""
HealthSense AI — Role-Based Access Control
==========================================

8 Roles with scoped permissions:

  admin          — Full system control (Anthropic/Platform level)
  it_admin       — System config, user management, no clinical data edit
  ministry        — National-level read + policy reports, all districts
  district_officer— Their district only: reports, alerts, workers
  ngo_analyst    — Read all data + generate donor reports for their org
  health_worker  — Submit reports only (their village/district)
  vht            — Village Health Team: submit basic field reports
  donor_viewer   — Read-only aggregated dashboard, no PII

Permission Keys
---------------
  users:*        — user management
  districts:*    — district data
  reports:read / reports:write / reports:delete
  alerts:read / alerts:resolve / alerts:manage
  workers:read / workers:write
  analytics:read
  forecasting:read
  donor_reports:generate
  system:config  — system settings, integrations
  audit:read     — audit logs
"""

from enum import Enum
from typing import Optional
from fastapi import Depends, HTTPException, status
from app.models import User
from app.auth import get_current_user

# ─── Role Definitions ─────────────────────────────────────────

class Role(str, Enum):
    ADMIN            = "admin"
    IT_ADMIN         = "it_admin"
    MINISTRY         = "ministry"
    DISTRICT_OFFICER = "district_officer"
    NGO_ANALYST      = "ngo_analyst"
    HEALTH_WORKER    = "health_worker"
    VHT              = "vht"
    DONOR_VIEWER     = "donor_viewer"

# ─── Permission Matrix ────────────────────────────────────────

ROLE_PERMISSIONS: dict[str, set[str]] = {
    Role.ADMIN: {
        "users:read", "users:write", "users:delete",
        "districts:read", "districts:write",
        "reports:read", "reports:write", "reports:delete",
        "alerts:read", "alerts:resolve", "alerts:manage",
        "workers:read", "workers:write", "workers:delete",
        "analytics:read", "forecasting:read",
        "donor_reports:generate",
        "system:config", "audit:read",
        "organizations:manage",
    },
    Role.IT_ADMIN: {
        "users:read", "users:write",
        "system:config", "audit:read",
        "districts:read",
        "workers:read",
        "reports:read",
        "alerts:read",
    },
    Role.MINISTRY: {
        "districts:read",
        "reports:read",
        "alerts:read", "alerts:resolve",
        "workers:read",
        "analytics:read", "forecasting:read",
        "donor_reports:generate",
        "audit:read",
        "users:read",
    },
    Role.DISTRICT_OFFICER: {
        "districts:read",          # own district only (enforced in routes)
        "reports:read",            # own district only
        "reports:write",
        "alerts:read",             # own district only
        "alerts:resolve",
        "workers:read",            # own district only
        "workers:write",
        "analytics:read",
        "forecasting:read",
    },
    Role.NGO_ANALYST: {
        "districts:read",
        "reports:read",
        "alerts:read",
        "workers:read",
        "analytics:read",
        "forecasting:read",
        "donor_reports:generate",
    },
    Role.HEALTH_WORKER: {
        "reports:write",           # submit only
        "reports:read",            # own reports only
        "alerts:read",             # read-only
        "districts:read",
    },
    Role.VHT: {
        "reports:write",           # submit field reports only
        "reports:read",            # own reports only
    },
    Role.DONOR_VIEWER: {
        "districts:read",
        "reports:read",            # aggregated only, no PII
        "alerts:read",
        "analytics:read",
        "forecasting:read",
    },
}

# ─── Dashboard Routes per Role ────────────────────────────────
# Maps each role to the features visible in the frontend sidebar

ROLE_DASHBOARD_CONFIG: dict[str, dict] = {
    Role.ADMIN: {
        "dashboard_type": "admin",
        "label": "System Admin",
        "color": "#7C3AED",
        "nav": ["dashboard", "alerts", "analytics", "reports", "workers", "users", "organizations", "system", "audit"],
        "can_see_all_districts": True,
        "can_manage_users": True,
        "show_pii": True,
    },
    Role.IT_ADMIN: {
        "dashboard_type": "it_admin",
        "label": "IT Administrator",
        "color": "#6366F1",
        "nav": ["dashboard", "users", "system", "audit", "workers", "reports"],
        "can_see_all_districts": True,
        "can_manage_users": True,
        "show_pii": True,
    },
    Role.MINISTRY: {
        "dashboard_type": "ministry",
        "label": "Ministry of Health",
        "color": "#028090",
        "nav": ["dashboard", "alerts", "analytics", "reports", "districts", "forecasting", "donor_reports"],
        "can_see_all_districts": True,
        "can_manage_users": False,
        "show_pii": False,
    },
    Role.DISTRICT_OFFICER: {
        "dashboard_type": "district",
        "label": "District Health Officer",
        "color": "#F59E0B",
        "nav": ["dashboard", "alerts", "reports", "workers", "analytics"],
        "can_see_all_districts": False,
        "can_manage_users": False,
        "show_pii": True,
    },
    Role.NGO_ANALYST: {
        "dashboard_type": "ngo",
        "label": "NGO Analyst",
        "color": "#10B981",
        "nav": ["dashboard", "alerts", "analytics", "reports", "forecasting", "donor_reports"],
        "can_see_all_districts": True,
        "can_manage_users": False,
        "show_pii": False,
    },
    Role.HEALTH_WORKER: {
        "dashboard_type": "health_worker",
        "label": "Health Worker",
        "color": "#02C39A",
        "nav": ["submit", "my_reports", "alerts"],
        "can_see_all_districts": False,
        "can_manage_users": False,
        "show_pii": False,
    },
    Role.VHT: {
        "dashboard_type": "vht",
        "label": "Village Health Team",
        "color": "#84CC16",
        "nav": ["submit", "my_reports"],
        "can_see_all_districts": False,
        "can_manage_users": False,
        "show_pii": False,
    },
    Role.DONOR_VIEWER: {
        "dashboard_type": "donor",
        "label": "Donor / Partner",
        "color": "#EC4899",
        "nav": ["dashboard", "analytics", "forecasting"],
        "can_see_all_districts": True,
        "can_manage_users": False,
        "show_pii": False,
    },
}

# ─── Permission Checker ───────────────────────────────────────

def has_permission(user: User, permission: str) -> bool:
    role = user.role or Role.VHT
    allowed = ROLE_PERMISSIONS.get(role, set())
    return permission in allowed

def require_permission(permission: str):
    """FastAPI dependency — raises 403 if user lacks permission."""
    async def checker(current_user: User = Depends(get_current_user)):
        if not has_permission(current_user, permission):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied. Required permission: '{permission}'. Your role: '{current_user.role}'."
            )
        return current_user
    return checker

def require_any_permission(*permissions: str):
    """Requires at least one of the given permissions."""
    async def checker(current_user: User = Depends(get_current_user)):
        for perm in permissions:
            if has_permission(current_user, perm):
                return current_user
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Access denied. Required one of: {list(permissions)}. Your role: '{current_user.role}'."
        )
    return checker

def require_district_access(user: User, district_id: str) -> bool:
    """
    District officers and health workers can only access their own district.
    All other privileged roles can see all districts.
    """
    if user.role in (Role.ADMIN, Role.IT_ADMIN, Role.MINISTRY, Role.NGO_ANALYST, Role.DONOR_VIEWER):
        return True
    if user.role == Role.DISTRICT_OFFICER:
        return user.district_id == district_id
    if user.role in (Role.HEALTH_WORKER, Role.VHT):
        return user.district_id == district_id
    return False

def get_role_config(role: str) -> dict:
    return ROLE_DASHBOARD_CONFIG.get(role, ROLE_DASHBOARD_CONFIG[Role.DONOR_VIEWER])
