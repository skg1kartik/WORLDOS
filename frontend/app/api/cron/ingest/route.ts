import Parser from "rss-parser";
import { db, databaseConfigured } from "@/lib/db";
import { FEEDS } from "@/lib/sources";
import { isAuthorizedCron, json } from "@/lib/http";
export const runtime = "nodejs";
export const maxDuration = 60;
const parser = new Parser({ timeout: 10000, headers: { "User-Agent": "WORLDOS/1.0 (+https://worldos.app)" } });
const clean = (s: string, max = 600) =>
  s.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim().slice(0, max);

export async function GET(request: Request) {
  if (!isAuthorizedCron(request)) return json({ error: "Unauthorized" }, 401);
  if (!databaseConfigured()) return json({ error: "DATABASE_URL is not configured" }, 503);
  const sql = db();
  const now = Date.now();
  // Feeds run in parallel; one failing feed never blocks the others.
  type FeedResult = { feed: string; ok: true; inserted: number; skipped: number } | { feed: string; ok: false; error: string };
  const results: FeedResult[] = await Promise.all(FEEDS.map(async (feed): Promise<FeedResult> => {
    try {
      const parsed = await parser.parseURL(feed.url);
      let inserted = 0, skipped = 0;
      for (const item of (parsed.items || []).slice(0, 25)) {
        const url = item.link?.trim() ?? "";
        const title = clean(item.title || "", 300);
        const when = Date.parse(item.isoDate || item.pubDate || "");
        // Reject: non-https links, empty titles, undated items, and dates in the future.
        if (!url.startsWith("https://") || !title || Number.isNaN(when) || when > now + 3600_000) { skipped++; continue; }
        const summary = clean(item.contentSnippet || item.summary || "");
        const r = await sql`
          INSERT INTO stories (title, summary, category, source, source_url, published_at, importance, is_demo, tags)
          SELECT ${title}, ${summary}, ${feed.category}, ${feed.name}, ${url}, ${new Date(when).toISOString()}, 3, false, ''
          WHERE NOT EXISTS (SELECT 1 FROM stories WHERE lower(title) = lower(${title}) AND source = ${feed.name})
          ON CONFLICT (source_url) DO NOTHING RETURNING id`;
        inserted += r.length;
      }
      return { feed: feed.name, ok: true, inserted, skipped };
    } catch (error) {
      console.error("WORLDOS feed ingestion failed", feed.name, error);
      return { feed: feed.name, ok: false, error: error instanceof Error ? error.message : "unknown" };
    }
  }));
  const failed = results.filter((r) => !r.ok).length;
  return json({ ok: failed === 0, inserted: results.reduce((n, r) => n + (r.ok ? r.inserted : 0), 0), failed, results, completedAt: new Date().toISOString() });
}
