import type { Metadata } from "next";
import Link from "next/link";
import { skinToCss } from "@starter/site-config";
import { betaSkin, siteConfig } from "@/site.config";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: siteConfig.seo.defaultTitle ?? siteConfig.brand.name,
    template: siteConfig.seo.titleTemplate,
  },
  description: siteConfig.seo.defaultDescription,
  keywords: siteConfig.seo.keywords,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <style
          id="starter-brand-skin"
          dangerouslySetInnerHTML={{ __html: skinToCss(betaSkin) }}
        />
      </head>
      <body>
        <header className="shell" style={{ paddingBottom: 0 }}>
          <nav
            aria-label="Primary"
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderBottom: "1px solid var(--border)",
              paddingBottom: "1rem",
            }}
          >
            <Link
              href="/"
              style={{
                fontWeight: 700,
                fontSize: "1.1rem",
                fontFamily: "var(--font-display)",
              }}
            >
              {siteConfig.brand.name}
            </Link>
            <span className="muted">
              Cloudflare Pages: <code>{siteConfig.cloudflare.projectName}</code>
            </span>
          </nav>
        </header>
        <main className="shell">{children}</main>
      </body>
    </html>
  );
}
