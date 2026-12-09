import "server-only";
import Parser from "rss-parser";
import { FEEDS } from "./sources";
import { clean, urlKey } from "./text";
import type { Story } from "./data";

const parser = new Parser();

/** Reads the feeds directly (cached ~15 min by Next). Used when no database is available. */
export async function fetchLive(): Promise<{ stories: Story[]; failed: string[] }> {
  const now = Date.now();
  const settled = await Promise.allSettled(FEEDS.map(async (f) => {
    const r = await fetch(f.url, { next: { revalidate: 900 }, signal: AbortSignal.timeout(8000), headers: { "User-Agent": "WORLDOS/1.0" } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const feed = await parser.parseString(await r.text());
    return (feed.items || []).slice(0, 25).flatMap((i): Story[] => {
      const url = i.link?.trim() ?? "", title = clean(i.title || "", 300), when = Date.parse(i.isoDate || i.pubDate || "");
      if (!url.startsWith("https://") || !title || Number.isNaN(when) || when > now + 3600_000) return [];
      return [{ id: urlKey(url), title, summary: clean(i.contentSnippet || i.summary || ""), category: f.category, source: f.name,
        source_url: url, published_at: new Date(when).toISOString(), is_demo: false }];
    });
  }));
  const seen = new Set<string>();
  const stories = settled.flatMap((s) => (s.status === "fulfilled" ? s.value : []))
    .filter((s) => { const k = `${s.source}|${s.title.toLowerCase()}`; return seen.has(k) ? false : (seen.add(k), true); })
    .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at)).slice(0, 80);
  return { stories, failed: FEEDS.filter((_, i) => settled[i].status === "rejected").map((f) => f.name) };
}
