import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { AnalyticsDashboardCharts } from "@/components/app/AnalyticsDashboardCharts";
import { formatCurrency, totals } from "@/lib/domain";
import { siteDataQueryOptions } from "@/lib/queries";
import { noindexMeta } from "@/lib/seo";

export const Route = createFileRoute("/painel/relatorios")({
  head: () => noindexMeta("Relatórios", "/painel/relatorios"),
  component: PainelRelatoriosPage,
});

function PainelRelatoriosPage() {
  const { data } = useSuspenseQuery(siteDataQueryOptions());
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);

  const summary = useMemo(
    () =>
      totals({
        finances: data.finances,
        appointments: data.appointments,
        services: data.services,
        filterServiceId: selectedServiceId,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      }),
    [data.finances, data.appointments, data.services, selectedServiceId, fromDate, toDate],
  );

  const selectedService = selectedServiceId
    ? data.services.find((s) => s.id === selectedServiceId)
    : undefined;

  return (
    <div className="space-y-6">
      <header className="glass-surface rounded-[28px] px-6 py-6">
        <span className="eyebrow-pill">INTELIGÊNCIA DE GESTÃO</span>
        <h1 className="mt-2.5 mb-1 text-2xl font-bold">Relatórios</h1>
        <p className="m-0 text-sm" style={{ color: "var(--cafe-muted)" }}>
          Combine filtros de período e especialidade para analisar volume clínico e resultados
          financeiros.
        </p>
      </header>

      {/* Filtros de data De / Até */}
      <section className="glass-surface flex flex-wrap items-end gap-4 rounded-[24px] p-4">
        <div>
          <label htmlFor="rel-from" className="glass-label">
            De
          </label>
          <input
            id="rel-from"
            type="date"
            className="glass-input w-auto"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="rel-to" className="glass-label">
            Até
          </label>
          <input
            id="rel-to"
            type="date"
            className="glass-input w-auto"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
        </div>
        {fromDate || toDate || selectedServiceId ? (
          <button
            type="button"
            className="btn-glass py-2.5 text-xs"
            onClick={() => {
              setFromDate("");
              setToDate("");
              setSelectedServiceId(null);
            }}
          >
            Limpar filtros
          </button>
        ) : null}
      </section>

      {/* 4 KPIs */}
      <section className="kpi-grid-4">
        <div className="kpi-card">
          <span className="glass-label">Atendimentos</span>
          <div className="kpi-value">{summary.totalAppointments}</div>
          <span className="text-xs" style={{ color: "var(--cafe-soft)" }}>
            {summary.completedAppointments} concluídos
          </span>
        </div>
        <div className="kpi-card">
          <span className="glass-label">Ticket médio</span>
          <div className="kpi-value">{formatCurrency(summary.averageTicket)}</div>
        </div>
        <div className="kpi-card">
          <span className="glass-label">Receita no período</span>
          <div className="kpi-value" style={{ color: "var(--emerald)" }}>
            {formatCurrency(summary.revenue)}
          </div>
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
        </div>
      </section>

      {/* Pizza, Barras e Série Histórica no final */}
      <AnalyticsDashboardCharts
        summary={summary}
        selectedServiceId={selectedServiceId}
        onSelectService={setSelectedServiceId}
      />
    </div>
  );
}
