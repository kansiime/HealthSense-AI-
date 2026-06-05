"""HealthSense AI — Database Seed v2 — All 8 roles"""
import asyncio, sys, os, random, uuid
from datetime import datetime, timedelta, timezone
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker
from app.models import Base, Organization, User, District, HealthWorker, HealthReport, ReportSource
from app.auth import hash_password

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://healthsense:healthsense@localhost:5432/healthsense")

UGANDA_DISTRICTS = [
    {"name": "Kampala",  "region": "Central", "lat": 0.3136,  "lng": 32.5811, "pop": 1650000},
    {"name": "Wakiso",   "region": "Central", "lat": 0.4000,  "lng": 32.4500, "pop": 2007000},
    {"name": "Mukono",   "region": "Central", "lat": 0.3533,  "lng": 32.7551, "pop": 597000},
    {"name": "Gulu",     "region": "Northern","lat": 2.7746,  "lng": 32.3000, "pop": 473000},
    {"name": "Mbarara",  "region": "Western", "lat": -0.6072, "lng": 30.6545, "pop": 472000},
    {"name": "Jinja",    "region": "Eastern", "lat": 0.4244,  "lng": 33.2041, "pop": 469000},
    {"name": "Mbale",    "region": "Eastern", "lat": 1.0808,  "lng": 34.1752, "pop": 497000},
    {"name": "Soroti",   "region": "Eastern", "lat": 1.7153,  "lng": 33.6111, "pop": 370000},
    {"name": "Lira",     "region": "Northern","lat": 2.2499,  "lng": 32.9000, "pop": 408000},
    {"name": "Arua",     "region": "Northern","lat": 3.0200,  "lng": 30.9100, "pop": 616000},
]

DEMO_USERS = [
    {"email": "admin@healthsense.ai",     "name": "System Administrator",           "role": "admin",           "password": "Admin@2024!",    "district": None},
    {"email": "it@healthsense.ai",        "name": "Isaac Tumwebaze (IT)",            "role": "it_admin",        "password": "ITAdmin@2024!",  "district": None},
    {"email": "ministry@moh.go.ug",       "name": "Dr. Grace Nakimuli (MoH)",        "role": "ministry",        "password": "Ministry@2024!", "district": None},
    {"email": "officer@kampala.go.ug",    "name": "Dr. Moses Ssali (District)",      "role": "district_officer","password": "District@2024!", "district": "Kampala"},
    {"email": "analyst@unicef.org",       "name": "Sarah Atim (UNICEF)",             "role": "ngo_analyst",     "password": "NGO@2024!",      "district": None},
    {"email": "worker@healthsense.ai",    "name": "Jane Nakato (Health Worker)",     "role": "health_worker",   "password": "Worker@2024!",   "district": "Kampala"},
    {"email": "vht@healthsense.ai",       "name": "Robert Okullo (VHT)",             "role": "vht",             "password": "VHT@2024!",      "district": "Gulu"},
    {"email": "donor@gatesfoundation.org","name": "Alice Mwangi (Gates Foundation)", "role": "donor_viewer",    "password": "Donor@2024!",    "district": None},
]

async def seed():
    engine = create_async_engine(DATABASE_URL, echo=False)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)

    S = async_sessionmaker(engine, expire_on_commit=False)
    async with S() as db:
        org = Organization(id=str(uuid.uuid4()), name="HealthSense AI Platform", type="platform", country="Uganda")
        db.add(org)
        await db.flush()

        districts = {}
        for d in UGANDA_DISTRICTS:
            dist = District(id=str(uuid.uuid4()), name=d["name"], region=d["region"], latitude=d["lat"], longitude=d["lng"], population=d["pop"])
            db.add(dist)
            districts[d["name"]] = dist
        await db.flush()

        for u in DEMO_USERS:
            district_id = districts[u["district"]].id if u["district"] else None
            db.add(User(id=str(uuid.uuid4()), email=u["email"], name=u["name"], hashed_password=hash_password(u["password"]), role=u["role"], org_id=org.id, district_id=district_id, is_active=True))
        await db.flush()

        workers = []
        phone = 700000000
        for dist_name, dist in districts.items():
            for i in range(5):
                phone += 1
                w = HealthWorker(id=str(uuid.uuid4()), name=f"CHW {dist_name} {i+1}", phone=f"+256{phone}", village=f"Village {i+1}", district_id=dist.id, org_id=org.id)
                db.add(w); workers.append((w, dist))
        await db.flush()

        now = datetime.now(timezone.utc)
        rcount = 0
        for dist_name, dist in districts.items():
            dw = [(w, d) for w, d in workers if d.id == dist.id]
            base = {"malaria": random.randint(5,30), "diarrhea": random.randint(3,15), "pneumonia": random.randint(1,8), "cholera": 0, "measles": 0, "typhoid": random.randint(1,5)}
            for week in range(16):
                rdate = now - timedelta(days=week*7 + random.randint(0,4))
                worker, _ = random.choice(dw)
                mul = 3.5 if dist_name == "Kampala" and week < 3 else 1.0
                if dist_name == "Gulu" and week < 2: base["cholera"] = random.randint(1,4)
                mal=max(0,int(base["malaria"]*mul+random.gauss(0,3))); dia=max(0,int(base["diarrhea"]*mul+random.gauss(0,2)))
                pne=max(0,int(base["pneumonia"]+random.gauss(0,1))); cho=int(base["cholera"]); typ=max(0,int(base["typhoid"]+random.gauss(0,1)))
                db.add(HealthReport(id=str(uuid.uuid4()), worker_id=worker.id, district_id=dist.id, village=worker.village, report_date=rdate, source=ReportSource.sms, raw_text=f"REPORT malaria {mal} diarrhea {dia}", malaria=mal, diarrhea=dia, pneumonia=pne, cholera=cho, measles=0, typhoid=typ, total_cases=mal+dia+pne+cho+typ))
                rcount += 1

        await db.commit()

    print("\n" + "═"*62)
    print("  HealthSense AI — Seeded")
    print(f"  {len(UGANDA_DISTRICTS)} districts | {len(workers)} workers | {rcount} reports")
    print("\n  Role               Email                              Password")
    print("  " + "─"*60)
    for u in DEMO_USERS:
        print(f"  {u['role']:<20} {u['email']:<35} {u['password']}")
    print("═"*62 + "\n")

if __name__ == "__main__":
    asyncio.run(seed())
