import type { Metadata, Viewport } from "next";
import "./globals.css";

const site = process.env.NEXT_PUBLIC_SITE_URL || "https://worldos.example";
export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "WORLDOS — The world, in progress", template: "%s · WORLDOS" },
  description: "Source-linked developments in AI, semiconductors, science, space and energy, with transparent data provenance.",
  alternates: { canonical: "/" },
  openGraph: { title: "WORLDOS — The world, in progress", description: "Source-linked developments across technology and science.", type: "website", url: site },
  twitter: { card: "summary", title: "WORLDOS — The world, in progress" },
};
export const viewport: Viewport = { themeColor: "#0c0e11", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
