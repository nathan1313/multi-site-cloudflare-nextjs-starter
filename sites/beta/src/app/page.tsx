import Link from "next/link";
import { getAllGuides, getAllPosts } from "@starter/content";
import { isSupabaseConfigured } from "@starter/supabase";
import { siteConfig } from "@/site.config";

export default async function HomePage() {
  const [guides, posts] = await Promise.all([getAllGuides(), getAllPosts()]);
  const supabaseReady = isSupabaseConfigured();

  return (
    <div>
      <section className="hero">
        <h1>{siteConfig.brand.name}</h1>
        <p style={{ margin: 0 }}>{siteConfig.brand.tagline}</p>
      </section>

      <section style={{ marginBottom: "2rem" }}>
        <h2>Reference Guides</h2>
        <div className="grid">
          {guides.map((guide) => (
            <article key={guide.slug} className="card">
              <div style={{ marginBottom: "0.5rem" }}>
                {guide.tags.map((tag) => (
                  <span key={tag} className="chip">
                    {tag}
                  </span>
                ))}
              </div>
              <h3 style={{ marginTop: 0 }}>
                <Link href={`/guides/${guide.slug}`}>{guide.title}</Link>
              </h3>
              <p className="muted">{guide.excerpt}</p>
              <div className="muted">{guide.date}</div>
            </article>
          ))}
        </div>
      </section>

      <section style={{ marginBottom: "2rem" }}>
        <h2>Engineering Notes</h2>
        <div className="grid">
          {posts.map((post) => (
            <article key={post.slug} className="card">
              <h3 style={{ marginTop: 0 }}>
                <Link href={`/blog/${post.slug}`}>{post.title}</Link>
              </h3>
              <p className="muted">{post.excerpt}</p>
              <div className="muted">
                {post.author} &middot; {post.date}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="card">
        <h2 style={{ marginTop: 0 }}>Tenant Isolation Status</h2>
        <p className="muted" style={{ marginBottom: 0 }}>
          Site ID: <code>{siteConfig.id}</code> &middot; Domain:{" "}
          <code>{siteConfig.domain.apex}</code> &middot; Theme:{" "}
          <code>dark-only</code> &middot; Supabase env:{" "}
          <code>{supabaseReady ? "configured" : "not set (preview mode)"}</code>
        </p>
      </section>
    </div>
  );
}
