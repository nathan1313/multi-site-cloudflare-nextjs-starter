import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";

import {
  getAllGuides,
  getAllPosts,
  getGuideBySlug,
  getPostBySlug,
  listAllGuideSlugs,
  listAllSlugs,
  mtimeOf,
  mtimeOfGuide,
  parseMdx,
} from "../src/index.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE_BLOG = path.join(HERE, "..", "fixtures", "blog");
const FIXTURE_GUIDES = path.join(HERE, "..", "fixtures", "guides");

const SAMPLE_MDX = `---
title: "Edge Caching Essentials"
slug: "edge-caching-essentials"
date: "2026-08-12"
author: "Platform Team"
excerpt: "Practical HTTP cache headers for static sites."
tags: ["edge", "caching"]
cover_image: "/blog/edge-caching.webp"
---

A short markdown body.
`;

describe("blog loader", () => {
  it("returns posts sorted newest first without bodies", async () => {
    const posts = await getAllPosts({ contentDir: FIXTURE_BLOG });
    expect(posts).toHaveLength(2);
    expect(posts.every((p) => p.kind === "blog")).toBe(true);
    expect(posts[0]?.slug).toBe("static-exports-cloudflare");
    expect(posts[1]?.slug).toBe("config-driven-multi-site");
    expect(posts[0]).not.toHaveProperty("content");
  });

  it("loads a full post by slug with stripped body and snake_case frontmatter", async () => {
    const post = await getPostBySlug("config-driven-multi-site", {
      contentDir: FIXTURE_BLOG,
    });
    expect(post).not.toBeNull();
    expect(post?.title).toBe("Designing Config-Driven Multi-Site Architectures");
    expect(post?.content).toContain("## Why share packages");
    expect(post?.content).not.toContain("title:");
    expect(post?.frontmatter.cover_image).toBe(
      "/blog/config-driven-multi-site.png",
    );
    expect(post?.frontmatter.coverImage).toBeUndefined();
    expect(post?.coverImage).toBe("/blog/config-driven-multi-site.png");
  });

  it("falls back to description when excerpt is omitted", async () => {
    const post = await getPostBySlug("static-exports-cloudflare", {
      contentDir: FIXTURE_BLOG,
    });
    expect(post?.excerpt).toContain("Cloudflare Pages");
  });

  it("returns null for unknown slugs and [] for missing directories", async () => {
    expect(
      await getPostBySlug("missing-slug", { contentDir: FIXTURE_BLOG }),
    ).toBeNull();
    expect(await getAllPosts({ contentDir: "/no/such/directory" })).toEqual([]);
  });

  it("enumerates unique slugs and reads filesystem mtime", async () => {
    const slugs = await listAllSlugs({ contentDir: FIXTURE_BLOG });
    expect(slugs.sort()).toEqual([
      "config-driven-multi-site",
      "static-exports-cloudflare",
    ]);
    expect(
      await mtimeOf("config-driven-multi-site", { contentDir: FIXTURE_BLOG }),
    ).toBeInstanceOf(Date);
    expect(
      await mtimeOf("missing-slug", { contentDir: FIXTURE_BLOG }),
    ).toBeNull();
  });
});

describe("guides loader", () => {
  it("loads guides sorted newest first and resolves frontmatter slug overrides", async () => {
    const guides = await getAllGuides({ contentDir: FIXTURE_GUIDES });
    expect(guides).toHaveLength(2);
    expect(guides.every((g) => g.kind === "guide")).toBe(true);
    expect(guides[0]?.slug).toBe("launch-checklist");
    expect(guides[1]?.slug).toBe("getting-started");

    // File is named production-checklist.mdx, frontmatter overrides slug to launch-checklist.
    const guide = await getGuideBySlug("launch-checklist", {
      contentDir: FIXTURE_GUIDES,
    });
    expect(guide?.title).toBe("Production Launch Checklist");

    const slugs = await listAllGuideSlugs({ contentDir: FIXTURE_GUIDES });
    expect(slugs.sort()).toEqual(["getting-started", "launch-checklist"]);
    expect(
      await mtimeOfGuide("getting-started", { contentDir: FIXTURE_GUIDES }),
    ).toBeInstanceOf(Date);
  });
});

describe("parseMdx and frontmatter validation", () => {
  it("preserves snake_case frontmatter keys and strips the header block", () => {
    const { frontmatter, content } = parseMdx(SAMPLE_MDX);
    expect(frontmatter.cover_image).toBe("/blog/edge-caching.webp");
    expect(frontmatter.coverImage).toBeUndefined();
    expect(content.trim()).toBe("A short markdown body.");
  });

  it("skips malformed draft files with a warning instead of throwing", async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "starter-content-"));
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      await fs.writeFile(
        path.join(tmpDir, "README.md"),
        "# Ignored directory README\n",
      );
      await fs.writeFile(
        path.join(tmpDir, "incomplete-draft.mdx"),
        "---\ntitle: Draft Only\n---\nMissing date/author/excerpt.",
      );
      await fs.writeFile(path.join(tmpDir, "valid.mdx"), SAMPLE_MDX);

      const posts = await getAllPosts({ contentDir: tmpDir });
      expect(posts).toHaveLength(1);
      expect(posts[0]?.slug).toBe("edge-caching-essentials");
      expect(warnSpy).toHaveBeenCalledOnce();
    } finally {
      warnSpy.mockRestore();
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});
