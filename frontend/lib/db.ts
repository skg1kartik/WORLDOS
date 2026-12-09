import { neon } from "@neondatabase/serverless";

export function databaseConfigured() {
  return Boolean(process.env.DATABASE_URL);
}

/** Returns a human-readable problem with DATABASE_URL, or null if it looks usable. */
export function databaseUrlProblem(): string | null {
  const raw = process.env.DATABASE_URL;
  if (!raw) return "DATABASE_URL is not set.";
  let u: URL;
  try { u = new URL(raw); } catch { return "DATABASE_URL is not a valid URL."; }
  if (!/^postgres(ql)?:$/.test(u.protocol)) return "DATABASE_URL must start with postgresql://";
  if (/^(HOST|USER)$/i.test(u.hostname) || u.hostname.includes("example")) return "DATABASE_URL still contains the placeholder from .env.example.";
  // @neondatabase/serverless talks to Neon over HTTPS; it cannot reach a plain local Postgres.
  if (["localhost", "127.0.0.1", "::1"].includes(u.hostname)) return "DATABASE_URL points at local Postgres, but this driver only works with a Neon database.";
  return null;
}

export function db() {
  const problem = databaseUrlProblem();
  if (problem) throw new Error(problem);
  return neon(process.env.DATABASE_URL!);
}
