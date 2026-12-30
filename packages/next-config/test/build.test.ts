import { describe, expect, it } from "vitest";
import createNextConfigDefault, {
  createNextConfig,
  SHARED_TRANSPILE_PACKAGES,
} from "../src/index.js";

describe("createNextConfig", () => {
  it("produces Cloudflare Pages static-export defaults", () => {
    const config = createNextConfig("alpha");
    expect(config.output).toBe("export");
    expect(config.distDir).toBe("dist");
    expect(config.images?.unoptimized).toBe(true);
    expect(config.pageExtensions).toContain("mdx");
  });

  it("registers shared workspace packages in transpilePackages", () => {
    const config = createNextConfig("alpha");
    for (const pkg of SHARED_TRANSPILE_PACKAGES) {
      expect(config.transpilePackages).toContain(pkg);
    }
  });

  it("merges extraTranspilePackages and overrides without mutating defaults", () => {
    const config = createNextConfig("beta", {
      extraTranspilePackages: ["@starter/custom-ui"],
      overrides: { trailingSlash: true },
    });
    expect(config.trailingSlash).toBe(true);
    expect(config.transpilePackages).toContain("@starter/custom-ui");
    expect(config.transpilePackages).toContain("@starter/site-config");
  });

  it("composes @next/mdx and returns distinct objects per call", () => {
    const a = createNextConfig("alpha");
    const b = createNextConfig("beta");
    expect(typeof a.webpack).toBe("function");
    expect(typeof b.webpack).toBe("function");
    expect(a.webpack).not.toBe(b.webpack);
  });

  it("exports the same factory as default and named export", () => {
    expect(createNextConfigDefault).toBe(createNextConfig);
  });
});
