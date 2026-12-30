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
} from "./_load.js";

function resolveGuidesDir(opts?: LoadOptions): string {
  return opts?.contentDir ?? path.join(process.cwd(), "content", "guides");
}

/** Return all guide summaries in `content/guides/`, sorted newest first. */
export async function getAllGuides(
  opts?: LoadOptions,
): Promise<ContentSummary[]> {
  const dir = resolveGuidesDir(opts);
  const guides = await readDirContent(dir, "guide", "content/guides");
  return guides.map(toSummary).sort(byDateDesc);
}

/** Return a single guide (including MDX body) by slug, or `null`. */
export async function getGuideBySlug(
  slug: string,
  opts?: LoadOptions,
): Promise<ContentEntry | null> {
  return findBySlug(slug, resolveGuidesDir(opts), "guide", "content/guides");
}

/** Enumerate every unique guide slug for `generateStaticParams`. */
export async function listAllGuideSlugs(opts?: LoadOptions): Promise<string[]> {
  return listUniqueSlugs(resolveGuidesDir(opts), "guide", "content/guides");
}

/** Return the filesystem mtime for a guide slug, or `null` if absent. */
export async function mtimeOfGuide(
  slug: string,
  opts?: LoadOptions,
): Promise<Date | null> {
  return readMtime(slug, resolveGuidesDir(opts));
}
