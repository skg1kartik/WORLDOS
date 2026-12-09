import { db, databaseConfigured } from "@/lib/db";
import { json } from "@/lib/http";
export const runtime = "nodejs";
export async function GET(request: Request) {
  if (!databaseConfigured()) return json({ stories: [], mode: "unconfigured" });
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const q = (searchParams.get("q") || "").trim().slice(0, 120);
  const limit = Math.min(Math.max(Number(searchParams.get("limit") || 40), 1), 100);
  const sql = db();
  const rows = await sql`
    SELECT id, title, summary, category, source, source_url, published_at, importance, is_demo, tags
    FROM stories
    WHERE (${category === null || category === "All"} OR category = ${category})
      AND (${q === ""} OR title ILIKE ${`%${q}%`} OR summary ILIKE ${`%${q}%`} OR tags ILIKE ${`%${q}%`})
    ORDER BY published_at DESC
    LIMIT ${limit}
  `;
  return json({ stories: rows, mode: "database" });
}
