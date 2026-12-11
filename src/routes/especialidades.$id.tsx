import { Link, createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Brain, CalendarCheck, Clock, Users } from "lucide-react";
import { EmptyGlassCard } from "@/components/app/EmptyGlassCard";
import { PublicLayout } from "@/components/app/PublicLayout";
import { BRAND } from "@/lib/brand";
import { parseAvailableDays, WEEKDAY_LABELS } from "@/lib/domain";
import { siteDataQueryOptions } from "@/lib/queries";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/especialidades/$id")({
  head: ({ params }) =>
    meta(
      `Detalhes da Especialidade`,
      "Informações sobre duração, público atendido e disponibilidade para agendamento clínico.",
      `/especialidades/${params.id}`,
    ),
  component: EspecialidadeDetalhePage,
});

function EspecialidadeDetalhePage() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(siteDataQueryOptions());
  const brandName = data.settings.name || BRAND.name;
  const service = data.services.find((item) => item.id === id && item.active);

  const dayLabels = service
    ? parseAvailableDays(service.available_days || data.settings.available_days)
        .map((day) => WEEKDAY_LABELS.find((w) => w.value === day)?.short)
        .filter(Boolean)
    : [];

  return (
    <PublicLayout brandName={brandName}>
      <div className="mt-2 mb-5">
        <Link to="/especialidades" className="btn-glass text-xs">
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Voltar para {BRAND.vocabulary.services}</span>
        </Link>
      </div>

      {!service ? (
        <EmptyGlassCard
          icon={<Brain size={24} />}
          title="Especialidade não encontrada"
          description="Este atendimento não está disponível no momento ou foi desativado na agenda."
          action={
            <Link to="/especialidades" className="btn-primary">
              Ver especialidades disponíveis
            </Link>
          }
        />
      ) : (
        <article className="glass-strong rounded-[32px] p-6 md:p-10">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.5fr_1fr]">
            <div className="space-y-5">
              <span className="eyebrow-pill">{BRAND.vocabulary.serviceSingular}</span>
              <h1
                className="m-0 font-bold"
                style={{ fontSize: "clamp(1.75rem, 3vw, 2.45rem)", lineHeight: 1.15 }}
              >
                {service.name}
              </h1>

              {service.description ? (
                <p
                  className="m-0 whitespace-pre-line text-[0.98rem] leading-relaxed"
                  style={{ color: "var(--cafe-muted)" }}
                >
                  {service.description}
                </p>
              ) : null}

              <div className="flex flex-wrap gap-3 pt-2">
                <Link to="/agendamento" search={{ servico: service.id }} className="btn-primary">
                  <CalendarCheck size={17} aria-hidden="true" />
                  <span>Agendar esta especialidade</span>
                </Link>
              </div>
            </div>

            <aside className="glass-tinted flex flex-col justify-between gap-5 rounded-[24px] p-6">
              <div className="space-y-4">
                <h2 className="m-0 text-base font-bold">Resumo do atendimento</h2>

                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-3 border-b border-white/60 pb-2.5">
                    <span
                      className="flex items-center gap-2"
                      style={{ color: "var(--cafe-muted)" }}
                    >
                      <Clock size={15} /> Duração média
                    </span>
                    <strong>{service.duration} minutos</strong>
                  </div>

                  {service.audience ? (
                    <div className="flex items-center justify-between gap-3 border-b border-white/60 pb-2.5">
                      <span
                        className="flex items-center gap-2"
                        style={{ color: "var(--cafe-muted)" }}
                      >
                        <Users size={15} /> Público atendido
                      </span>
                      <strong className="text-right">{service.audience}</strong>
                    </div>
                  ) : null}

                  <div className="space-y-2 pt-1">
                    <span
                      className="block text-xs font-semibold uppercase tracking-wider"
                      style={{ color: "var(--bronze)" }}
                    >
                      Dias de atendimento
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {dayLabels.map((day) => (
                        <span key={day} className="status-badge status-pendente">
                          {day}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <Link
                to="/agendamento"
                search={{ servico: service.id }}
                className="btn-primary w-full"
              >
                <CalendarCheck size={16} aria-hidden="true" />
                <span>Escolher data e horário</span>
              </Link>
            </aside>
          </div>
        </article>
      )}
    </PublicLayout>
  );
}
