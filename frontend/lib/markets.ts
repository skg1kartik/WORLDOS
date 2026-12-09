import "server-only";
export type Quote = { symbol: string; price: number; change: number; changePercent: number; asOf: string | null };
export type MarketsResult =
  | { state: "unconfigured" }
  | { state: "error"; message: string }
  | { state: "ok"; quotes: Quote[]; failed: string[]; provider: "Finnhub" };

export const WATCH_SYMBOLS = ["NVDA", "AMD", "INTC", "TSM", "AVGO", "QCOM"] as const;
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

export async function getMarkets(): Promise<MarketsResult> {
  const key = process.env.FINNHUB_API_KEY;
  if (!key) return { state: "unconfigured" };
  const settled = await Promise.allSettled(WATCH_SYMBOLS.map(async (symbol) => {
    const r = await fetch(`https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${key}`,
      { next: { revalidate: 300 }, signal: AbortSignal.timeout(6000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const q = await r.json();
    const price = num(q.c), change = num(q.d), pct = num(q.dp);
    // Finnhub returns zeros for unknown symbols; treat that as invalid, not as a price.
    if (price === null || price <= 0 || change === null || pct === null) throw new Error("invalid quote");
    return { symbol, price, change, changePercent: pct, asOf: q.t ? new Date(q.t * 1000).toISOString() : null } as Quote;
  }));
  const quotes = settled.flatMap((s) => (s.status === "fulfilled" ? [s.value] : []));
  const failed = WATCH_SYMBOLS.filter((_, i) => settled[i].status === "rejected");
  if (!quotes.length) return { state: "error", message: "The market provider returned no valid quotes." };
  return { state: "ok", quotes, failed, provider: "Finnhub" };
}
