import { Link, createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen } from "lucide-react";
import { EmptyGlassCard } from "@/components/app/EmptyGlassCard";
import { PageIntro } from "@/components/app/PageIntro";
import { PublicLayout } from "@/components/app/PublicLayout";
import { BRAND } from "@/lib/brand";
import { formatDateBR } from "@/lib/domain";
import { siteDataQueryOptions } from "@/lib/queries";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/blog/")({
  head: () =>
    meta(
      "Blog",
      "Artigos e reflexões clínicas sobre saúde mental, autoconhecimento e bem-estar emocional.",
      "/blog",
    ),
  component: BlogListPage,
});

function BlogListPage() {
  const { data } = useSuspenseQuery(siteDataQueryOptions());
  const brandName = data.settings.name || BRAND.name;
  const publishedPosts = data.posts.filter((p) => p.status === "Publicado");

  return (
    <PublicLayout brandName={brandName}>
      <PageIntro
        eyebrow="CONTEÚDO EDITORIAL"
        title="Blog e Reflexões"
        description="Leituras autorais sobre psicologia clínica, regulação emocional e cuidados com a saúde mental."
      />

      <section className="section-block">
        {publishedPosts.length === 0 ? (
          <EmptyGlassCard
            icon={<BookOpen size={24} />}
            title="Nenhum artigo publicado ainda"
            description="Os artigos publicados no painel administrativo serão exibidos automaticamente aqui."
            action={
              <Link to="/agendamento" className="btn-glass">
                Ir para Agendamento
              </Link>
            }
          />
        ) : (
          <div className="cards-grid-3">
            {publishedPosts.map((post) => (
              <article
                key={post.id}
                className="glass-card glass-card-interactive flex flex-col justify-between gap-4 p-5"
              >
                <div className="space-y-3.5">
                  {post.cover_signed_url ? (
                    <img
                      src={post.cover_signed_url}
                      alt={post.title}
                      className="aspect-video w-full rounded-[18px] object-cover"
                    />
                  ) : (
                    <div className="blog-cover-fallback">
                      <span className="font-display text-[0.68rem] font-bold uppercase tracking-[0.14em] text-white/80">
                        {post.category || brandName}
                      </span>
                      <span className="font-display text-base font-bold leading-snug text-white">
                        {post.title}
                      </span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    {post.category ? (
                      <span className="status-badge status-pendente">{post.category}</span>
                    ) : null}
                    {post.published_at ? (
                      <span className="text-xs" style={{ color: "var(--cafe-soft)" }}>
                        {formatDateBR(post.published_at)}
                      </span>
                    ) : null}
                  </div>

                  <h2 className="m-0 text-lg font-bold leading-snug">{post.title}</h2>

                  {post.summary ? (
                    <p
                      className="m-0 text-sm leading-relaxed"
                      style={{ color: "var(--cafe-muted)" }}
                    >
                      {post.summary}
                    </p>
                  ) : null}
                </div>

                <Link
                  to="/blog/$slug"
                  params={{ slug: post.slug }}
                  className="inline-flex items-center gap-1.5 pt-2 font-display text-xs font-bold uppercase tracking-wider"
                  style={{ color: "var(--bordeaux)" }}
                >
                  <span>Ler artigo</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
