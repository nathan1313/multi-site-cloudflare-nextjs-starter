import { z } from "zod";

/**
 * Shared site configuration schema for the multi-site monorepo.
 *
 * Every per-site `sites/<id>/src/site.config.ts` validates its metadata
 * against this schema via `defineSiteConfig()`. Adding a required field
 * here forces every site to stay in sync rather than shipping partial config.
 */

// ─── Primitive helpers ──────────────────────────────────────────────────

const httpsUrl = z
  .string()
  .url()
  .refine((u) => u.startsWith("https://"), {
    message: "URL must use https://",
  });

const slug = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message:
      "must be lowercase kebab-case (letters, digits, single hyphens)",
  });

const hexColor = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, { message: "must be a 6-digit hex color" });

// ─── Brand ──────────────────────────────────────────────────────────────

export const BrandSchema = z
  .object({
    name: z.string().min(1),
    tagline: z.string().min(1),
    author: z.string().min(1),
    colors: z.object({
      primary: hexColor,
      primaryDark: hexColor,
      primaryLight: hexColor,
      primaryDarkest: hexColor.optional(),
      /** Darker variant of the brand color for WCAG AA foreground text on light backgrounds. */
      primaryText: hexColor.optional(),
    }),
    /** Flat alias for `colors.primary` (must match if supplied). */
    primaryColor: hexColor.optional(),
    logoPath: z.string().min(1),
    faviconPath: z.string().min(1),
  })
  .refine(
    (b) => b.primaryColor === undefined || b.primaryColor === b.colors.primary,
    {
      path: ["primaryColor"],
      message: "brand.primaryColor must equal brand.colors.primary",
    },
  );

// ─── Domain ─────────────────────────────────────────────────────────────

export const DomainSchema = z.object({
  apex: z.string().min(1),
  wwwSubdomain: z.boolean().default(true),
  cloudflareCustomDomains: z.array(httpsUrl).min(1),
});

// ─── Cloudflare ─────────────────────────────────────────────────────────

export const CloudflareSchema = z.object({
  /** Cloudflare Pages project slug (lowercase kebab-case). */
  projectName: slug,
  /** Optional Cloudflare Web Analytics beacon token (public by design). */
  beaconToken: z
    .string()
    .regex(/^[0-9a-f]{32}$/, {
      message: "must be a 32-character lowercase hex beacon token",
    })
    .optional(),
  /** Pages environment -> branch mapping, e.g. { production: "main", preview: "*" }. */
  environments: z
    .record(z.enum(["production", "preview"]), z.string().min(1))
    .refine((m) => "production" in m, {
      message: "cloudflare.environments.production is required",
    }),
});

// ─── Supabase ───────────────────────────────────────────────────────────

export const SupabaseSchema = z.object({
  /**
   * Name of the public env var holding this site's Supabase URL.
   * Defaults to `NEXT_PUBLIC_SUPABASE_URL`. Secrets and real URLs live in
   * per-site `.env.local` or Cloudflare Pages environment variables.
   */
  urlEnvVar: z
    .string()
    .regex(/^NEXT_PUBLIC_[A-Z0-9_]+$/, {
      message: "must be a NEXT_PUBLIC_UPPER_SNAKE_CASE env var name",
    })
    .default("NEXT_PUBLIC_SUPABASE_URL"),
  anonKeyEnvVar: z
    .string()
    .regex(/^NEXT_PUBLIC_[A-Z0-9_]+$/, {
      message: "must be a NEXT_PUBLIC_UPPER_SNAKE_CASE env var name",
    })
    .default("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
  schema: z.literal("public").default("public"),
});

// ─── Stripe (optional per site) ─────────────────────────────────────────

export const StripeSchema = z.object({
  publishableKeyEnvVar: z
    .string()
    .regex(/^NEXT_PUBLIC_[A-Z0-9_]+$/, {
      message: "must be a NEXT_PUBLIC_UPPER_SNAKE_CASE env var name",
    })
    .default("NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY"),
  /** Server-only webhook signing secret env var name (read in Cloudflare Pages Functions). */
  webhookSecretEnvVar: z
    .string()
    .regex(/^[A-Z][A-Z0-9_]*$/, {
      message: "must be an UPPER_SNAKE_CASE env var name",
    }),
  successUrlPath: z.string().startsWith("/"),
  cancelUrlPath: z.string().startsWith("/"),
});

// ─── SEO ────────────────────────────────────────────────────────────────

export const SeoSchema = z.object({
  titleTemplate: z.string().min(1),
  defaultTitle: z.string().min(1).optional(),
  defaultDescription: z.string().min(1).max(320),
  defaultOgImagePath: z.string().startsWith("/"),
  keywords: z.array(z.string().min(1)).min(1).optional(),
  rssTitle: z.string().min(1),
  twitterHandle: z
    .string()
    .regex(/^@[A-Za-z0-9_]{1,15}$/)
    .optional(),
  robots: z.enum(["index,follow", "noindex,follow", "noindex,nofollow"]),
});

// ─── Routes ─────────────────────────────────────────────────────────────

export const RoutesSchema = z.object({
  home: z.string().startsWith("/"),
  guides: z.string().startsWith("/"),
  guideDetail: z.string().startsWith("/").includes("[slug]"),
  blog: z.string().startsWith("/"),
  blogPost: z.string().startsWith("/").includes("[slug]"),
});

// ─── Top-level site config ──────────────────────────────────────────────

export const SiteConfigSchema = z.object({
  id: slug,
  brand: BrandSchema,
  domain: DomainSchema,
  cloudflare: CloudflareSchema,
  supabase: SupabaseSchema,
  stripe: StripeSchema.optional(),
  seo: SeoSchema,
  routes: RoutesSchema,
});

// ─── Inferred types ─────────────────────────────────────────────────────

export type Brand = z.infer<typeof BrandSchema>;
export type Domain = z.infer<typeof DomainSchema>;
export type Cloudflare = z.infer<typeof CloudflareSchema>;
export type SupabaseConfig = z.infer<typeof SupabaseSchema>;
export type StripeConfig = z.infer<typeof StripeSchema>;
export type Seo = z.infer<typeof SeoSchema>;
export type Routes = z.infer<typeof RoutesSchema>;
export type SiteConfig = z.infer<typeof SiteConfigSchema>;

/**
 * Validate a raw config object against `SiteConfigSchema` and return the
 * fully-typed `SiteConfig`. Throws a `ZodError` with field paths on invalid
 * input so misconfigurations fail loudly at build or test time.
 */
export function defineSiteConfig(input: unknown): SiteConfig {
  return SiteConfigSchema.parse(input);
}
