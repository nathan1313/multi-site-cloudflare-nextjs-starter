import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import type { ComponentPropsWithoutRef } from "react";

const components = {
  table: (props: ComponentPropsWithoutRef<"table">) => (
    <div
      className="starter-table-wrap"
      tabIndex={0}
      role="region"
      aria-label="Table, scrolls horizontally"
    >
      <table className="starter-table" {...props} />
    </div>
  ),
  th: (props: ComponentPropsWithoutRef<"th">) => <th scope="col" {...props} />,
};

/**
 * Shared Server Component that renders an MDX body with GitHub-flavored
 * markdown (pipe tables, strikethrough, task lists) and accessible
 * horizontally-scrollable tables.
 */
export function MdxBody({ source }: { source: string }) {
  return (
    <MDXRemote
      source={source}
      components={components}
      options={{ mdxOptions: { remarkPlugins: [remarkGfm] } }}
    />
  );
}
