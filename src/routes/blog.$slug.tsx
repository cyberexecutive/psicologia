import { Link, createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, CalendarCheck } from "lucide-react";
import { EmptyGlassCard } from "@/components/app/EmptyGlassCard";
import { PublicLayout } from "@/components/app/PublicLayout";
import { RichText } from "@/components/app/RichText";
import { BRAND } from "@/lib/brand";
import { formatDateBR } from "@/lib/domain";
import { siteDataQueryOptions } from "@/lib/queries";
import { buildArticleJsonLd, meta } from "@/lib/seo";

export const Route = createFileRoute("/blog/$slug")({
  head: ({ params }) =>
    meta(
      "Artigo do Blog",
      "Leitura clínica autoral da Psicologia Moderna.",
      `/blog/${params.slug}`,
      { ogType: "article" },
    ),
  component: BlogArticlePage,
});

function BlogArticlePage() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(siteDataQueryOptions());
  const brandName = data.settings.name || BRAND.name;
  const post = data.posts.find((item) => item.slug === slug && item.status === "Publicado");

  return (
    <PublicLayout brandName={brandName}>
      <div className="mt-2 mb-5">
        <Link to="/blog" className="btn-glass text-xs">
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Voltar para o Blog</span>
        </Link>
      </div>

      {!post ? (
        <EmptyGlassCard
          icon={<BookOpen size={24} />}
          title="Artigo não encontrado"
          description="Este conteúdo não está publicado ou foi removido."
          action={
            <Link to="/blog" className="btn-primary">
              Ver artigos publicados
            </Link>
          }
        />
      ) : (
        <article className="glass-strong mx-auto max-w-4xl rounded-[32px] p-6 md:p-10">
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(buildArticleJsonLd(post, `/blog/${post.slug}`)),
            }}
          />

          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              {post.category ? <span className="eyebrow-pill">{post.category}</span> : null}
              {post.published_at ? (
                <span className="text-xs font-medium" style={{ color: "var(--cafe-soft)" }}>
                  Publicado em {formatDateBR(post.published_at)}
                </span>
              ) : null}
            </div>

            <h1
              className="m-0 font-bold"
              style={{ fontSize: "clamp(1.7rem, 3vw, 2.5rem)", lineHeight: 1.15 }}
            >
              {post.title}
            </h1>

            {post.summary ? (
              <p className="m-0 text-base leading-relaxed" style={{ color: "var(--cafe-muted)" }}>
                {post.summary}
              </p>
            ) : null}

            {post.cover_signed_url ? (
              <img
                src={post.cover_signed_url}
                alt={post.title}
                className="mt-4 max-h-[420px] w-full rounded-[22px] object-cover"
              />
            ) : null}
          </header>

          <div className="my-7 h-px bg-white/75" />

          <RichText content={post.content} />

          <div className="glass-tinted mt-10 flex flex-wrap items-center justify-between gap-4 rounded-[24px] p-6">
            <div>
              <h2 className="m-0 text-base font-bold">Deseja iniciar seu acompanhamento?</h2>
              <p className="m-0 mt-1 text-sm" style={{ color: "var(--cafe-muted)" }}>
                Consulte os horários disponíveis e solicite sua consulta online.
              </p>
            </div>
            <Link to="/agendamento" className="btn-primary">
              <CalendarCheck size={16} aria-hidden="true" />
              <span>Agendar consulta</span>
            </Link>
          </div>
        </article>
      )}
    </PublicLayout>
  );
}
