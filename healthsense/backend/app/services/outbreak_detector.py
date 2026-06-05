"""
Outbreak Detection Service
Two-phase detection:
  Phase 1 (MVP): Rule-based threshold detection
  Phase 2: Prophet time-series anomaly detection

Triggers alerts when disease counts exceed 2x the 4-week rolling average.
Critical diseases (cholera, measles) trigger at 1.5x or any non-zero count.
"""
from datetime import datetime, timedelta, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.models import HealthReport, Alert, AlertSeverity, AlertStatus
import uuid

DISEASES = ["malaria", "diarrhea", "pneumonia", "cholera", "measles", "typhoid"]

# Alert thresholds (multiplier of 4-week average)
THRESHOLDS = {
    "malaria":   2.0,
    "diarrhea":  2.0,
    "pneumonia": 2.0,
    "cholera":   1.0,   # ANY cholera case = alert
    "measles":   1.0,   # ANY measles case = alert
    "typhoid":   2.0,
}

SEVERITY_MAP = {
    "cholera":  AlertSeverity.critical,
    "measles":  AlertSeverity.high,
    "malaria":  AlertSeverity.medium,
    "diarrhea": AlertSeverity.medium,
    "pneumonia": AlertSeverity.medium,
    "typhoid":  AlertSeverity.low,
}

class OutbreakDetector:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_weekly_average(self, district_id: str, disease: str, weeks: int = 4) -> float:
        """Get average weekly cases for a disease in a district over N weeks."""
        cutoff = datetime.now(timezone.utc) - timedelta(weeks=weeks)
        result = await self.db.execute(
            select(func.avg(getattr(HealthReport, disease)))
            .where(
                HealthReport.district_id == district_id,
                HealthReport.report_date >= cutoff,
            )
        )
        avg = result.scalar_one_or_none()
        return float(avg or 0)

    async def get_current_week_total(self, district_id: str, disease: str) -> int:
        """Get total cases this week for a disease."""
        cutoff = datetime.now(timezone.utc) - timedelta(days=7)
        result = await self.db.execute(
            select(func.sum(getattr(HealthReport, disease)))
            .where(
                HealthReport.district_id == district_id,
                HealthReport.report_date >= cutoff,
            )
        )
        total = result.scalar_one_or_none()
        return int(total or 0)

    async def has_active_alert(self, district_id: str, disease: str) -> bool:
        """Check if there's already an active alert for this district+disease."""
        result = await self.db.execute(
            select(Alert).where(
                Alert.district_id == district_id,
                Alert.disease == disease,
                Alert.status == AlertStatus.active,
            )
        )
        return result.scalar_one_or_none() is not None

    async def check_and_alert(self, district_id: str, report: HealthReport):
        """Run outbreak detection after a new report is received."""
        if not district_id:
            return

        alerts_triggered = []

        for disease in DISEASES:
            current = await self.get_current_week_total(district_id, disease)
            baseline = await self.get_weekly_average(district_id, disease)
            threshold = THRESHOLDS[disease]

            triggered = False
            if disease in ("cholera", "measles"):
                triggered = current > 0
            elif baseline > 0:
                triggered = current >= (baseline * threshold)
            # If no baseline yet, require at least 5 cases to alert
            elif current >= 5:
                triggered = True

            if triggered and not await self.has_active_alert(district_id, disease):
                severity = SEVERITY_MAP.get(disease, AlertSeverity.medium)
                message = self._build_message(disease, current, baseline, threshold)
                alert = Alert(
                    id=str(uuid.uuid4()),
                    district_id=district_id,
                    disease=disease,
                    severity=severity,
                    status=AlertStatus.active,
                    message=message,
                    current_count=current,
                    baseline_count=int(baseline),
                    threshold_multiplier=threshold,
                )
                self.db.add(alert)
                alerts_triggered.append(alert)

        if alerts_triggered:
            await self.db.flush()
            # Send email alert (non-blocking)
            try:
                from app.services.email_service import send_alert_email
                import asyncio
                asyncio.create_task(send_alert_email(alerts_triggered))
            except Exception:
                pass  # Don't fail report ingestion if email fails

        return alerts_triggered

    def _build_message(self, disease: str, current: int, baseline: float, threshold: float) -> str:
        if disease in ("cholera", "measles"):
            return (
                f"⚠️ {disease.title()} cases detected this week ({current} cases). "
                f"Immediate investigation recommended."
            )
        ratio = (current / baseline) if baseline > 0 else 0
        return (
            f"⚠️ {disease.title()} cases this week ({current}) are "
            f"{ratio:.1f}x above the {int(threshold*100)//100}-week average ({baseline:.1f}). "
            f"Possible outbreak — please investigate."
        )


class ForecastEngine:
    """
    Prophet-based forecasting for future disease trends.
    Requires at least 8 weeks of historical data.
    """

    @staticmethod
    def forecast(weekly_data: list[dict], disease: str, periods: int = 4) -> list[dict]:
        """
        weekly_data: [{"ds": "2024-01-01", "y": 12}, ...]
        Returns forecast for next N weeks.
        """
        try:
            from prophet import Prophet
            import pandas as pd

            df = pd.DataFrame(weekly_data)
            df["ds"] = pd.to_datetime(df["ds"])
            df["y"] = pd.to_numeric(df["y"])

            if len(df) < 8:
                return []

            model = Prophet(
                yearly_seasonality=True,
                weekly_seasonality=False,
                daily_seasonality=False,
                changepoint_prior_scale=0.1,
                interval_width=0.80,
            )
            model.fit(df)

            future = model.make_future_dataframe(periods=periods, freq="W")
            forecast = model.predict(future)

            result = forecast[["ds", "yhat", "yhat_lower", "yhat_upper"]].tail(periods)
            return [
                {
                    "week": row["ds"].strftime("%Y-%m-%d"),
                    "predicted": max(0, round(row["yhat"], 1)),
                    "lower":     max(0, round(row["yhat_lower"], 1)),
                    "upper":     max(0, round(row["yhat_upper"], 1)),
                }
                for _, row in result.iterrows()
            ]
        except Exception as e:
            return [{"error": str(e)}]
