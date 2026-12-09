import { json } from "@/lib/http";
import { db, databaseConfigured } from "@/lib/db";
export const runtime = "nodejs";
export async function GET() {
  if (!databaseConfigured()) return json({ status: "degraded", service: "WORLDOS", databaseConfigured: false, timestamp: new Date().toISOString() });
  try {
    await db()`SELECT 1`;
    return json({ status: "ok", service: "WORLDOS", databaseConfigured: true, databaseConnected: true, timestamp: new Date().toISOString() });
  } catch (error) {
    console.error("WORLDOS database health check failed", error);
    return json({ status: "degraded", service: "WORLDOS", databaseConfigured: true, databaseConnected: false, timestamp: new Date().toISOString() }, 503);
  }
}
