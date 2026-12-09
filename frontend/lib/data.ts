import "server-only";
import { db, databaseConfigured, databaseUrlProblem } from "./db";

export type Story = {
  id: number; title: string; summary: string; category: string; source: string;
  source_url: string; published_at: string; is_demo: boolean;
};
export type DayCount = { day: string; count: number };
export type CategoryDelta = { category: string; last24h: number; prev24h: number; total7d: number };
export type Feed = {
  state: "ok" | "empty" | "unconfigured" | "error";
  stories: Story[]; ingestedAt: string | null;
  perDay: DayCount[]; deltas: CategoryDelta[];
};

export async function getFeed(): Promise<Feed> {
  const base = { stories: [], ingestedAt: null, perDay: [], deltas: [] };
  if (!databaseConfigured()) return { state: "unconfigured", ...base };
  try {
    const sql = db();
    const [stories, meta, perDay, deltas] = await Promise.all([
      sql`SELECT id, title, summary, category, source, source_url, published_at, is_demo
          FROM stories WHERE is_demo = false AND published_at <= NOW() + INTERVAL '1 hour'
          ORDER BY published_at DESC LIMIT 60`,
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
    const list = (stories as unknown as Story[]).map((s) => ({ ...s, published_at: new Date(s.published_at).toISOString() }));
    const t = (meta[0] as { t: string | null } | undefined)?.t;
    return {
      state: list.length ? "ok" : "empty", stories: list,
      ingestedAt: t ? new Date(t).toISOString() : null,
      perDay: perDay as unknown as DayCount[], deltas: deltas as unknown as CategoryDelta[],
    };
  } catch (e) {
    // warn, not error: a down database is a handled state and should not trip the dev error overlay
    const cause = e instanceof Error && e.cause instanceof Error ? ` (${e.cause.message})` : "";
    console.warn(`WORLDOS database unavailable: ${databaseUrlProblem() ?? (e instanceof Error ? e.message : "unknown")}${cause}`);
    return { state: "error", ...base };
  }
}
