import { json } from "@/lib/http";
import { getMarkets } from "@/lib/markets";
export const runtime = "nodejs";
export async function GET() {
  const r = await getMarkets();
  return json(r, r.state === "error" ? 502 : 200);
}
