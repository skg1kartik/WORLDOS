import type { DayCount, Story } from "@/lib/data";

export function ago(iso: string, now = Date.now()) {
  const m = Math.max(0, Math.round((now - Date.parse(iso)) / 60000));
  return m < 60 ? `${m}m ago` : m < 1440 ? `${Math.floor(m / 60)}h ago` : `${Math.floor(m / 1440)}d ago`;
}
export const Meta = ({ s }: { s: Story }) => (
  <span className="muted text-xs">{s.source} · <time dateTime={s.published_at}>{ago(s.published_at)}</time></span>
);

/** Server-rendered bars: no client JS. Zero-days are shown as zero, not hidden. */
export function DayBars({ data, now }: { data: DayCount[]; now: number }) {
  const map = new Map(data.map((d) => [d.day, d.count]));
  const days = Array.from({ length: 14 }, (_, i) => new Date(now - (13 - i) * 864e5).toISOString().slice(0, 10));
  const vals = days.map((d) => map.get(d) ?? 0), max = Math.max(1, ...vals);
  const desc = `Stories published per day over the last 14 days. ${days.map((d, i) => `${d}: ${vals[i]}`).join("; ")}.`;
  return (
    <figure>
      <svg viewBox="0 0 280 90" role="img" aria-label={desc} className="w-full" style={{ maxWidth: 560 }}>
        {vals.map((v, i) => { const h = (v / max) * 70; return (
          <g key={days[i]}><title>{`${days[i]}: ${v} stories`}</title>
            <rect x={i * 20 + 2} y={74 - h} width={16} height={Math.max(h, 1)} fill={i === 13 ? "var(--accent)" : "#3b434f"} /></g>); })}
        <line x1="0" x2="280" y1="74.5" y2="74.5" stroke="var(--line)" />
        <text x="2" y="87" fill="var(--muted)" fontSize="8">{days[0].slice(5)}</text>
        <text x="278" y="87" fill="var(--muted)" fontSize="8" textAnchor="end">{days[13].slice(5)} (today, UTC, partial)</text>
      </svg>
      <figcaption className="muted mt-2 text-xs">Unit: stories published by the tracked feeds per UTC day. Max {max}. Measures feed volume, not the pace of progress.</figcaption>
    </figure>
  );
}
