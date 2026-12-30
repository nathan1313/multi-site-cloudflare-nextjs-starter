import matter from "gray-matter";
import { compileMDX as nextCompileMDX } from "next-mdx-remote/rsc";
import type { ComponentType, ReactElement } from "react";

/** Raw YAML frontmatter with original snake_case keys preserved verbatim. */
export type Frontmatter = Record<string, unknown>;

export interface CompileMDXResult {
  frontmatter: Frontmatter;
  content: string;
  compiled: ReactElement;
}

export interface CompileMDXOptions {
  components?: Record<string, ComponentType<unknown>>;
}

/**
 * Split a raw MDX string into its frontmatter object and markdown body.
 * Synchronous and React-free so index pages and `generateStaticParams`
 * avoid paying the MDX compilation cost.
 */
export function parseMdx(source: string): {
  frontmatter: Frontmatter;
  content: string;
} {
  const { data, content } = matter(source);
  const frontmatter: Frontmatter = {};
  for (const [key, value] of Object.entries(data)) {
    frontmatter[key] = value;
  }
  return { frontmatter, content };
}

/**
 * Compile a raw MDX string into a renderable React Server Component element
 * while preserving original snake_case frontmatter keys.
 */
export async function compileMDX(
  source: string,
  options: CompileMDXOptions = {},
): Promise<CompileMDXResult> {
  const { frontmatter, content } = parseMdx(source);
  const { content: compiled } = await nextCompileMDX({
    source: content,
    components: options.components,
  });
  return { frontmatter, content, compiled };
}
