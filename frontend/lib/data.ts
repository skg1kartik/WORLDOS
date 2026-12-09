import "server-only";
import { db, databaseConfigured, databaseUrlProblem } from "./db";
import { fetchLive } from "./live";
import { urlKey } from "./text";

export type Story = {
  id: string; title: string; summary: string; category: string; source: string;
  source_url: string; published_at: string; is_demo: boolean;
};
export type DayCount = { day: string; count: number };
export type CategoryDelta = { category: string; last24h: number; prev24h: number; total7d: number };
export type Feed = {
  /** database = stored history; live = read straight from feeds, no history */
  mode: "database" | "live";
  state: "ok" | "empty" | "error";
  stories: Story[]; ingestedAt: string | null; failedFeeds: string[]; dbNote: string | null;
  perDay: DayCount[]; deltas: CategoryDelta[];
};

const H = 3600_000;
function summarize(stories: Story[], now: number) {
  const days = new Map<string, number>(), cats = new Map<string, CategoryDelta>();
  for (const s of stories) {
    const t = Date.parse(s.published_at), age = now - t;
    if (age < 14 * 24 * H) { const d = s.published_at.slice(0, 10); days.set(d, (days.get(d) ?? 0) + 1); }
    const c = cats.get(s.category) ?? { category: s.category, last24h: 0, prev24h: 0, total7d: 0 };
    if (age < 24 * H) c.last24h++; else if (age < 48 * H) c.prev24h++;
    if (age < 7 * 24 * H) c.total7d++;
    cats.set(s.category, c);
  }
  return { perDay: [...days].map(([day, count]) => ({ day, count })).sort((a, b) => a.day.localeCompare(b.day)),
    deltas: [...cats.values()].sort((a, b) => b.total7d - a.total7d) };
}

async function fromDatabase(): Promise<Feed> {
  const sql = db();
  const [stories, meta, perDay, deltas] = await Promise.all([
    sql`SELECT title, summary, category, source, source_url, published_at, is_demo
        FROM stories WHERE is_demo = false AND published_at <= NOW() + INTERVAL '1 hour'
        ORDER BY published_at DESC LIMIT 80`,
    sql`SELECT MAX(created_at) AS t FROM stories WHERE is_demo = false`,
    sql`SELECT to_char(date_trunc('day', published_at AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS day, COUNT(*)::int AS count
        FROM stories WHERE is_demo = false AND published_at > NOW() - INTERVAL '14 days' AND published_at <= NOW()
        GROUP BY 1 ORDER BY 1`,
    sql`SELECT category,
          COUNT(*) FILTER (WHERE published_at > NOW() - INTERVAL '24 hours')::int AS last24h,
          COUNT(*) FILTER (WHERE published_at <= NOW() - INTERVAL '24 hours' AND published_at > NOW() - INTERVAL '48 hours')::int AS prev24h,
          COUNT(*) FILTER (WHERE published_at > NOW() - INTERVAL '7 days')::int AS total7d
        FROM stories WHERE is_demo = false GROUP BY category ORDER BY total7d DESC`,
  ]);
  const list = (stories as unknown as Omit<Story, "id">[]).map((s) => ({ ...s, id: urlKey(s.source_url), published_at: new Date(s.published_at).toISOString() }));
  const t = (meta[0] as { t: string | null } | undefined)?.t;
  return { mode: "database", state: list.length ? "ok" : "empty", stories: list, ingestedAt: t ? new Date(t).toISOString() : null,
    failedFeeds: [], dbNote: null, perDay: perDay as unknown as DayCount[], deltas: deltas as unknown as CategoryDelta[] };
}

export async function getFeed(): Promise<Feed> {
  let dbNote: string | null = null;
  if (!databaseConfigured()) dbNote = "No database configured.";
  else {
    try {
      const f = await fromDatabase();
      if (f.state === "ok") return f;
      dbNote = "Database is connected but empty. Run the ingest job to store history.";
    } catch (e) {
      const cause = e instanceof Error && e.cause instanceof Error ? ` (${e.cause.message})` : "";
      dbNote = databaseUrlProblem() ?? "Database unreachable.";
      console.warn(`WORLDOS database unavailable: ${dbNote}${cause}`);
    }
  }
  // Fallback: real stories straight from the feeds. Clearly flagged as live-only (no history).
  const { stories, failed } = await fetchLive();
  const now = Date.now();
  return { mode: "live", state: stories.length ? "ok" : "error", stories, ingestedAt: stories.length ? new Date(now).toISOString() : null,
    failedFeeds: failed, dbNote, ...summarize(stories, now) };
}
