import aiosmtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from app.config import settings
from app.models import Alert

async def send_alert_email(alerts: list[Alert]):
    if not settings.SMTP_USER or not settings.ALERT_EMAIL_TO:
        return  # Email not configured

    msg = MIMEMultipart("alternative")
    msg["Subject"] = f"🚨 HealthSense AI — {len(alerts)} Alert(s) Triggered"
    msg["From"] = settings.SMTP_USER
    msg["To"] = settings.ALERT_EMAIL_TO

    html_parts = []
    for alert in alerts:
        color = {"low": "#F59E0B", "medium": "#F97316", "high": "#EF4444", "critical": "#7C3AED"}.get(alert.severity.value, "#EF4444")
        html_parts.append(f"""
        <div style="border-left: 4px solid {color}; padding: 12px; margin: 8px 0; background: #F9FAFB;">
            <strong style="color:{color};">[{alert.severity.value.upper()}]</strong>
            <strong> {alert.disease.title()}</strong><br>
            <span style="color:#374151;">{alert.message}</span>
        </div>
        """)

    html = f"""
    <html><body style="font-family: sans-serif; max-width: 600px; margin: auto;">
        <h2 style="color:#028090;">⚠️ HealthSense AI — Disease Alert</h2>
        <p>The following outbreak alerts have been triggered:</p>
        {"".join(html_parts)}
        <p style="color:#6B7280; font-size:12px;">
            Login to your dashboard for details and recommendations.<br>
            HealthSense AI — Predicting disease outbreaks before they happen.
        </p>
    </body></html>
    """

    msg.attach(MIMEText(html, "html"))

    try:
        await aiosmtplib.send(
            msg,
            hostname=settings.SMTP_HOST,
            port=settings.SMTP_PORT,
            username=settings.SMTP_USER,
            password=settings.SMTP_PASSWORD,
            start_tls=True,
        )
    except Exception as e:
        print(f"[Email] Failed to send alert: {e}")
