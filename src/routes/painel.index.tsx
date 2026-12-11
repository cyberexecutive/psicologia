import { useMemo, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Calendar, ClipboardList } from "lucide-react";
import { AnalyticsDashboardCharts } from "@/components/app/AnalyticsDashboardCharts";
import { formatCurrency, totals } from "@/lib/domain";
import { siteDataQueryOptions, useAuth } from "@/lib/queries";
import { noindexMeta } from "@/lib/seo";

export const Route = createFileRoute("/painel/")({
  head: () => noindexMeta("Dashboard", "/painel"),
  component: PainelDashboardPage,
});

function PainelDashboardPage() {
  const { data } = useSuspenseQuery(siteDataQueryOptions());
  const auth = useAuth();
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);

  const summary = useMemo(
    () =>
      totals({
        finances: data.finances,
        appointments: data.appointments,
        services: data.services,
        filterServiceId: selectedServiceId,
      }),
    [data.finances, data.appointments, data.services, selectedServiceId],
  );

  const selectedService = selectedServiceId
    ? data.services.find((s) => s.id === selectedServiceId)
    : undefined;

  return (
    <div className="space-y-6">
      {/* Cabeçalho do Dashboard */}
      <header className="glass-surface flex flex-wrap items-center justify-between gap-4 rounded-[28px] px-6 py-6">
        <div>
          <span className="eyebrow-pill">VISÃO GERAL</span>
          <h1 className="mt-2.5 mb-1 text-2xl font-bold md:text-3xl">Olá, {auth.displayName}</h1>
          <p className="m-0 text-sm" style={{ color: "var(--cafe-muted)" }}>
            Acompanhe atendimentos, faturamento e evolução mensal da clínica em tempo real.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link to="/painel/atendimentos" className="btn-glass">
            <ClipboardList size={16} aria-hidden="true" />
            <span>Ver atendimentos</span>
          </Link>
          <Link to="/painel/agenda" className="btn-primary">
            <Calendar size={16} aria-hidden="true" />
            <span>Ver agenda</span>
          </Link>
        </div>
      </header>

      {/* 1º — 4 KPIs responsivos */}
      <section className="kpi-grid-4" aria-label="Indicadores principais">
        <div className="kpi-card">
          <span className="glass-label">Atendimentos</span>
          <div className="kpi-value">{summary.totalAppointments}</div>
          <span className="text-xs" style={{ color: "var(--cafe-soft)" }}>
            {summary.completedAppointments} concluídos · {summary.upcomingAppointments} próximos
          </span>
        </div>

        <div className="kpi-card">
          <span className="glass-label">Ticket médio</span>
          <div className="kpi-value">{formatCurrency(summary.averageTicket)}</div>
          <span className="text-xs" style={{ color: "var(--cafe-soft)" }}>
            {selectedService ? selectedService.name : "Média por atendimento"}
          </span>
        </div>

        <div className="kpi-card">
          <span className="glass-label">Receita acumulada</span>
          <div className="kpi-value" style={{ color: "var(--emerald)" }}>
            {formatCurrency(summary.revenue)}
          </div>
          <span className="text-xs" style={{ color: "var(--cafe-soft)" }}>
            {selectedService ? "Faturamento da especialidade" : "Total consolidado"}
          </span>
        </div>

        <div className="kpi-card">
          <span className="glass-label">
            {selectedService ? "Participação do tipo" : "Resultado líquido"}
          </span>
          <div
            className="kpi-value"
            style={{
              color: selectedService
                ? "var(--bordeaux)"
                : summary.netResult >= 0
                  ? "var(--emerald)"
                  : "var(--bordeaux)",
            }}
          >
            {selectedService
              ? `${summary.serviceSharePercent.toFixed(1)}%`
              : formatCurrency(summary.netResult)}
          </div>
          <span className="text-xs" style={{ color: "var(--cafe-soft)" }}>
            {selectedService
              ? "Proporção no total de atendimentos"
              : `Despesas: ${formatCurrency(summary.expenses)}`}
          </span>
        </div>
      </section>

      {/* 2º Filtro por tipo, 3º Pizza + Barras, 4º Série Histórica no final */}
      <AnalyticsDashboardCharts
        summary={summary}
        selectedServiceId={selectedServiceId}
        onSelectService={setSelectedServiceId}
      />
    </div>
  );
}
