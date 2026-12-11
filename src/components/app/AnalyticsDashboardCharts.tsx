import { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, PieChart as PieIcon, TrendingUp } from "lucide-react";
import { CHART_PALETTE, formatCurrency, type TotalsSummary } from "@/lib/domain";
import { useHydrated } from "@/lib/queries";
import { EmptyGlassCard } from "./EmptyGlassCard";

interface AnalyticsDashboardChartsProps {
  summary: TotalsSummary;
  selectedServiceId: string | null;
  onSelectService: (serviceId: string | null) => void;
}

function formatCompactCurrency(value: number): string {
  if (Math.abs(value) >= 1000) {
    return `R$ ${(value / 1000).toFixed(1).replace(".", ",")}k`;
  }
  return `R$ ${Math.round(value)}`;
}

export function AnalyticsDashboardCharts({
  summary,
  selectedServiceId,
  onSelectService,
}: AnalyticsDashboardChartsProps) {
  const hydrated = useHydrated();
  const [barMode, setBarMode] = useState<"financeiro" | "tipo">("financeiro");
  const [areaMode, setAreaMode] = useState<"faturamento" | "atendimentos">("faturamento");

  const selectedServiceItem = selectedServiceId
    ? summary.byService.find((item) => item.serviceId === selectedServiceId)
    : undefined;
  const activeColor = selectedServiceItem?.color ?? CHART_PALETTE[0];

  const donutData = summary.byService.filter((item) => item.count > 0);
  const stackedServices = summary.byService.filter((item) => item.count > 0);

  const monthlyBarRows = summary.monthly.map((row) => ({
    ...row,
    ...Object.fromEntries(
      stackedServices.map((svc) => [`svc_${svc.serviceId}`, row.byService[svc.serviceId] ?? 0]),
    ),
  }));

  const handleToggleService = (serviceId: string) => {
    onSelectService(selectedServiceId === serviceId ? null : serviceId);
  };

  return (
    <div className="space-y-6">
      {/* Barra interativa de filtro por Tipo de Atendimento */}
      <div className="glass-surface rounded-[24px] p-4">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span
            className="font-display text-xs font-bold uppercase tracking-wider"
            style={{ color: "var(--bronze)" }}
          >
            Filtrar por especialidade
          </span>
          {selectedServiceId ? (
            <button
              type="button"
              className="cursor-pointer border-0 bg-transparent font-display text-xs font-semibold underline"
              style={{ color: "var(--bordeaux)" }}
              onClick={() => onSelectService(null)}
            >
              Limpar filtro
            </button>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={`filter-chip ${selectedServiceId === null ? "is-active" : ""}`}
            onClick={() => onSelectService(null)}
          >
            <span>Todos os tipos</span>
            <span className="opacity-80">
              ({summary.byService.reduce((acc, item) => acc + item.count, 0)})
            </span>
          </button>

          {summary.byService.map((item) => {
            const active = selectedServiceId === item.serviceId;
            return (
              <button
                key={item.serviceId}
                type="button"
                className={`filter-chip ${active ? "is-active" : ""}`}
                onClick={() => handleToggleService(item.serviceId)}
              >
                <span
                  className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    background: active ? "var(--crystal)" : item.color,
                  }}
                  aria-hidden="true"
                />
                <span>{item.name}</span>
                <span className="opacity-80">({item.count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Gráficos de Pizza (Donut) e Barras lado a lado (empilham <= 1260px) */}
      <div className="charts-split-grid">
        {/* Donut Chart — Tipos de atendimento */}
        <section className="glass-card flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="m-0 text-base font-bold">Tipos de atendimento</h2>
              <p className="m-0 mt-0.5 text-xs" style={{ color: "var(--cafe-muted)" }}>
                Clique em uma fatia ou item da legenda para filtrar todo o painel.
              </p>
            </div>
            <PieIcon size={18} style={{ color: "var(--bronze)" }} aria-hidden="true" />
          </div>

          {donutData.length === 0 ? (
            <EmptyGlassCard
              icon={<PieIcon size={22} />}
              title="Sem atendimentos registrados"
              description="Assim que consultas forem registradas na agenda, a distribuição por especialidade aparecerá aqui."
            />
          ) : (
            <div className="flex flex-col gap-4">
              <div style={{ width: "100%", height: 240 }}>
                {hydrated ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={donutData}
                        dataKey="count"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={58}
                        outerRadius={92}
                        paddingAngle={3}
                        onClick={(entry) => {
                          const sector = entry as {
                            serviceId?: string;
                            payload?: { serviceId?: string };
                          };
                          const clickedId = sector?.payload?.serviceId ?? sector?.serviceId;
                          if (clickedId) {
                            handleToggleService(String(clickedId));
                          }
                        }}
                      >
                        {donutData.map((entry) => {
                          const dimmed =
                            selectedServiceId !== null && selectedServiceId !== entry.serviceId;
                          return (
                            <Cell
                              key={entry.serviceId}
                              fill={entry.color}
                              fillOpacity={dimmed ? 0.32 : 1}
                              cursor="pointer"
                            />
                          );
                        })}
                      </Pie>
                      <Tooltip
                        formatter={(value, _name, item) => [
                          `${Number(value)} atend. · ${formatCurrency(item?.payload?.revenue ?? 0)}`,
                          item?.payload?.name ?? "",
                        ]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full w-full rounded-2xl bg-white/40" />
                )}
              </div>

              {/* Legenda interativa em largura total SEM truncamento */}
              <div className="flex flex-col gap-2">
                {donutData.map((item) => {
                  const active = selectedServiceId === item.serviceId;
                  return (
                    <button
                      key={item.serviceId}
                      type="button"
                      onClick={() => handleToggleService(item.serviceId)}
                      className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left transition-colors"
                      style={{
                        background: active ? "oklch(1 0 0 / 0.92)" : "oklch(1 0 0 / 0.56)",
                        borderColor: active ? "var(--gold)" : "oklch(0.659 0.114 78 / 0.22)",
                      }}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full"
                          style={{ background: item.color }}
                        />
                        <span className="font-display text-xs font-bold leading-snug">
                          {item.name}
                        </span>
                      </div>
                      <div
                        className="flex flex-wrap items-center gap-3 text-xs"
                        style={{ color: "var(--cafe-muted)" }}
                      >
                        <strong>{item.sharePercent.toFixed(1)}%</strong>
                        <span>{item.count} atend.</span>
                        <span className="font-semibold" style={{ color: "var(--cafe)" }}>
                          {formatCurrency(item.revenue)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Bar Chart — Desempenho mensal */}
        <section className="glass-card flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="m-0 text-base font-bold">Desempenho mensal</h2>
              <p className="m-0 mt-0.5 text-xs" style={{ color: "var(--cafe-muted)" }}>
                {barMode === "financeiro"
                  ? selectedServiceItem
                    ? `Receita mensal de ${selectedServiceItem.name}`
                    : "Comparativo mensal de receitas e despesas"
                  : "Volume empilhado clicável por especialidade"}
              </p>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                className={`filter-chip py-1.5 text-xs ${barMode === "financeiro" ? "is-active" : ""}`}
                onClick={() => setBarMode("financeiro")}
              >
                Financeiro
              </button>
              <button
                type="button"
                className={`filter-chip py-1.5 text-xs ${barMode === "tipo" ? "is-active" : ""}`}
                onClick={() => setBarMode("tipo")}
              >
                Por tipo
              </button>
            </div>
          </div>

          {monthlyBarRows.length === 0 ? (
            <EmptyGlassCard
              icon={<BarChart3 size={22} />}
              title="Sem histórico mensal ainda"
              description="Cadastre atendimentos ou lançamentos financeiros para visualizar o desempenho mensal."
            />
          ) : (
            <div style={{ width: "100%", height: 310 }}>
              {hydrated ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={monthlyBarRows}
                    margin={{ top: 18, right: 12, left: 6, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(128, 80, 31, 0.16)" />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#39271F" }} />
                    <YAxis
                      width={barMode === "financeiro" ? 86 : 44}
                      domain={[
                        0,
                        (dataMax: number) => (dataMax > 0 ? Math.ceil(dataMax * 1.18) : 10),
                      ]}
                      tick={{ fontSize: 11, fill: "#39271F" }}
                      tickFormatter={(v) =>
                        barMode === "financeiro" ? formatCompactCurrency(Number(v)) : String(v)
                      }
                    />
                    <Tooltip
                      formatter={(val, name) =>
                        barMode === "financeiro"
                          ? [formatCurrency(Number(val)), String(name)]
                          : [`${Number(val)} atend.`, String(name)]
                      }
                    />
                    {barMode === "financeiro" ? (
                      <>
                        <Bar
                          dataKey="receitas"
                          name={selectedServiceItem ? selectedServiceItem.name : "Receitas"}
                          fill={selectedServiceItem ? activeColor : "#173D31"}
                          radius={[8, 8, 0, 0]}
                        />
                        {!selectedServiceItem ? (
                          <Bar
                            dataKey="despesas"
                            name="Despesas"
                            fill="#651D2B"
                            radius={[8, 8, 0, 0]}
                          />
                        ) : null}
                      </>
                    ) : (
                      stackedServices.map((svc) => (
                        <Bar
                          key={svc.serviceId}
                          dataKey={`svc_${svc.serviceId}`}
                          stackId="tipos"
                          name={svc.name}
                          fill={svc.color}
                          cursor="pointer"
                          onClick={() => handleToggleService(svc.serviceId)}
                        />
                      ))
                    )}
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full w-full rounded-2xl bg-white/40" />
              )}
            </div>
          )}
        </section>
      </div>

      {/* Gráfico de Série Histórica no final do Dashboard (largura total) */}
      <section className="glass-card flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="m-0 text-base font-bold">Série histórica</h2>
            <p className="m-0 mt-0.5 text-xs" style={{ color: "var(--cafe-muted)" }}>
              {areaMode === "faturamento"
                ? selectedServiceItem
                  ? `Evolução de faturamento — ${selectedServiceItem.name}`
                  : "Evolução mensal de receita e resultado líquido"
                : selectedServiceItem
                  ? `Volume mensal de atendimentos — ${selectedServiceItem.name}`
                  : "Volume mensal consolidado de atendimentos"}
            </p>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              className={`filter-chip py-1.5 text-xs ${areaMode === "faturamento" ? "is-active" : ""}`}
              onClick={() => setAreaMode("faturamento")}
            >
              Faturamento
            </button>
            <button
              type="button"
              className={`filter-chip py-1.5 text-xs ${areaMode === "atendimentos" ? "is-active" : ""}`}
              onClick={() => setAreaMode("atendimentos")}
            >
              Atendimentos
            </button>
          </div>
        </div>

        {summary.monthly.length === 0 ? (
          <EmptyGlassCard
            icon={<TrendingUp size={22} />}
            title="Série histórica aguardando registros"
            description="Os gráficos de evolução serão preenchidos automaticamente conforme atendimentos e lançamentos reais forem registrados."
          />
        ) : (
          <div style={{ width: "100%", height: 290 }}>
            {hydrated ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={summary.monthly}
                  margin={{ top: 18, right: 16, left: 6, bottom: 8 }}
                >
                  <defs>
                    <linearGradient id="areaPrimaryFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={activeColor} stopOpacity={0.34} />
                      <stop offset="95%" stopColor={activeColor} stopOpacity={0.03} />
                    </linearGradient>
                    <linearGradient id="areaEmeraldFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#173D31" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#173D31" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(128, 80, 31, 0.16)" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#39271F" }} />
                  <YAxis
                    width={areaMode === "faturamento" ? 86 : 46}
                    domain={[
                      0,
                      (dataMax: number) => (dataMax > 0 ? Math.ceil(dataMax * 1.18) : 10),
                    ]}
                    tick={{ fontSize: 11, fill: "#39271F" }}
                    tickFormatter={(v) =>
                      areaMode === "faturamento" ? formatCompactCurrency(Number(v)) : String(v)
                    }
                  />
                  <Tooltip
                    formatter={(val, name) =>
                      areaMode === "faturamento"
                        ? [formatCurrency(Number(val)), String(name)]
                        : [`${Number(val)} atend.`, String(name)]
                    }
                  />
                  {areaMode === "faturamento" ? (
                    <>
                      <Area
                        type="monotone"
                        dataKey="receitas"
                        name={selectedServiceItem ? selectedServiceItem.name : "Receita"}
                        stroke={activeColor}
                        strokeWidth={2.5}
                        fill="url(#areaPrimaryFill)"
                      />
                      {!selectedServiceItem ? (
                        <Area
                          type="monotone"
                          dataKey="resultado"
                          name="Resultado líquido"
                          stroke="#173D31"
                          strokeWidth={2.2}
                          fill="url(#areaEmeraldFill)"
                        />
                      ) : null}
                    </>
                  ) : (
                    <Area
                      type="monotone"
                      dataKey="atendimentos"
                      name="Atendimentos"
                      stroke={activeColor}
                      strokeWidth={2.5}
                      fill="url(#areaPrimaryFill)"
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full w-full rounded-2xl bg-white/40" />
            )}
          </div>
        )}
      </section>
    </div>
  );
}
