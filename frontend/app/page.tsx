import Link from "next/link";
import { getFeed, type Story } from "@/lib/data";
import { getMarkets } from "@/lib/markets";
import { FEEDS } from "@/lib/sources";
import { SaveButton, SinceLastVisit } from "@/components/Personal";
import { DayBars, Meta, ago } from "@/components/Pieces";

export const revalidate = 300; // regenerate at most every 5 minutes

const NAV = [["Today", "#today"], ["What changed", "#changed"], ["Markets", "#markets"], ["Sources", "#sources"]] as const;

function Empty({ title, body }: { title: string; body: string }) {
  return <div className="note"><strong className="text-[var(--text)]">{title}</strong><br />{body}</div>;
}
function StatusNote({ state }: { state: string }) {
  if (state === "unconfigured") return <Empty title="No database connected." body="Set DATABASE_URL and run db/schema.sql, then call /api/cron/ingest to collect stories. Nothing on this page is sample data." />;
  if (state === "error") return <Empty title="The story database could not be reached." body="Existing data is unchanged. This page retries every few minutes." />;
  return <Empty title="No stories collected yet." body="The database is connected but the ingest job has not stored anything. Trigger /api/cron/ingest with your CRON_SECRET." />;
}
const Title = ({ s, cls }: { s: Story; cls: string }) => (
  <a href={s.source_url} target="_blank" rel="noopener noreferrer" className={`link ${cls}`}>{s.title}</a>
);

export default async function Home() {
  const [feed, markets] = await Promise.all([getFeed(), getMarkets()]);
  const now = new Date();
  const today = now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const [lead, ...rest] = feed.stories;
  const second = rest.slice(0, 3), more = rest.slice(3, 24);

  return (
    <>
      <header className="rule-b sticky top-0 z-20 border-b border-[var(--line)] bg-[var(--bg)]/95 backdrop-blur">
        <div className="wrap flex h-14 items-center justify-between gap-4">
          <Link href="/" className="font-semibold tracking-[.12em]" aria-label="WORLDOS home">WORLDOS</Link>
          <nav aria-label="Primary" className="flex gap-5 overflow-x-auto text-sm">
            {NAV.map(([l, h]) => <a key={h} href={h} className="muted link whitespace-nowrap">{l}</a>)}
          </nav>
        </div>
      </header>

      <main>
        <section className="wrap pb-10 pt-12 md:pt-20">
          <p className="muted text-sm">
            {today} · {feed.ingestedAt ? <>Last collected <time dateTime={feed.ingestedAt}>{ago(feed.ingestedAt)}</time></> : "No collection recorded"}
          </p>
          <h1 className="serif mt-4 max-w-4xl text-[clamp(2.6rem,7vw,5.5rem)] font-medium leading-[1.02] tracking-tight">The world, in progress.</h1>
          <p className="muted mt-6 max-w-xl text-lg leading-relaxed">Source-linked developments in AI, chips, science, space and energy. Every item links to the original reporting; nothing here is invented.</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <a href="#today" className="underline decoration-[var(--accent)] underline-offset-4">Read today’s developments</a>
            {feed.state === "ok" && <span className="muted">{feed.stories.length} stories stored from {new Set(feed.stories.map((s) => s.source)).size} sources</span>}
          </div>
          {feed.state === "ok" && <div className="mt-8"><SinceLastVisit times={feed.stories.map((s) => s.published_at)} /></div>}
        </section>

        <section id="today" className="wrap border-t border-[var(--line)] py-10">
          <h2 className="serif text-3xl">Today’s intelligence</h2>
          <p className="muted mt-1 text-sm">Newest first, as published by each source. Ordering is by publication time; no importance ranking is applied.</p>
          {feed.state !== "ok" ? <div className="mt-6"><StatusNote state={feed.state} /></div> : (
            <div className="mt-8 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
              <article>
                <p className="muted mb-2 text-xs">{lead.category}</p>
                <h3 className="serif text-3xl leading-tight md:text-4xl"><Title s={lead} cls="" /></h3>
                {lead.summary && <p className="mt-4 max-w-2xl leading-relaxed text-[#c4c1ba]">{lead.summary}</p>}
                <div className="mt-4 flex items-center gap-4"><Meta s={lead} /><SaveButton id={lead.id} title={lead.title} /></div>
              </article>
              <div className="divide-y divide-[var(--line)] border-t border-[var(--line)] lg:border-l lg:border-t-0 lg:pl-8">
                {second.map((s) => (
                  <article key={s.id} className="py-4 first:pt-0 lg:first:pt-0">
                    <p className="muted mb-1 text-xs">{s.category}</p>
                    <h3 className="font-medium leading-snug"><Title s={s} cls="" /></h3>
                    <div className="mt-2 flex items-center gap-4"><Meta s={s} /><SaveButton id={s.id} title={s.title} /></div>
                  </article>))}
              </div>
              <ul className="lg:col-span-2 grid gap-x-10 border-t border-[var(--line)] md:grid-cols-2">
                {more.map((s) => (
                  <li key={s.id} className="flex items-baseline justify-between gap-4 border-b border-[var(--line)] py-3 text-sm">
                    <span><Title s={s} cls="" /><br /><Meta s={s} /></span>
                    <SaveButton id={s.id} title={s.title} />
                  </li>))}
              </ul>
            </div>)}
          <p className="muted mt-6 text-xs">Summaries are the publishers’ own feed excerpts, not AI-generated. Saved items are kept only in this browser.</p>
        </section>

        <section id="changed" className="wrap border-t border-[var(--line)] py-10">
          <h2 className="serif text-3xl">What changed</h2>
          <p className="muted mt-1 max-w-2xl text-sm">Publication volume by category: the last 24 hours against the 24 hours before. Counts come from stored stories only. Longer comparisons appear once more history is stored.</p>
          {feed.state !== "ok" ? <div className="mt-6"><StatusNote state={feed.state} /></div> : (
            <div className="mt-6 grid gap-10 lg:grid-cols-2">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <caption className="sr-only">Stories per category, last 24 hours versus previous 24 hours</caption>
                  <thead className="muted text-left text-xs"><tr><th scope="col" className="py-2 font-normal">Category</th><th scope="col" className="text-right font-normal">24h</th><th scope="col" className="text-right font-normal">Prior 24h</th><th scope="col" className="text-right font-normal">Change</th><th scope="col" className="text-right font-normal">7 days</th></tr></thead>
                  <tbody>{feed.deltas.map((d) => { const diff = d.last24h - d.prev24h; return (
                    <tr key={d.category} className="border-t border-[var(--line)]"><th scope="row" className="py-2 text-left font-normal">{d.category}</th>
                      <td className="text-right tabular-nums">{d.last24h}</td><td className="text-right tabular-nums muted">{d.prev24h}</td>
                      <td className="text-right tabular-nums" style={{ color: diff > 0 ? "var(--up)" : diff < 0 ? "var(--down)" : "var(--muted)" }}>{diff > 0 ? "+" : ""}{diff}</td>
                      <td className="text-right tabular-nums muted">{d.total7d}</td></tr>); })}</tbody>
                </table>
              </div>
              <div><h3 className="mb-3 text-sm font-medium">Stories per day, 14 days</h3><DayBars data={feed.perDay} now={now.getTime()} /></div>
            </div>)}
        </section>

        <section id="markets" className="wrap border-t border-[var(--line)] py-10">
          <h2 className="serif text-3xl">Semiconductor markets</h2>
          {markets.state === "unconfigured" && <div className="mt-4"><Empty title="Market quotes are off." body="Add FINNHUB_API_KEY (server-side only) to show NVDA, AMD, INTC, TSM, AVGO and QCOM." /></div>}
          {markets.state === "error" && <div className="mt-4"><Empty title="Quotes unavailable." body={markets.message} /></div>}
          {markets.state === "ok" && <>
            <div className="mt-6 grid grid-cols-2 gap-px bg-[var(--line)] sm:grid-cols-3 lg:grid-cols-6">
              {markets.quotes.map((q) => (
                <div key={q.symbol} className="bg-[var(--bg)] p-4">
                  <div className="muted text-xs">{q.symbol}</div>
                  <div className="mt-1 text-xl tabular-nums">{q.price.toFixed(2)}</div>
                  <div className="text-sm tabular-nums" style={{ color: q.change >= 0 ? "var(--up)" : "var(--down)" }}>{q.change >= 0 ? "+" : ""}{q.change.toFixed(2)} ({q.changePercent.toFixed(2)}%)</div>
                  <div className="muted mt-1 text-[11px]">{q.asOf ? <>as of <time dateTime={q.asOf}>{new Date(q.asOf).toISOString().slice(0, 16).replace("T", " ")} UTC</time></> : "time not provided"}</div>
                </div>))}
            </div>
            <p className="muted mt-3 text-xs">USD, change versus previous close. Source: Finnhub, refreshed at most every 5 minutes; may be delayed depending on your plan. {markets.failed.length > 0 && `Unavailable: ${markets.failed.join(", ")}. `}Market data, not advice.</p>
          </>}
        </section>

        <section id="sources" className="wrap border-t border-[var(--line)] py-10">
          <h2 className="serif text-3xl">Sources and data status</h2>
          <p className="muted mt-1 max-w-2xl text-sm">What is tracked today, and what is not yet built.</p>
          <ul className="mt-5 grid gap-x-10 text-sm md:grid-cols-2">
            {FEEDS.map((f) => <li key={f.url} className="flex justify-between border-t border-[var(--line)] py-2"><span>{f.name}</span><span className="muted">{f.category}</span></li>)}
          </ul>
          <div className="mt-6"><Empty title="Not yet collected" body="Hugging Face model activity, GitHub releases, World Bank indicators, dated snapshots and historical comparison have no ingestion code yet, so WORLDOS shows no charts or claims for them." /></div>
        </section>
      </main>
      <footer className="border-t border-[var(--line)]"><div className="wrap muted py-6 text-xs">WORLDOS · Headlines and short excerpts belong to their publishers. Visit the original source for full reporting.</div></footer>
    </>
  );
}
