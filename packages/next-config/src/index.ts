import type { NextConfig } from "next";
import createMDX from "@next/mdx";

export const SHARED_TRANSPILE_PACKAGES = [
  "@starter/content",
  "@starter/site-config",
  "@starter/supabase",
] as const;

export interface CreateNextConfigOptions {
  /** Additional workspace packages to transpile alongside the shared defaults. */
  extraTranspilePackages?: string[];
  /** Optional NextConfig overrides merged before wrapping with `@next/mdx`. */
  overrides?: Partial<NextConfig>;
}

/**
 * Shared Next.js configuration factory for static-exported Cloudflare Pages
 * sites in the monorepo.
 *
 * Usage in `sites/<id>/next.config.ts`:
 *
 *   import { createNextConfig } from "@starter/next-config";
 *   export default createNextConfig("alpha");
 *
 * Defaults applied to every site:
 * - `output: "export"` + `distDir: "dist"` to match `wrangler pages deploy ./dist`
 * - `images: { unoptimized: true }` (required by static export)
 * - `pageExtensions` supporting `.mdx` / `.md` alongside `.ts` / `.tsx`
 * - `transpilePackages` for raw TypeScript `@starter/*` workspace packages
 * - webpack `.js` -> `.ts`/`.tsx` extensionAlias so ESM-style relative imports
 *   inside workspace packages resolve cleanly in Next.js builds
 * - `@next/mdx` wrapper composed last
 */
export function createNextConfig(
  _siteId: string,
  options: CreateNextConfigOptions = {},
): NextConfig {
  const { extraTranspilePackages = [], overrides = {} } = options;
  const overrideWebpack = overrides.webpack;

  const transpilePackages = Array.from(
    new Set([
      ...SHARED_TRANSPILE_PACKAGES,
      ...extraTranspilePackages,
      ...(overrides.transpilePackages ?? []),
    ]),
  );

  const nextConfig: NextConfig = {
    output: "export",
    distDir: "dist",
    images: {
      unoptimized: true,
    },
    pageExtensions: ["ts", "tsx", "js", "jsx", "md", "mdx"],
    ...overrides,
    transpilePackages,
    webpack(config, ctx) {
      config.resolve = config.resolve ?? {};
      config.resolve.extensionAlias = {
        ...config.resolve.extensionAlias,
        ".js": [".ts", ".tsx", ".js", ".jsx"],
        ".mjs": [".mts", ".mjs"],
        ".cjs": [".cts", ".cjs"],
      };
      return overrideWebpack ? overrideWebpack(config, ctx) : config;
    },
  };

  const withMDX = createMDX({});
  return withMDX(nextConfig);
}

export default createNextConfig;
