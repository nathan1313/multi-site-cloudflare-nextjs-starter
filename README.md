# Multi-Site Cloudflare Pages + Next.js + Supabase Starter

A config-driven **Turborepo + pnpm** monorepo starter for running multiple independent web properties from shared TypeScript packages — deploying each site as a static-exported Next.js App Router bundle to its own **Cloudflare Pages** project, backed by its own isolated **Supabase** project and optional **Stripe** account.

## Architecture

```text
                    +---------------------------------------------------+
                    |              Shared @starter/* Packages           |
                    |                                                   |
                    |  @starter/site-config   Zod config + WCAG skins   |
                    |  @starter/next-config   Static export + MDX       |
                    |  @starter/content       MDX blog & guides loader  |
                    |  @starter/supabase      Isolated client/auth SDK  |
                    +-------------------------+-------------------------+
                                              |
                     +------------------------+------------------------+
                     |                                                 |
                     v                                                 v
      +-----------------------------+                   +-----------------------------+
      |   sites/alpha               |                   |   sites/beta                |
      |   "Atlas Guides"            |                   |   "Beacon Docs"             |
      |   Light + Dark theme        |                   |   Dark-only theme           |
      |   content/{blog,guides}/    |                   |   content/{blog,guides}/    |
      +--------------+--------------+                   +--------------+--------------+
                     |                                                 |
                     v                                                 v
      +-----------------------------+                   +-----------------------------+
      | Cloudflare Pages: alpha     |                   | Cloudflare Pages: beta      |
      | Supabase Project: alpha-db  |                   | Supabase Project: beta-db   |
      | Stripe Account:   alpha     |                   | Stripe Account:   beta      |
      +-----------------------------+                   +-----------------------------+
```

### Why Thin Site Shells + Isolated Tenants?

1. **Zero copy-paste infrastructure.** Next.js config, MDX parsing, Zod config validation, WCAG 2.2 AA contrast verification, and Supabase client/auth helpers live once in `packages/*`.
2. **Hard tenant isolation by construction.** Each site points `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` at its own Supabase project. The connection URL and JWT issuer *are* the boundary — there is no shared-table `site_id` discriminator to forget in an RLS policy.
3. **Fail-fast config & accessibility guarantees.** Every `site.config.ts` is validated with Zod (`defineSiteConfig()`), and every brand skin is verified against WCAG 2.2 AA contrast thresholds (`4.5:1` for text, `3:1` for UI graphics) in unit tests before a site can ship.
4. **Static-export first for Cloudflare Pages.** `createNextConfig(siteId)` emits `output: "export"`, `distDir: "dist"`, `images: { unoptimized: true }`, workspace package transpilation, and `@next/mdx` support so every site deploys cleanly via `wrangler pages deploy ./dist`.

## Directory Layout

```text
.
├── packages/
│   ├── site-config/        # @starter/site-config — Zod site schema + BrandSkin CSS & WCAG AA contrast checks
│   ├── next-config/        # @starter/next-config — Shared createNextConfig(siteId) static-export + MDX factory
│   ├── content/            # @starter/content     — Site-agnostic MDX blog & guides loader + <MdxBody />
│   └── supabase/           # @starter/supabase    — Isolated browser/server Supabase clients + session helpers
├── sites/
│   ├── alpha/              # @starter/site-alpha  — "Atlas Guides" demo site (light + dark skin, guides + blog)
│   └── beta/               # @starter/site-beta   — "Beacon Docs" demo site (dark-only skin, guides + blog)
├── pnpm-workspace.yaml
├── turbo.json
└── package.json
```

## Environment Isolation Pattern

Each site maintains its own `.env.local` (for local development) and its own Cloudflare Pages project environment variables (for preview and production builds). **Never share a root `.env` across sites.**

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public (inlined at build) | Canonical site origin (`https://alpha.example.com`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Public (inlined at build) | This site's dedicated Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public (inlined at build) | This site's dedicated Supabase publishable/anon key |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Public (inlined at build) | Optional per-site Stripe publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only (CF Pages Functions) | Privileged DB access for Cloudflare Pages Functions — never prefixed with `NEXT_PUBLIC_` |
| `STRIPE_WEBHOOK_SECRET` | Server-only (CF Pages Functions) | Verifies webhook signatures inside per-site Pages Functions |

See [sites/alpha/.env.example](./sites/alpha/.env.example) and [sites/beta/.env.example](./sites/beta/.env.example) for ready-to-copy templates.

## Quickstart

### Prerequisites

- Node.js `>= 20`
- pnpm `>= 9`

### Install, Test, Typecheck, and Build

```bash
pnpm install
pnpm test
pnpm typecheck
pnpm build
```

Every `sites/*/dist` directory now contains a self-contained static export ready for Cloudflare Pages (`npx wrangler pages deploy ./dist`).

### Run a Demo Site Locally

```bash
# Atlas Guides (light + dark theme)
pnpm dev:alpha

# Beacon Docs (dark-only theme)
pnpm dev:beta
```

### Adding a New Site

1. Copy `sites/alpha/` to `sites/gamma/`.
2. Update `sites/gamma/package.json` (`name: "@starter/site-gamma"`), `wrangler.toml`, and `next.config.ts` (`createNextConfig("gamma")`).
3. Edit `sites/gamma/src/site.config.ts` with the new brand, domain, Cloudflare project name, and `BrandSkin` palette.
4. Add site-specific MDX files under `sites/gamma/content/guides/` and `sites/gamma/content/blog/`.
5. Provision a dedicated Cloudflare Pages project and Supabase project, populate `sites/gamma/.env.local` from `.env.example`, and run `pnpm verify`.

## License

MIT — see [LICENSE](./LICENSE).
