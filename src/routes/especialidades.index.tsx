import { Link, createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Brain, CalendarCheck, Clock, Users } from "lucide-react";
import { EmptyGlassCard } from "@/components/app/EmptyGlassCard";
import { PageIntro } from "@/components/app/PageIntro";
import { PublicLayout } from "@/components/app/PublicLayout";
import { BRAND } from "@/lib/brand";
import { siteDataQueryOptions } from "@/lib/queries";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/especialidades/")({
  head: () =>
    meta(
      BRAND.vocabulary.services,
      "Conheça as especialidades e modalidades de atendimento clínico disponíveis na Psicologia Moderna.",
      "/especialidades",
    ),
  component: EspecialidadesPage,
});

function EspecialidadesPage() {
  const { data } = useSuspenseQuery(siteDataQueryOptions());
  const brandName = data.settings.name || BRAND.name;
  const activeServices = data.services.filter((s) => s.active);

  return (
    <PublicLayout brandName={brandName}>
      <PageIntro
        eyebrow="ÁREAS DE ATENDIMENTO"
        title={BRAND.vocabulary.services}
        description="Modalidades clínicas cadastradas para atendimento presencial e online, com duração definida e agendamento direto."
        actions={
          <Link to="/agendamento" className="btn-primary">
            <CalendarCheck size={16} aria-hidden="true" />
            <span>Agendar consulta</span>
          </Link>
        }
      />

      <section className="section-block">
        {activeServices.length === 0 ? (
          <EmptyGlassCard
            icon={<Brain size={24} />}
            title="Especialidades em atualização"
            description="Nenhuma especialidade ativa foi publicada ainda. Assim que o gestor cadastrar os atendimentos no painel, eles aparecerão automaticamente aqui."
            action={
              <Link to="/contato" className="btn-glass">
                Ver canais de contato
              </Link>
            }
          />
        ) : (
          <div className="cards-grid-3">
            {activeServices.map((service) => (
              <article
                key={service.id}
                className="glass-card glass-card-interactive flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="differential-icon-box" aria-hidden="true">
                      <Brain size={20} />
                    </span>
                    <span className="status-badge status-pendente">
                      <Clock size={12} aria-hidden="true" />
                      <span>{service.duration} min</span>
                    </span>
                  </div>

                  <h2 className="m-0 text-lg font-bold">{service.name}</h2>

                  {service.description ? (
                    <p
                      className="m-0 text-sm leading-relaxed"
                      style={{ color: "var(--cafe-muted)" }}
                    >
                      {service.description}
                    </p>
                  ) : null}

                  {service.audience ? (
                    <div
                      className="flex items-center gap-2 text-xs font-medium"
                      style={{ color: "var(--bronze)" }}
                    >
                      <Users size={14} aria-hidden="true" />
                      <span>{service.audience}</span>
                    </div>
                  ) : null}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-white/65 pt-4">
                  <Link
                    to="/especialidades/$id"
                    params={{ id: service.id }}
                    className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider"
                    style={{ color: "var(--bordeaux)" }}
                  >
                    <span>Ver detalhes</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>

                  <Link
                    to="/agendamento"
                    search={{ servico: service.id }}
                    className="btn-primary py-2 text-xs"
                  >
                    Agendar
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
