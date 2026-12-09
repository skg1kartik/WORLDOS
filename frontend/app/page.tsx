import Link from "next/link";
import { getFeed } from "@/lib/data";
import { getMarkets } from "@/lib/markets";
import { CATEGORIES, CATEGORY_COLOR, FEEDS } from "@/lib/sources";
import { SinceLastVisit } from "@/components/Personal";
import { FeedBrowser } from "@/components/FeedBrowser";
import { DayBars, ago } from "@/components/Pieces";

export const revalidate = 300;
const NAV = [["Today", "#today"], ["Pulse", "#pulse"], ["Changes", "#changed"], ["Markets", "#markets"], ["Sources", "#sources"]] as const;

const Note = ({ title, body }: { title: string; body: string }) => <div className="note"><strong className="text-[var(--text)]">{title}</strong><br />{body}</div>;
const Section = ({ id, title, sub, children }: { id: string; title: string; sub?: string; children: React.ReactNode }) => (
  <section id={id} className="wrap">
   <div className="border-t border-[var(--line)] py-14 md:py-20">
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
      <h2 className="serif text-3xl md:text-4xl">{title}</h2>
      {sub && <p className="muted max-w-xl text-sm leading-relaxed">{sub}</p>}
    </div>
    {children}
   </div>
  </section>
);

export default async function Home() {
  const [feed, markets] = await Promise.all([getFeed(), getMarkets()]);
  const nowMs = new Date().getTime();
  const today = new Date(nowMs).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const n24 = feed.deltas.reduce((n, d) => n + d.last24h, 0);
  const sources = new Set(feed.stories.map((s) => s.source)).size;
  const cats = feed.deltas.map((d) => d.category).sort((a, b) => CATEGORIES.indexOf(a as never) - CATEGORIES.indexOf(b as never));
  const maxCat = Math.max(1, ...feed.deltas.map((d) => d.total7d));

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-[var(--line)] bg-[var(--bg)]/90 backdrop-blur">
        <div className="wrap flex h-14 items-center justify-between gap-4">
          <Link href="/" className="font-semibold tracking-[.14em]" aria-label="WORLDOS home">WORLDOS</Link>
          <nav aria-label="Primary" className="flex items-center gap-5 overflow-x-auto text-sm">
            {NAV.map(([l, h]) => <a key={h} href={h} className="muted link whitespace-nowrap">{l}</a>)}
          </nav>
          <span className="hidden items-center gap-2 text-xs md:flex" style={{ color: feed.mode === "live" ? "var(--warn)" : "var(--up)" }}>
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />{feed.mode === "live" ? "Live feeds" : "Stored data"}
          </span>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div aria-hidden className="gridbg pointer-events-none absolute inset-0" />
          <div className="wrap relative grid gap-12 py-14 md:py-24 lg:grid-cols-[1.6fr_1fr] lg:items-end">
            <div>
              <p className="muted text-sm">{today}{feed.ingestedAt && <> · refreshed <time dateTime={feed.ingestedAt}>{ago(feed.ingestedAt, nowMs)}</time></>}</p>
              <h1 className="serif mt-5 text-[clamp(3rem,8vw,6.5rem)] font-medium leading-[.98] tracking-tight">The world,<br />in progress.</h1>
              <p className="muted mt-7 max-w-xl text-lg leading-relaxed">Source-linked developments in AI, chips, science, space and energy. Every item links to the original reporting; nothing here is invented.</p>
              <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm">
                <a href="#today" className="border border-[var(--text)] px-5 py-2.5 font-medium hover:bg-[var(--text)] hover:text-[var(--bg)]">Read today’s developments</a>
                <a href="#changed" className="muted link underline underline-offset-4">What changed in 24h</a>
              </div>
              {feed.state === "ok" && feed.mode === "database" && <div className="mt-8"><SinceLastVisit times={feed.stories.map((s) => s.published_at)} /></div>}
            </div>
            <dl className="grid grid-cols-3 gap-px bg-[var(--line)] border border-[var(--line)] lg:grid-cols-1" aria-label="At a glance">
              {[["Stories, last 24h", feed.state === "ok" ? n24 : "–"], ["Sources reporting", feed.state === "ok" ? sources : "–"], ["Categories active", feed.state === "ok" ? feed.deltas.length : "–"]].map(([k, v]) => (
                <div key={k as string} className="bg-[var(--bg)] p-4 lg:flex lg:items-baseline lg:justify-between lg:p-5">
                  <dt className="muted text-xs lg:text-sm">{k}</dt><dd className="serif text-3xl tabular-nums lg:text-4xl">{v}</dd>
                </div>))}
            </dl>
          </div>
        </section>

        {feed.mode === "live" && (
          <div className="wrap pb-2"><Note title="Showing live feed data, not stored history."
            body={`${feed.dbNote ?? ""} Stories are read straight from the sources and cached for ~15 minutes. Connect Neon and run the ingest job to enable stored history and day-over-day comparison.${feed.failedFeeds.length ? ` Feeds that failed: ${feed.failedFeeds.join(", ")}.` : ""}`} /></div>
        )}

        <Section id="pulse" title="Global pulse" sub="Stories published in the last 7 days per category. The bar compares categories; it is publication volume, not a measure of progress.">
          {feed.state !== "ok" ? <Note title="No stories available." body="No feed returned usable stories, so there is nothing to measure." /> : (
            <div className="grid border-l border-t border-[var(--line)] sm:grid-cols-2 lg:grid-cols-4">
              {feed.deltas.map((d) => { const diff = d.last24h - d.prev24h; const col = CATEGORY_COLOR[d.category] ?? "var(--accent)"; return (
                <div key={d.category} className="border-b border-r border-[var(--line)] p-5">
                  <div className="flex items-center justify-between text-sm"><span style={{ color: col }}>{d.category}</span>
                    {feed.mode === "database" || d.prev24h > 0 ? <span className="text-xs tabular-nums" style={{ color: diff > 0 ? "var(--up)" : diff < 0 ? "var(--down)" : "var(--muted)" }}>{diff > 0 ? "▲" : diff < 0 ? "▼" : "–"} {Math.abs(diff)} vs prior 24h</span> : null}</div>
                  <div className="serif mt-3 text-4xl tabular-nums">{d.total7d}<span className="muted ml-2 font-sans text-xs">in 7 days</span></div>
                  <div className="mt-4 h-1 bg-[var(--line)]"><div className="h-1" style={{ width: `${(d.total7d / maxCat) * 100}%`, background: col }} /></div>
                  <div className="muted mt-2 text-xs">{d.last24h} in the last 24 hours</div>
                </div>); })}
            </div>)}
        </Section>

        <Section id="today" title="Today’s intelligence" sub="Newest first, exactly as each publisher dated it. No importance ranking is applied; summaries are the publishers’ own excerpts.">
          {feed.state !== "ok" ? <Note title="No stories available." body="Every feed failed or returned nothing usable. Check the Sources section below and your server’s network access." />
            : <FeedBrowser stories={feed.stories} categories={cats} now={nowMs} />}
        </Section>

        <Section id="changed" title="What changed" sub="Last 24 hours against the 24 hours before, from stories in this dataset only. Longer comparisons appear once history is stored in the database.">
          {feed.state !== "ok" ? <Note title="Nothing to compare." body="No stories available." /> : (
            <div className="grid gap-12 lg:grid-cols-2">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <caption className="sr-only">Stories per category, last 24 hours versus previous 24 hours</caption>
                  <thead className="muted text-left text-xs"><tr><th scope="col" className="py-2 font-normal">Category</th><th scope="col" className="text-right font-normal">24h</th><th scope="col" className="text-right font-normal">Prior 24h</th><th scope="col" className="text-right font-normal">Change</th><th scope="col" className="text-right font-normal">7 days</th></tr></thead>
                  <tbody>{feed.deltas.map((d) => { const diff = d.last24h - d.prev24h; return (
                    <tr key={d.category} className="border-t border-[var(--line)]"><th scope="row" className="py-3 text-left font-normal">{d.category}</th>
                      <td className="text-right tabular-nums">{d.last24h}</td><td className="muted text-right tabular-nums">{d.prev24h}</td>
                      <td className="text-right tabular-nums" style={{ color: diff > 0 ? "var(--up)" : diff < 0 ? "var(--down)" : "var(--muted)" }}>{diff > 0 ? "+" : ""}{diff}</td>
                      <td className="muted text-right tabular-nums">{d.total7d}</td></tr>); })}</tbody>
                </table>
              </div>
              <div><h3 className="mb-4 text-sm font-medium">Stories per day, 14 days</h3><DayBars data={feed.perDay} now={nowMs} /></div>
            </div>)}
        </Section>

        <Section id="markets" title="Semiconductor markets" sub="Quotes from Finnhub. Market data, not advice; may be delayed depending on your plan.">
          {markets.state === "unconfigured" && <Note title="Market quotes are off." body="Add FINNHUB_API_KEY to frontend/.env.local (free key at finnhub.io) and restart. It is used only on the server." />}
          {markets.state === "error" && <Note title="Quotes unavailable." body={markets.message} />}
          {markets.state === "ok" && <>
            <div className="grid grid-cols-2 border-l border-t border-[var(--line)] sm:grid-cols-3 lg:grid-cols-6">
              {markets.quotes.map((q) => (
                <div key={q.symbol} className="border-b border-r border-[var(--line)] p-5">
                  <div className="muted text-xs">{q.symbol}</div>
                  <div className="serif mt-1 text-3xl tabular-nums">{q.price.toFixed(2)}</div>
                  <div className="text-sm tabular-nums" style={{ color: q.change >= 0 ? "var(--up)" : "var(--down)" }}>{q.change >= 0 ? "+" : ""}{q.change.toFixed(2)} ({q.changePercent.toFixed(2)}%)</div>
                  <div className="muted mt-2 text-[11px]">{q.asOf ? <time dateTime={q.asOf}>{new Date(q.asOf).toISOString().slice(0, 16).replace("T", " ")} UTC</time> : "time not provided"}</div>
                </div>))}
            </div>
            <p className="muted mt-3 text-xs">USD, change vs previous close.{markets.failed.length > 0 && ` Unavailable: ${markets.failed.join(", ")}.`}</p>
          </>}
        </Section>

        <Section id="sources" title="Sources and data status" sub="What is tracked, and what is not yet built.">
          <ul className="grid gap-x-12 text-sm md:grid-cols-2">
            {FEEDS.map((f) => <li key={f.url} className="flex justify-between border-t border-[var(--line)] py-3"><span>{f.name}{feed.failedFeeds.includes(f.name) && <span style={{ color: "var(--down)" }}> · failed</span>}</span><span className="muted">{f.category}</span></li>)}
          </ul>
          <div className="mt-8"><Note title="Not yet collected" body="Hugging Face model activity, GitHub releases, World Bank indicators, dated snapshots and historical comparison have no ingestion code yet, so WORLDOS shows no charts or claims for them." /></div>
        </Section>
      </main>
      <footer className="border-t border-[var(--line)]"><div className="wrap muted py-8 text-xs">WORLDOS · Headlines and short excerpts belong to their publishers. Visit the original source for full reporting.</div></footer>
    </>
  );
}
