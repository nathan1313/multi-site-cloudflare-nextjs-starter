import path from "node:path";
import {
  byDateDesc,
  findBySlug,
  listUniqueSlugs,
  readDirContent,
  readMtime,
  toSummary,
  type ContentEntry,
  type ContentSummary,
  type LoadOptions,
  type PostKind,
} from "./_load.js";

export type {
  ContentEntry as BlogPost,
  ContentSummary as BlogPostSummary,
  ContentEntry,
  ContentSummary,
  LoadOptions,
  PostKind,
};

function resolveBlogDir(opts?: LoadOptions): string {
  return opts?.contentDir ?? path.join(process.cwd(), "content", "blog");
}

/** Return all blog post summaries in `content/blog/`, sorted newest first. */
export async function getAllPosts(
  opts?: LoadOptions,
): Promise<ContentSummary[]> {
  const dir = resolveBlogDir(opts);
  const posts = await readDirContent(dir, "blog", "content/blog");
  return posts.map(toSummary).sort(byDateDesc);
}

/** Return a single blog post (including MDX body) by slug, or `null`. */
export async function getPostBySlug(
  slug: string,
  opts?: LoadOptions,
): Promise<ContentEntry | null> {
  return findBySlug(slug, resolveBlogDir(opts), "blog", "content/blog");
}

/** Enumerate every unique blog slug for `generateStaticParams`. */
export async function listAllSlugs(opts?: LoadOptions): Promise<string[]> {
  return listUniqueSlugs(resolveBlogDir(opts), "blog", "content/blog");
}

/** Return the filesystem mtime for a blog slug, or `null` if absent. */
export async function mtimeOf(
  slug: string,
  opts?: LoadOptions,
): Promise<Date | null> {
  return readMtime(slug, resolveBlogDir(opts));
}
