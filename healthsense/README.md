# HealthSense AI 🏥

**AI-Powered Community Health Intelligence Platform**  
Predicting disease outbreaks before they happen.

---

## Quick Start (Mac)

```bash
chmod +x setup.sh && ./setup.sh
```

Then open two terminals:

**Terminal 1 — Backend:**
```bash
cd backend
source venv/bin/activate
uvicorn main:app --reload --port 8000
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
```

Open → **http://localhost:5173**  
API docs → **http://localhost:8000/docs**  
Login → `admin@healthsense.ai` / `healthsense2024`

---

## Project Structure

```
healthsense/
├── backend/
│   ├── main.py                      # FastAPI entry point
│   ├── app/
│   │   ├── config.py                # Settings from .env
│   │   ├── database.py              # Async PostgreSQL connection
│   │   ├── models.py                # SQLAlchemy ORM models
│   │   ├── auth.py                  # JWT authentication
│   │   ├── routers/
│   │   │   ├── auth.py              # /api/auth — login, register
│   │   │   ├── sms.py               # /api/sms — SMS ingestion webhook
│   │   │   ├── reports.py           # /api/reports — health reports CRUD
│   │   │   ├── alerts.py            # /api/alerts — outbreak alerts
│   │   │   ├── workers.py           # /api/workers — CHW management
│   │   │   ├── analytics.py         # /api/analytics — trends + forecasting
│   │   │   └── dashboard.py         # /api/dashboard — summary stats
│   │   └── services/
│   │       ├── outbreak_detector.py # AI outbreak detection + Prophet forecasting
│   │       └── email_service.py     # Email alert delivery
│   └── scripts/
│       └── seed.py                  # Database seeder
├── frontend/
│   └── src/
│       ├── pages/
│       │   ├── LoginPage.jsx        # Auth
│       │   ├── DashboardPage.jsx    # Overview + charts
│       │   ├── AlertsPage.jsx       # Outbreak alerts
│       │   ├── AnalyticsPage.jsx    # Trends + AI forecast
│       │   ├── ReportsPage.jsx      # All reports table
│       │   ├── WorkersPage.jsx      # CHW management
│       │   └── SubmitReportPage.jsx # Manual + SMS report submission
│       ├── components/Layout.jsx    # Sidebar navigation
│       ├── store/authStore.js       # Zustand auth state
│       └── services/api.js          # Axios API client
├── docker-compose.yml               # Full stack with Docker
└── setup.sh                         # One-command setup
```

---

## How the AI Works

### Outbreak Detection (Phase 1 — Active)
Rule-based threshold alerts:
- A disease triggers an alert when this week's count ≥ **2× the 4-week rolling average**
- Cholera and Measles alert on **any non-zero case** (critical diseases)
- Alerts automatically dismiss duplicate alerts for the same district+disease

### Forecasting (Phase 2 — Active with 8+ weeks data)
Facebook **Prophet** time-series model:
- Requires 8+ weeks of historical data
- Predicts 4 weeks ahead with confidence intervals
- Accounts for seasonal patterns (malaria peaks in rainy seasons)

---

## Africa's Talking SMS Integration

To enable real SMS from community health workers:

1. Sign up at https://africastalking.com
2. Add your API key to `.env`
3. Set webhook URL in AT dashboard → `https://your-domain.com/api/sms/incoming`

**SMS format for workers:**
```
REPORT malaria 5 diarrhea 3 VILLAGE Nakawa
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register org + admin user |
| POST | /api/auth/token | Login (returns JWT) |
| GET  | /api/dashboard/summary | Dashboard stats + alerts |
| POST | /api/sms/incoming | Africa's Talking webhook |
| POST | /api/sms/manual | Test SMS parsing |
| GET  | /api/reports/ | List all health reports |
| POST | /api/reports/ | Submit manual report |
| GET  | /api/alerts/ | List outbreak alerts |
| PATCH| /api/alerts/{id}/resolve | Resolve an alert |
| GET  | /api/workers/ | List health workers |
| POST | /api/workers/ | Add health worker |
| GET  | /api/analytics/trends | Weekly disease trends |
| GET  | /api/analytics/forecast/{disease} | 4-week AI forecast |
| GET  | /api/analytics/districts | District case breakdown |

Full interactive docs: http://localhost:8000/docs

---

## Deployment (Production)

### Backend (Ubuntu VPS / AWS EC2)
```bash
pip install gunicorn
gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

### Frontend (Netlify / Vercel)
```bash
npm run build
# Deploy the dist/ folder
```

### Database (AWS RDS / Supabase)
Update `DATABASE_URL` in `.env` with your production connection string.

---

## Configuration (.env)

```env
DATABASE_URL=postgresql+asyncpg://user:pass@host:5432/healthsense
SECRET_KEY=your-32-char-secret-key
AT_USERNAME=sandbox          # Africa's Talking username
AT_API_KEY=your-api-key      # Africa's Talking API key
OPENAI_API_KEY=sk-...        # For voice transcription (optional)
SMTP_USER=your@gmail.com     # Email alerts
SMTP_PASSWORD=app-password   # Gmail app password
ALERT_EMAIL_TO=team@org.com  # Who gets alert emails
```

---

*HealthSense AI — Built for the last mile of healthcare delivery.*
