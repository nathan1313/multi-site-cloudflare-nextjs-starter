import { describe, expect, it } from "vitest";
import { defineSiteConfig, SiteConfigSchema } from "../src/index.js";

const sampleConfig = {
  id: "atlas-guides",
  brand: {
    name: "Atlas Guides",
    tagline: "Field-tested architecture guides for modern web teams",
    author: "Atlas Editorial",
    colors: {
      primary: "#3730a3",
      primaryDark: "#312e81",
      primaryLight: "#4f46e5",
      primaryText: "#312e81",
    },
    primaryColor: "#3730a3",
    logoPath: "/logo.svg",
    faviconPath: "/favicon.ico",
  },
  domain: {
    apex: "atlas-guides.example.com",
    wwwSubdomain: true,
    cloudflareCustomDomains: ["https://atlas-guides.example.com"],
  },
  cloudflare: {
    projectName: "atlas-guides",
    environments: {
      production: "main",
      preview: "*",
    },
  },
  supabase: {
    urlEnvVar: "NEXT_PUBLIC_SUPABASE_URL",
    anonKeyEnvVar: "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    schema: "public" as const,
  },
  stripe: {
    publishableKeyEnvVar: "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY",
    webhookSecretEnvVar: "STRIPE_WEBHOOK_SECRET",
    successUrlPath: "/billing/success",
    cancelUrlPath: "/billing",
  },
  seo: {
    titleTemplate: "%s | Atlas Guides",
    defaultTitle: "Atlas Guides — Architecture Playbooks",
    defaultDescription:
      "Concise engineering playbooks and multi-site web architecture guides.",
    defaultOgImagePath: "/og.png",
    keywords: ["nextjs", "cloudflare-pages", "supabase", "turborepo"],
    rssTitle: "Atlas Guides Feed",
    twitterHandle: "@atlasguides",
    robots: "index,follow" as const,
  },
  routes: {
    home: "/",
    guides: "/guides",
    guideDetail: "/guides/[slug]",
    blog: "/blog",
    blogPost: "/blog/[slug]",
  },
};

describe("defineSiteConfig", () => {
  it("accepts a valid site config and returns the typed object", () => {
    const cfg = defineSiteConfig(sampleConfig);
    expect(cfg.id).toBe("atlas-guides");
    expect(cfg.brand.name).toBe("Atlas Guides");
    expect(cfg.domain.apex).toBe("atlas-guides.example.com");
    expect(cfg.supabase.schema).toBe("public");
  });

  it("allows omitting optional stripe configuration", () => {
    const { stripe: _stripe, ...withoutStripe } = sampleConfig;
    const cfg = defineSiteConfig(withoutStripe);
    expect(cfg.stripe).toBeUndefined();
  });

  it("fails with a clear path when a required top-level field is missing", () => {
    const { brand: _brand, ...incomplete } = sampleConfig;
    expect(() => defineSiteConfig(incomplete)).toThrow();

    const parsed = SiteConfigSchema.safeParse(incomplete);
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const paths = parsed.error.issues.map((i) => i.path.join("."));
      expect(paths).toContain("brand");
    }
  });

  it("rejects non-HTTPS custom domains", () => {
    const bad = {
      ...sampleConfig,
      domain: {
        ...sampleConfig.domain,
        cloudflareCustomDomains: ["http://atlas-guides.example.com"],
      },
    };
    expect(() => defineSiteConfig(bad)).toThrow(/https/i);
  });

  it("rejects non-kebab-case site ids and cloudflare project names", () => {
    expect(() =>
      defineSiteConfig({ ...sampleConfig, id: "Atlas_Guides" }),
    ).toThrow();
    expect(() =>
      defineSiteConfig({
        ...sampleConfig,
        cloudflare: {
          ...sampleConfig.cloudflare,
          projectName: "Atlas_Guides",
        },
      }),
    ).toThrow();
  });

  it("rejects mismatched brand.primaryColor and brand.colors.primary", () => {
    const bad = {
      ...sampleConfig,
      brand: {
        ...sampleConfig.brand,
        primaryColor: "#000000",
      },
    };
    expect(() => defineSiteConfig(bad)).toThrow(/primaryColor/);
  });

  it("rejects non-hex brand colors", () => {
    const bad = {
      ...sampleConfig,
      brand: {
        ...sampleConfig.brand,
        colors: { ...sampleConfig.brand.colors, primary: "indigo" },
      },
    };
    expect(() => defineSiteConfig(bad)).toThrow(/6-digit hex/);
  });

  it("rejects missing production branch in cloudflare.environments", () => {
    const bad = {
      ...sampleConfig,
      cloudflare: {
        ...sampleConfig.cloudflare,
        environments: { preview: "*" },
      },
    };
    expect(() => defineSiteConfig(bad)).toThrow();
  });

  it("rejects invalid env var naming in supabase and stripe", () => {
    const badSupabase = {
      ...sampleConfig,
      supabase: {
        ...sampleConfig.supabase,
        urlEnvVar: "SUPABASE_URL",
      },
    };
    expect(() => defineSiteConfig(badSupabase)).toThrow(/NEXT_PUBLIC_/);

    const badStripe = {
      ...sampleConfig,
      stripe: {
        ...sampleConfig.stripe,
        webhookSecretEnvVar: "stripe-webhook",
      },
    };
    expect(() => defineSiteConfig(badStripe)).toThrow(/UPPER_SNAKE_CASE/);
  });
});
