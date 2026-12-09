"use client";
import { useEffect, useSyncExternalStore } from "react";

const LAST = "worldos:lastVisit", SAVED = "worldos:saved";
const get = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k: string, v: string) => { try { localStorage.setItem(k, v); window.dispatchEvent(new Event("worldos:storage")); } catch { /* storage blocked: feature degrades */ } };
const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb); window.addEventListener("worldos:storage", cb);
  return () => { window.removeEventListener("storage", cb); window.removeEventListener("worldos:storage", cb); };
};

// The previous visit is read once per page load, then the stored value is advanced.
let previous: string | null | undefined;
const prevVisit = () => (previous === undefined ? (previous = get(LAST)) : previous);

/** Counts stories newer than this browser's previous visit. Anonymous, local only. */
export function SinceLastVisit({ times }: { times: string[] }) {
  const raw = useSyncExternalStore(subscribe, prevVisit, () => "pending");
  useEffect(() => { set(LAST, String(Date.now())); }, []);
  if (raw === "pending") return <p className="muted text-sm" style={{ minHeight: 20 }}>&nbsp;</p>;
  const last = raw ? Number(raw) : NaN;
  if (Number.isNaN(last)) return <p className="muted text-sm">First visit on this browser. Next time, this line shows what is new since you left.</p>;
  const n = times.filter((t) => Date.parse(t) > last).length;
  const when = new Date(last).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
  return <p className="text-sm"><strong>{n}</strong> <span className="muted">new {n === 1 ? "story" : "stories"} since your last visit ({when}).</span></p>;
}

const parse = (raw: string | null): string[] => { try { const v = JSON.parse(raw ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };

export function SaveButton({ id, title }: { id: string; title: string }) {
  const raw = useSyncExternalStore(subscribe, () => get(SAVED) ?? "[]", () => "[]");
  const on = parse(raw).includes(id);
  const toggle = () => { const cur = parse(get(SAVED)); set(SAVED, JSON.stringify(cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id])); };
  return <button type="button" onClick={toggle} aria-pressed={on} aria-label={`${on ? "Remove from" : "Save to"} watchlist: ${title}`}
    className="text-xs underline-offset-4 hover:underline" style={{ color: on ? "var(--accent)" : "var(--muted)" }}>{on ? "Saved" : "Save"}</button>;
}
