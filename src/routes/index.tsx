import { Link, createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, Brain, CalendarCheck, Clock, Sparkles } from "lucide-react";
import { brandAssets } from "@/assets";
import { DifferentialsSection } from "@/components/app/DifferentialsSection";
import { PublicLayout } from "@/components/app/PublicLayout";
import { TestimonialsSection } from "@/components/app/TestimonialsSection";
import { BRAND } from "@/lib/brand";
import { formatDateBR } from "@/lib/domain";
import { siteDataQueryOptions } from "@/lib/queries";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => meta(`${BRAND.name} — ${BRAND.slogan}`, BRAND.heroDescription, "/"),
  component: HomePage,
});

function HomePage() {
  const { data } = useSuspenseQuery(siteDataQueryOptions());
  const brandName = data.settings.name || BRAND.name;
  const activeServices = data.services.filter((s) => s.active);
  const publishedPosts = data.posts.filter((p) => p.status === "Publicado").slice(0, 3);

  return (
    <PublicLayout brandName={brandName}>
      {/* 1. Hero 50/50 */}
      <section className="hero-grid" aria-label="Apresentação institucional">
        <div className="glass-surface hero-left-card">
          <div className="space-y-5">
            <div className="hero-banner-frame">
              <img
                src={brandAssets.banner.publicPath}
                alt={brandAssets.banner.alt}
                className="hero-banner-img"
              />
            </div>

            <div className="space-y-4">
              <span className="eyebrow-pill">{BRAND.eyebrow}</span>
              <h1 className="hero-title">
                {BRAND.heroLine1}
                <br />
                {BRAND.heroLine2Prefix}
                <span className="hero-title-accent">{BRAND.heroLine2Highlight}</span>
                {BRAND.heroLine2Suffix}
              </h1>
              <p className="hero-description">{BRAND.heroDescription}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link to="/agendamento" className="btn-primary">
              <CalendarCheck size={17} aria-hidden="true" />
              <span>Agendar consulta</span>
            </Link>
            <Link to="/sobre" className="btn-glass">
              <span>Conheça nossa abordagem</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="glass-surface hero-right-card">
          <div className="hero-visual-stage">
            <div className="hero-visual-aura-top" aria-hidden="true" />

            <div className="hero-emblem-ring">
              <img
                src={brandAssets.logo.publicPath}
                alt={brandAssets.logo.alt}
                className="hero-emblem-img"
              />
            </div>

            <div className="hero-visual-aura-bottom" aria-hidden="true" />

            <div className="hero-floating-caption">
              <div className="hero-caption-left">
                <span className="hero-caption-bar" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="font-display text-sm font-bold leading-tight text-white">
                    {brandName}
                  </div>
                  <div className="font-display text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-white/75">
                    {BRAND.subtitle}
                  </div>
                </div>
              </div>

              <div className="hero-caption-right">
                <Sparkles size={14} style={{ color: "var(--champagne)" }} aria-hidden="true" />
                <span>{BRAND.slogan}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Faixa de 4 Cards de Diferenciais Interativos + Modais Liquid Glass */}
      <DifferentialsSection />

      {/* 3. Seção de Especialidades (somente quando houver serviços ativos no banco) */}
      {activeServices.length > 0 ? (
        <section className="section-block" aria-labelledby="home-services-heading">
          <div className="section-header-row">
            <div>
              <span className="eyebrow-pill">ÁREAS DE ATUAÇÃO</span>
              <h2 id="home-services-heading" className="mt-3 mb-1 text-2xl font-bold md:text-3xl">
                {BRAND.vocabulary.services}
              </h2>
              <p className="m-0 text-sm" style={{ color: "var(--cafe-muted)" }}>
                Modalidades clínicas estruturadas com agendamento transparente.
              </p>
            </div>
            <Link to="/especialidades" className="btn-glass">
              <span>Ver todas</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          <div className="cards-grid-3">
            {activeServices.slice(0, 6).map((service) => (
              <article
                key={service.id}
                className="glass-card glass-card-interactive flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="differential-icon-box" aria-hidden="true">
                      <Brain size={20} />
                    </span>
                    <span className="status-badge status-pendente">
                      <Clock size={12} aria-hidden="true" />
                      <span>{service.duration} min</span>
                    </span>
                  </div>
                  <h3 className="m-0 text-lg font-bold">{service.name}</h3>
                  {service.description ? (
                    <p
                      className="m-0 line-clamp-3 text-sm leading-relaxed"
                      style={{ color: "var(--cafe-muted)" }}
                    >
                      {service.description}
                    </p>
                  ) : null}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-white/65 pt-4">
                  <Link
                    to="/especialidades/$id"
                    params={{ id: service.id }}
                    className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider"
                    style={{ color: "var(--bordeaux)" }}
                  >
                    <span>Detalhes</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                  <Link
                    to="/agendamento"
                    search={{ servico: service.id }}
                    className="btn-glass py-1.5 text-xs"
                  >
                    Agendar
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {/* 4. Seção de Blog (somente quando houver artigos publicados) */}
      {publishedPosts.length > 0 ? (
        <section className="section-block" aria-labelledby="home-blog-heading">
          <div className="section-header-row">
            <div>
              <span className="eyebrow-pill">CONTEÚDO CLÍNICO</span>
              <h2 id="home-blog-heading" className="mt-3 mb-1 text-2xl font-bold md:text-3xl">
                Blog e Reflexões
              </h2>
              <p className="m-0 text-sm" style={{ color: "var(--cafe-muted)" }}>
                Textos autorais sobre saúde emocional, comportamento e autoconhecimento.
              </p>
            </div>
            <Link to="/blog" className="btn-glass">
              <BookOpen size={15} aria-hidden="true" />
              <span>Ver artigos</span>
            </Link>
          </div>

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
                        {post.category || BRAND.name}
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

                  <h3 className="m-0 text-lg font-bold leading-snug">{post.title}</h3>
                  {post.summary ? (
                    <p
                      className="m-0 line-clamp-3 text-sm leading-relaxed"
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
        </section>
      ) : null}

      {/* 5. Depoimentos (renderiza somente quando houver relatos reais cadastrados) */}
      <TestimonialsSection testimonials={data.testimonials} />
    </PublicLayout>
  );
}
