import { db, databaseConfigured } from "@/lib/db";
import { json } from "@/lib/http";
export const runtime = "nodejs";
export async function GET(request: Request) {
  if (!databaseConfigured()) return json({ snapshots: [], mode: "unconfigured" });
  const field = new URL(request.url).searchParams.get("field");
  const rows = field
    ? await db()`SELECT id, field, metric, value, unit, recorded_at, source, is_demo FROM snapshots WHERE field = ${field} ORDER BY recorded_at ASC LIMIT 1000`
    : await db()`SELECT id, field, metric, value, unit, recorded_at, source, is_demo FROM snapshots ORDER BY recorded_at ASC LIMIT 1000`;
  return json({ snapshots: rows, mode: "database" });
}
