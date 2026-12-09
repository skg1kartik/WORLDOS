# WORLDOS — Global Progress Intelligence

A runnable full-stack starter for tracking technology, markets, science, space, energy and world developments over time.

## Stack
- Frontend: Next.js 15, React 19, TypeScript, Tailwind CSS, Recharts, Lucide
- Backend: FastAPI, SQLModel, SQLite by default (PostgreSQL-ready)
- Data: source-attributed demo records, RSS ingestion endpoint, snapshot comparison API

## Run locally

### 1. Backend
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
API docs: http://localhost:8000/docs

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:3000

Set `NEXT_PUBLIC_API_URL=http://localhost:8000` in `frontend/.env.local` if needed.

## Live data setup
The app is fully navigable with seeded demo data. To enable real feeds:
1. Configure RSS URLs in `backend/app/config.py`.
2. Run `POST /api/ingest/rss` or schedule it with cron/GitHub Actions.
3. Add a market-data provider in `backend/app/providers/markets.py` and set its API key as an environment variable.
4. Keep provider terms, rate limits, timestamps and attribution visible.

Do not present seeded values as live prices. The UI labels demo records as sample data. Market API credentials belong only on the backend.

## Project structure
```
WORLDOS/
  backend/
    app/
      main.py
      models.py
      seed.py
      config.py
      providers/rss.py
      providers/markets.py
    requirements.txt
  frontend/
    app/
      globals.css
      layout.tsx
      page.tsx
    components/
      dashboard.tsx
      charts.tsx
    lib/api.ts
    package.json
    tailwind.config.ts
    tsconfig.json
```

## Production checklist
- Replace SQLite with managed PostgreSQL (`DATABASE_URL`).
- Add authentication and per-user saved stories.
- Add API keys for financial data and news providers.
- Add background scheduler/queue and ingestion monitoring.
- Add deduplication, source reliability metadata and editorial review.
- Store immutable daily snapshots and record data provenance.
