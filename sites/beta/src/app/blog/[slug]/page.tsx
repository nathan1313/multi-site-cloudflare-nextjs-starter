import Link from "next/link";
import { notFound } from "next/navigation";
import { getPostBySlug, listAllSlugs, MdxBody } from "@starter/content";

export async function generateStaticParams() {
  const slugs = await listAllSlugs();
  return slugs.map((slug) => ({ slug }));
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) notFound();

  return (
    <article>
      <p>
        <Link href="/">&larr; Back to home</Link>
      </p>
      <h1>{post.title}</h1>
      <p className="muted">
        {post.author} &middot; {post.date}
      </p>
      <MdxBody source={post.content} />
    </article>
  );
}
