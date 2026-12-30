import fs from "node:fs/promises";
import path from "node:path";
import { parseMdx, type Frontmatter } from "./mdx.js";

export type PostKind = "blog" | "guide";
export type Tags = string[];

/** Caller-overridable options. `contentDir` lets a site point at any directory. */
export interface LoadOptions {
  contentDir?: string;
}

export interface ContentEntry {
  slug: string;
  kind: PostKind;
  title: string;
  date: string;
  author: string;
  excerpt: string;
  coverImage?: string;
  tags: Tags;
  content: string;
  /** Raw frontmatter with snake_case keys preserved. */
  frontmatter: Frontmatter;
  filePath: string;
}

export interface ContentSummary {
  slug: string;
  kind: PostKind;
  title: string;
  date: string;
  author: string;
  excerpt: string;
  coverImage?: string;
  tags: Tags;
}

export function toSummary(entry: ContentEntry): ContentSummary {
  return {
    slug: entry.slug,
    kind: entry.kind,
    title: entry.title,
    date: entry.date,
    author: entry.author,
    excerpt: entry.excerpt,
    coverImage: entry.coverImage,
    tags: entry.tags,
  };
}

/**
 * Validate gray-matter `data` against the required content frontmatter fields.
 * Returns `null` (with a console warning) on malformed files so a draft
 * document never breaks a production static build.
 */
export function validateFrontmatter(
  data: Frontmatter,
  fileSlug: string,
  kind: PostKind,
  warnPrefix: string,
): Omit<ContentEntry, "content" | "filePath"> | null {
  for (const field of ["title", "date", "author"]) {
    const value = data[field];
    if (typeof value !== "string" || value.trim() === "") {
      console.warn(
        `[${warnPrefix}] skipping "${fileSlug}": missing required field "${field}"`,
      );
      return null;
    }
  }

  const rawTags = data.tags;
  const tags: Tags = Array.isArray(rawTags)
    ? rawTags.filter((t): t is string => typeof t === "string")
    : [];

  const excerpt =
    typeof data.excerpt === "string"
      ? data.excerpt
      : typeof data.description === "string"
        ? data.description
        : "";
  if (!excerpt) {
    console.warn(
      `[${warnPrefix}] skipping "${fileSlug}": missing required field "excerpt" (and no "description")`,
    );
    return null;
  }

  return {
    slug: typeof data.slug === "string" ? data.slug : fileSlug,
    kind,
    title: data.title as string,
    date: data.date as string,
    author: data.author as string,
    excerpt,
    coverImage:
      typeof data.cover_image === "string" ? data.cover_image : undefined,
    tags,
    frontmatter: data,
  };
}

export async function readEntryFile(
  file: string,
  contentDir: string,
  kind: PostKind,
  warnPrefix: string,
): Promise<ContentEntry | null> {
  const fileSlug = file.replace(/\.mdx?$/, "");
  const filePath = path.join(contentDir, file);
  const raw = await fs.readFile(filePath, "utf8");
  const { frontmatter, content } = parseMdx(raw);
  const validated = validateFrontmatter(frontmatter, fileSlug, kind, warnPrefix);
  if (!validated) return null;
  return { ...validated, content, filePath };
}

/** True for `.md`/`.mdx` files that are content (excludes README files). */
export function isContentFile(name: string): boolean {
  return /\.mdx?$/.test(name) && !/^readme\./i.test(name);
}

/** Read and validate all content files in a directory. Returns `[]` on ENOENT. */
export async function readDirContent(
  contentDir: string,
  kind: PostKind,
  warnPrefix: string,
): Promise<ContentEntry[]> {
  let files: string[];
  try {
    files = await fs.readdir(contentDir);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw e;
  }
  const mdxFiles = files.filter(isContentFile);
  const entries = await Promise.all(
    mdxFiles.map((f) => readEntryFile(f, contentDir, kind, warnPrefix)),
  );
  return entries.filter((p): p is ContentEntry => p !== null);
}

export function byDateDesc(a: ContentSummary, b: ContentSummary): number {
  return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
}

export async function findBySlug(
  slug: string,
  contentDir: string,
  kind: PostKind,
  warnPrefix: string,
): Promise<ContentEntry | null> {
  let files: string[];
  try {
    files = await fs.readdir(contentDir);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
  for (const file of files) {
    if (!isContentFile(file)) continue;
    const entry = await readEntryFile(file, contentDir, kind, warnPrefix);
    if (entry && entry.slug === slug) return entry;
  }
  return null;
}

export async function listUniqueSlugs(
  contentDir: string,
  kind: PostKind,
  warnPrefix: string,
): Promise<string[]> {
  const entries = await readDirContent(contentDir, kind, warnPrefix);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of entries) {
    if (entry.slug && !seen.has(entry.slug)) {
      seen.add(entry.slug);
      out.push(entry.slug);
    }
  }
  return out;
}

export async function readMtime(
  slug: string,
  contentDir: string,
): Promise<Date | null> {
  let files: string[];
  try {
    files = await fs.readdir(contentDir);
  } catch {
    return null;
  }
  for (const file of files) {
    if (file.replace(/\.mdx?$/, "") !== slug) continue;
    try {
      const stat = await fs.stat(path.join(contentDir, file));
      return stat.mtime;
    } catch {
      return null;
    }
  }
  return null;
}
