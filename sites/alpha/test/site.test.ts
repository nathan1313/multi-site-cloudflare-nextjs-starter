import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { getAllGuides, getAllPosts } from "@starter/content";
import { contrastRatio, skinContrastPairs } from "@starter/site-config";
import { alphaSkin, siteConfig } from "../src/site.config.js";

const SITE_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

describe("sites/alpha (Atlas Guides)", () => {
  it("validates siteConfig identity and routes", () => {
    expect(siteConfig.id).toBe("alpha");
    expect(siteConfig.brand.name).toBe("Atlas Guides");
    expect(siteConfig.cloudflare.projectName).toBe("atlas-guides");
  });

  it("passes WCAG 2.2 AA contrast for every light and dark palette pair", () => {
    for (const [mode, palette] of [
      ["light", alphaSkin.light],
      ["dark", alphaSkin.dark],
    ] as const) {
      if (!palette) continue;
      for (const pair of skinContrastPairs(palette)) {
        const ratio = contrastRatio(pair.fg, pair.bg);
        expect(
          ratio,
          `alpha ${mode} ${pair.name}: ${pair.fg} on ${pair.bg} (${ratio.toFixed(2)}:1)`,
        ).toBeGreaterThanOrEqual(pair.min);
      }
    }
  });

  it("loads local MDX guides and blog posts", async () => {
    const guides = await getAllGuides({
      contentDir: path.join(SITE_ROOT, "content", "guides"),
    });
    const posts = await getAllPosts({
      contentDir: path.join(SITE_ROOT, "content", "blog"),
    });
    expect(guides.length).toBeGreaterThanOrEqual(2);
    expect(posts.length).toBeGreaterThanOrEqual(1);
  });
});
