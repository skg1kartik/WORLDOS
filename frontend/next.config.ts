import type { NextConfig } from "next";
import path from "node:path";

// frontend/ is the canonical application root. Pinning it stops Next from
// guessing the workspace root when another lockfile exists higher in the tree.
const root = path.resolve(__dirname);

const nextConfig: NextConfig = {
  poweredByHeader: false,
  compress: true,
  turbopack: { root },
  outputFileTracingRoot: root,
  async headers() {
    return [{
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
      ],
    }];
  },
};
export default nextConfig;
