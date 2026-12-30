import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getGuideBySlug,
  listAllGuideSlugs,
  MdxBody,
} from "@starter/content";

export async function generateStaticParams() {
  const slugs = await listAllGuideSlugs();
  return slugs.map((slug) => ({ slug }));
}

export default async function GuidePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = await getGuideBySlug(slug);
  if (!guide) notFound();

  return (
    <article>
      <p>
        <Link href="/">&larr; Back to guides</Link>
      </p>
      <h1>{guide.title}</h1>
      <p className="muted">
        {guide.author} &middot; {guide.date}
      </p>
      <MdxBody source={guide.content} />
    </article>
  );
}
