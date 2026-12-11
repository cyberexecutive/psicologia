import { Link, createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CalendarCheck, CheckCircle2, Mail, ShieldCheck } from "lucide-react";
import { brandAssets } from "@/assets";
import { PageIntro } from "@/components/app/PageIntro";
import { PublicLayout } from "@/components/app/PublicLayout";
import { ABOUT_CHECKLIST, ABOUT_PILLARS, BRAND } from "@/lib/brand";
import { siteDataQueryOptions } from "@/lib/queries";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/sobre")({
  head: () =>
    meta(
      `Sobre a ${BRAND.name}`,
      "Conheça a identidade clínica, os pilares éticos e a proposta de atendimento da Psicologia Moderna.",
      "/sobre",
    ),
  component: SobrePage,
});

function SobrePage() {
  const { data } = useSuspenseQuery(siteDataQueryOptions());
  const brandName = data.settings.name || BRAND.name;
  const confirmedBio = data.settings.bio?.trim();

  return (
    <PublicLayout brandName={brandName}>
      <PageIntro
        eyebrow="INSTITUCIONAL"
        title={`Sobre a ${brandName}`}
        description="Um projeto de psicologia clínica contemporânea comprometido com escuta profunda, fundamentação científica e cuidado ético centrado na pessoa."
        actions={
          <Link to="/agendamento" className="btn-primary">
            <CalendarCheck size={16} aria-hidden="true" />
            <span>Agendar consulta</span>
          </Link>
        }
      />

      {/* Banner institucional em moldura Liquid Glass */}
      <section className="section-block">
        <div className="glass-surface rounded-[30px] p-4 md:p-5">
          <div className="hero-banner-frame">
            <img
              src={brandAssets.banner.publicPath}
              alt={brandAssets.banner.alt}
              className="hero-banner-img"
            />
          </div>
        </div>
      </section>

      {/* Grid 2 colunas: História e Identidade + Proposta de Atendimento */}
      <section className="section-block cards-grid-2">
        <article className="glass-card space-y-4">
          <span className="eyebrow-pill">HISTÓRIA E IDENTIDADE</span>
          <h2 className="m-0 text-2xl font-bold">
            Entender o que move você com clareza e rigor clínico
          </h2>
          <p className="m-0 text-[0.95rem] leading-relaxed" style={{ color: "var(--cafe-muted)" }}>
            A {brandName} nasce com o propósito de tornar o cuidado psicológico claro, acolhedor e
            tecnicamente consistente. Acreditamos que a psicoterapia é um espaço de elaboração
            ativa, no qual conhecimento científico e sensibilidade humana caminham juntos.
          </p>
          <p className="m-0 text-[0.95rem] leading-relaxed" style={{ color: "var(--cafe-muted)" }}>
            Nosso compromisso é oferecer um ambiente reservado e confiável para que cada paciente
            possa reconhecer seus padrões emocionais, ampliar seu repertório diante das escolhas da
            vida e sustentar mudanças reais no próprio ritmo.
          </p>
        </article>

        <article className="glass-card space-y-4">
          <span className="eyebrow-pill">PROPOSTA DE ATENDIMENTO</span>
          <h2 className="m-0 text-2xl font-bold">Como conduzimos o processo terapêutico</h2>
          <p className="m-0 text-[0.95rem] leading-relaxed" style={{ color: "var(--cafe-muted)" }}>
            Cada atendimento é estruturado com previsibilidade, sigilo absoluto e respeito às metas
            construídas junto ao paciente.
          </p>
          <ul className="m-0 list-none space-y-3 p-0 pt-1">
            {ABOUT_CHECKLIST.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed">
                <CheckCircle2
                  size={18}
                  className="mt-0.5 shrink-0"
                  style={{ color: "var(--emerald)" }}
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </article>
      </section>

      {/* 3 cards de pilares */}
      <section className="section-block" aria-label="Pilares clínicos">
        <div className="cards-grid-3">
          {ABOUT_PILLARS.map((pillar, index) => (
            <article key={pillar.title} className="glass-card space-y-3">
              <span
                className="font-display text-xs font-bold uppercase tracking-[0.14em]"
                style={{ color: "var(--bronze)" }}
              >
                0{index + 1} · PILAR
              </span>
              <h3 className="m-0 text-lg font-bold">{pillar.title}</h3>
              <p className="m-0 text-sm leading-relaxed" style={{ color: "var(--cafe-muted)" }}>
                {pillar.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Bloco institucional em destaque (com biografia confirmada via Configurações quando preenchida) */}
      <section className="section-block">
        <div className="glass-strong rounded-[32px] p-6 md:p-9">
          <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-[240px_1fr]">
            <div className="glass-tinted mx-auto flex h-56 w-56 items-center justify-center rounded-[28px] p-4">
              <img
                src={brandAssets.logo.publicPath}
                alt={brandAssets.logo.alt}
                className="h-full w-full rounded-[20px] object-cover"
              />
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="eyebrow-pill">
                  <ShieldCheck size={13} aria-hidden="true" />
                  <span>{BRAND.subtitle}</span>
                </span>
              </div>

              <h2 className="m-0 text-2xl font-bold md:text-3xl">
                {brandName} — {BRAND.slogan}
              </h2>

              <p
                className="m-0 whitespace-pre-line text-[0.96rem] leading-relaxed"
                style={{ color: "var(--cafe-muted)" }}
              >
                {confirmedBio ||
                  "Nosso atendimento é pautado pelo Código de Ética Profissional do Psicólogo, combinando escuta clínica acolhedora, metodologia baseada em evidências e total confidencialidade em modalidades presenciais e online."}
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link to="/agendamento" className="btn-primary">
                  <CalendarCheck size={16} aria-hidden="true" />
                  <span>Agendar consulta</span>
                </Link>
                <Link to="/contato" className="btn-glass">
                  <Mail size={16} aria-hidden="true" />
                  <span>Canais de contato</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
