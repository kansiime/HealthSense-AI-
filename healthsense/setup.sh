#!/bin/bash
# HealthSense AI — One-Command Local Setup
# Run: chmod +x setup.sh && ./setup.sh

set -e

GREEN='\033[0;32m'
TEAL='\033[0;36m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo ""
echo -e "${TEAL}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo -e "  HealthSense AI — Local Development Setup"
echo -e "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

# ── 1. Check requirements ───────────────────────────────────
echo -e "${YELLOW}Checking requirements…${NC}"
command -v python3 >/dev/null || { echo "❌ Python 3 required"; exit 1; }
command -v node    >/dev/null || { echo "❌ Node.js required"; exit 1; }
command -v psql    >/dev/null || { echo "❌ PostgreSQL required (brew install postgresql)"; exit 1; }
echo -e "${GREEN}✅ Python, Node, PostgreSQL found${NC}"

# ── 2. Setup PostgreSQL ─────────────────────────────────────
echo ""
echo -e "${YELLOW}Setting up PostgreSQL database…${NC}"
if ! psql -U postgres -lqt 2>/dev/null | cut -d \| -f 1 | grep -qw healthsense; then
  psql -U postgres -c "CREATE USER healthsense WITH PASSWORD 'healthsense';" 2>/dev/null || true
  psql -U postgres -c "CREATE DATABASE healthsense OWNER healthsense;" 2>/dev/null || true
  echo -e "${GREEN}✅ Database 'healthsense' created${NC}"
else
  echo -e "${GREEN}✅ Database already exists${NC}"
fi

# ── 3. Backend setup ────────────────────────────────────────
echo ""
echo -e "${YELLOW}Setting up Python backend…${NC}"
cd backend

if [ ! -f ".env" ]; then
  cp .env.example .env
  echo -e "${GREEN}✅ .env created (edit as needed)${NC}"
fi

python3 -m venv venv 2>/dev/null || true
source venv/bin/activate

echo "   Installing Python packages (this takes ~2 min first time)…"
pip install --quiet -r requirements.txt

echo ""
echo -e "${YELLOW}Seeding database with Uganda districts + demo data…${NC}"
DATABASE_URL="postgresql+asyncpg://healthsense:healthsense@localhost:5432/healthsense" \
python scripts/seed.py

cd ..

# ── 4. Frontend setup ───────────────────────────────────────
echo ""
echo -e "${YELLOW}Installing frontend dependencies…${NC}"
cd frontend
npm install --silent
cd ..

# ── 5. Done ─────────────────────────────────────────────────
echo ""
echo -e "${TEAL}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo -e "  ✅ Setup complete!"
echo -e "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo "  To start the system:"
echo ""
echo -e "  ${GREEN}Terminal 1 — Backend:${NC}"
echo "    cd backend && source venv/bin/activate"
echo "    uvicorn main:app --reload --port 8000"
echo ""
echo -e "  ${GREEN}Terminal 2 — Frontend:${NC}"
echo "    cd frontend && npm run dev"
echo ""
echo "  Then open: http://localhost:5173"
echo "  API docs:  http://localhost:8000/docs"
echo ""
echo -e "  ${YELLOW}Login: admin@healthsense.ai / healthsense2024${NC}"
echo ""
