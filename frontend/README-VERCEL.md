# WORLDOS — Vercel production deployment

## 0. What is deployable
The frontend is a single Next.js App Router application. API endpoints run as Vercel Functions. Persistent records live in managed PostgreSQL (Neon recommended). No production endpoint relies on a local FastAPI server or local disk.

The old `backend/` directory is retained for local experimentation/reference; Vercel production uses `frontend/app/api`.

## 1. Create the database
1. Create a Neon project at https://neon.tech and select a region close to your expected users.
2. Open Neon SQL Editor.
3. Run `db/schema.sql` from this folder.
4. Copy the pooled connection string (include SSL mode) from Neon. Keep it private.

## 2. Prepare the repository
Import the repository and set Root Directory to `frontend`, the canonical app root. Run `npm install` and `npm run build` from `frontend/`.
Push the project to a GitHub repository. Do not commit `.env.local`, credentials, or provider keys.

## 3. Import into Vercel
1. Sign in to https://vercel.com.
2. Add New → Project → Import Git Repository.
3. Choose the WORLDOS repository.
4. If using the parent folder, set Root Directory to `frontend`.
5. Framework preset: Next.js.
6. Build command: `npm run build`; Install command: `npm install`; Output directory: leave default.

## 4. Add environment variables
Add these under Project → Settings → Environment Variables. Add to Production, Preview and Development as appropriate.

- `DATABASE_URL` — Neon pooled PostgreSQL connection string (Secret)
- `CRON_SECRET` — long random secret (Secret)
- `FINNHUB_API_KEY` — optional market data key (Secret)
- `NEXT_PUBLIC_SITE_URL` — your real canonical URL (Config, e.g. https://worldos.app)

Generate CRON_SECRET locally:
`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

Never prefix secrets with `NEXT_PUBLIC_`. Redeploy after changing environment variables.

## 5. Deploy
Click Deploy. After build:
- Open `/api/health`
- Open `/api/stories`
- Open `/api/snapshots`
- Open `/api/markets`
- Open Vercel project → Settings → Cron Jobs and verify `/api/cron/ingest`.

Cron jobs execute only on Production deployments. The collector checks `CRON_SECRET` using `Authorization: Bearer <secret>`. Vercel Cron supplies this header when `CRON_SECRET` is configured.

## 6. Ingestion schedule
`vercel.json` defaults to once daily at 05:00 UTC so it can deploy on Vercel Hobby. Hobby permits only one cron execution per day; schedules more frequent than daily fail deployment. For near-live polling, upgrade to Vercel Pro and change the schedule to `*/15 * * * *` (every 15 minutes). Cron schedules use UTC. The dashboard can refresh frequently, but new source ingestion follows the configured schedule.
The collector reads the curated feeds in `lib/sources.ts`, stores source URLs, dates and attribution, and deduplicates by source URL. Feed terms and robots/access rules should be reviewed before public use.

## 7. Market data
Set `FINNHUB_API_KEY` to enable the market endpoint. The adapter requests NVDA, AMD, INTC, TSM, AVGO and QCOM quotes. Confirm your subscription permits displaying quotes publicly, whether data is delayed, and required attribution. Never imply quotes are real-time if provider terms say delayed. API endpoint: `/api/markets`.

## 8. Domain and launch
1. Buy/choose a domain.
2. Vercel Project → Settings → Domains → add it.
3. Follow the exact DNS records Vercel shows at your registrar.
4. Wait for domain verification and automatic TLS.
5. Set `NEXT_PUBLIC_SITE_URL` to the canonical HTTPS domain and redeploy.
6. Check `/robots.txt`, `/sitemap.xml`, mobile layout, metadata, and source links.

## 9. Production checks
- Configure database backups/retention in Neon.
- Add rate limiting/WAF to public search endpoints if abuse appears.
- Add an error-monitoring service (Sentry) and uptime monitoring.
- Add privacy policy, terms, contact email and source/correction policy before collecting user data.
- Add real authentication before implementing user accounts or cloud-synced bookmarks.
- Review RSS publisher terms and do not republish full copyrighted articles. Store headlines, short factual summaries, attribution and links.
- Monitor function duration, database connections, cron failures and provider quotas.
- Seed verified historical observations only with source, unit, timestamp and methodology. Never chart invented indexes as measured facts.

## Current state (honest status)
- Application root is `frontend/`. Set Vercel Root Directory to `frontend`. `next.config.ts` pins the Turbopack/tracing root so stray lockfiles elsewhere cannot change it.
- The homepage is a server component reading stored stories, with explicit unconfigured / empty / error states. No sample data is rendered anywhere.
- Ingestion: parallel feeds, per-feed results, https-only links, future/undated items rejected, URL and title+source deduplication.
- Not built yet: category pages, search, story pages, Hugging Face / GitHub / World Bank ingestion, dated snapshots UI, AI briefings. `/api/snapshots` and `/api/compare` exist but nothing fills `snapshots`.
