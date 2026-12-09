"use client";
import { useState } from "react";
import type { Story } from "@/lib/data";
import { CATEGORY_COLOR } from "@/lib/sources";
import { SaveButton } from "./Personal";

const ago = (iso: string, now: number) => {
  const m = Math.max(0, Math.round((now - Date.parse(iso)) / 60000));
  return m < 60 ? `${m}m ago` : m < 1440 ? `${Math.floor(m / 60)}h ago` : `${Math.floor(m / 1440)}d ago`;
};
const Tag = ({ c }: { c: string }) => (
  <span className="inline-flex items-center gap-2 text-xs" style={{ color: CATEGORY_COLOR[c] ?? "var(--muted)" }}>
    <span aria-hidden className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: "currentColor" }} />{c}</span>
);
const Src = ({ s, now }: { s: Story; now: number }) => <span className="muted text-xs">{s.source} · <time dateTime={s.published_at}>{ago(s.published_at, now)}</time></span>;
const Open = ({ s, cls }: { s: Story; cls?: string }) => <a href={s.source_url} target="_blank" rel="noopener noreferrer" className={`link ${cls ?? ""}`}>{s.title}</a>;

export function FeedBrowser({ stories, categories, now }: { stories: Story[]; categories: string[]; now: number }) {
  const [cat, setCat] = useState<string>("All");
  const shown = cat === "All" ? stories : stories.filter((s) => s.category === cat);
  const [lead, ...rest] = shown;
  return (
    <div>
      <div role="group" aria-label="Filter by category" className="flex gap-2 overflow-x-auto pb-1">
        {["All", ...categories].map((c) => <button key={c} type="button" className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}
      </div>
      {!lead ? <p className="note mt-6">No stories in this category right now.</p> : (
        <div className="mt-8 grid gap-10 lg:grid-cols-[1.5fr_1fr]">
          <article className="border-t-2 pt-5" style={{ borderColor: CATEGORY_COLOR[lead.category] ?? "var(--line)" }}>
            <Tag c={lead.category} />
            <h3 className="serif mt-3 text-3xl leading-[1.1] md:text-[2.6rem]"><Open s={lead} /></h3>
            {lead.summary && <p className="mt-4 max-w-2xl leading-relaxed text-[#c4c1ba]">{lead.summary}</p>}
            <div className="mt-5 flex items-center gap-4"><Src s={lead} now={now} /><SaveButton id={lead.id} title={lead.title} /></div>
          </article>
          <div className="grid gap-px bg-[var(--line)] self-start">
            {rest.slice(0, 4).map((s) => (
              <article key={s.id} className="bg-[var(--bg)] py-4 pl-5" style={{ boxShadow: `inset 2px 0 0 ${CATEGORY_COLOR[s.category] ?? "var(--line)"}` }}>
                <Tag c={s.category} />
                <h3 className="mt-1 font-medium leading-snug"><Open s={s} /></h3>
                <div className="mt-2 flex items-center gap-4"><Src s={s} now={now} /><SaveButton id={s.id} title={s.title} /></div>
              </article>))}
          </div>
          <ul className="grid gap-x-10 border-t border-[var(--line)] md:grid-cols-2 lg:col-span-2">
            {rest.slice(4, 28).map((s) => (
              <li key={s.id} className="flex items-start justify-between gap-4 border-b border-[var(--line)] py-3 text-sm">
                <span><Tag c={s.category} /><br /><Open s={s} /><br /><Src s={s} now={now} /></span>
                <SaveButton id={s.id} title={s.title} />
              </li>))}
          </ul>
        </div>)}
    </div>
  );
}
