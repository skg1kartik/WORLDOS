import { db, databaseConfigured } from "@/lib/db";
import { json } from "@/lib/http";
export const runtime = "nodejs";
export async function GET(request: Request) {
  if (!databaseConfigured()) return json({ error: "Database is not configured" }, 503);
  const p = new URL(request.url).searchParams;
  const field = p.get("field"), from = p.get("from"), to = p.get("to");
  if (!field || !from || !to || Number.isNaN(Date.parse(from)) || Number.isNaN(Date.parse(to)) || Date.parse(from) > Date.parse(to))
    return json({ error: "Provide a field and valid from/to dates; from must not be after to." }, 400);
  const rows = await db()`SELECT metric, value, unit, recorded_at, is_demo FROM snapshots WHERE field = ${field} AND recorded_at >= ${from} AND recorded_at <= ${to} ORDER BY recorded_at ASC`;
  if (rows.length < 2) return json({ field, available: false, message: "At least two observations are required in this date range." });
  type Row = { metric: string; value: number; unit: string; is_demo: boolean };
  const first = rows[0] as Row, last = rows[rows.length - 1] as Row;
  const change = Number(last.value) - Number(first.value);
  return json({ field, metric: first.metric, from_value: Number(first.value), to_value: Number(last.value),
    change, change_percent: Number(first.value) ? change / Number(first.value) * 100 : null,
    unit: first.unit, observations: rows.length, demo: Boolean(first.is_demo || last.is_demo) });
}
