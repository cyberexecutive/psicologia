import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ClipboardList, Search } from "lucide-react";
import { EmptyGlassCard } from "@/components/app/EmptyGlassCard";
import { BRAND } from "@/lib/brand";
import { CHART_PALETTE, formatCurrency, formatDateBR, formatTimeBR } from "@/lib/domain";
import { siteDataQueryOptions } from "@/lib/queries";
import { noindexMeta } from "@/lib/seo";
import type { AppointmentStatus } from "@/lib/types";

export const Route = createFileRoute("/painel/atendimentos")({
  head: () => noindexMeta("Atendimentos", "/painel/atendimentos"),
  component: PainelAtendimentosPage,
});

function statusClass(status: AppointmentStatus): string {
  switch (status) {
    case "Confirmado":
      return "status-confirmado";
    case "Concluído":
      return "status-concluido";
    case "Cancelado":
      return "status-cancelado";
    case "Não compareceu":
      return "status-nao-compareceu";
    case "Bloqueado":
      return "status-bloqueado";
    default:
      return "status-pendente";
  }
}

function PainelAtendimentosPage() {
  const { data } = useSuspenseQuery(siteDataQueryOptions());
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [tab, setTab] = useState<"todos" | "concluidos" | "proximos">("todos");
  const [search, setSearch] = useState("");

  const clientMap = useMemo(() => new Map(data.clients.map((c) => [c.id, c])), [data.clients]);
  const serviceMap = useMemo(() => new Map(data.services.map((s) => [s.id, s])), [data.services]);

  const nonBlocked = useMemo(
    () => data.appointments.filter((a) => a.status !== "Bloqueado"),
    [data.appointments],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return nonBlocked.filter((appt) => {
      if (selectedServiceId && appt.service_id !== selectedServiceId) return false;
      if (tab === "concluidos" && appt.status !== "Concluído") return false;
      if (tab === "proximos" && appt.status !== "Pendente" && appt.status !== "Confirmado") {
        return false;
      }

      if (!q) return true;
      const clientName = (appt.client_id ? clientMap.get(appt.client_id)?.name : "")?.toLowerCase();
      const serviceName = (
        appt.service_id ? serviceMap.get(appt.service_id)?.name : ""
      )?.toLowerCase();
      const dateBr = formatDateBR(appt.date).toLowerCase();
      return (
        Boolean(clientName?.includes(q)) ||
        Boolean(serviceName?.includes(q)) ||
        appt.status.toLowerCase().includes(q) ||
        appt.date.includes(q) ||
        dateBr.includes(q)
      );
    });
  }, [nonBlocked, selectedServiceId, tab, search, clientMap, serviceMap]);

  const completedCount = filtered.filter((a) => a.status === "Concluído").length;
  const realizedValue = filtered.reduce((sum, appt) => {
    if (appt.status === "Cancelado" || appt.status === "Não compareceu") {
      return sum;
    }
    const price = appt.service_id ? Number(serviceMap.get(appt.service_id)?.price ?? 0) : 0;
    return sum + price;
  }, 0);
  const avgTicket = filtered.length > 0 ? realizedValue / filtered.length : 0;

  return (
    <div className="space-y-6">
      <header className="glass-surface rounded-[28px] px-6 py-6">
        <span className="eyebrow-pill">HISTÓRICO CLÍNICO</span>
        <h1 className="mt-2.5 mb-1 text-2xl font-bold">Atendimentos</h1>
        <p className="m-0 text-sm" style={{ color: "var(--cafe-muted)" }}>
          Consulte todos os atendimentos realizados, próximos horários e faturamento por
          especialidade.
        </p>
      </header>

      {/* 4 KPIs */}
      <section className="kpi-grid-4">
        <div className="kpi-card">
          <span className="glass-label">Total exibido</span>
          <div className="kpi-value">{filtered.length}</div>
        </div>
        <div className="kpi-card">
          <span className="glass-label">Concluídos</span>
          <div className="kpi-value" style={{ color: "var(--emerald)" }}>
            {completedCount}
          </div>
        </div>
        <div className="kpi-card">
          <span className="glass-label">Valor realizado</span>
          <div className="kpi-value">{formatCurrency(realizedValue)}</div>
        </div>
        <div className="kpi-card">
          <span className="glass-label">Ticket médio</span>
          <div className="kpi-value">{formatCurrency(avgTicket)}</div>
        </div>
      </section>

      {/* Filtros: Especialidade, Abas e Busca */}
      <section className="glass-surface space-y-4 rounded-[24px] p-5">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={`filter-chip ${selectedServiceId === null ? "is-active" : ""}`}
            onClick={() => setSelectedServiceId(null)}
          >
            Todos os tipos ({nonBlocked.length})
          </button>
          {data.services.map((service, index) => {
            const count = nonBlocked.filter((a) => a.service_id === service.id).length;
            const active = selectedServiceId === service.id;
            return (
              <button
                key={service.id}
                type="button"
                className={`filter-chip ${active ? "is-active" : ""}`}
                onClick={() => setSelectedServiceId(active ? null : service.id)}
              >
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{
                    background: active
                      ? "var(--crystal)"
                      : CHART_PALETTE[index % CHART_PALETTE.length],
                  }}
                />
                <span>{service.name}</span>
                <span className="opacity-80">({count})</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "todos", label: "Todos" },
                { id: "concluidos", label: "Concluídos" },
                { id: "proximos", label: "Próximos" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                className={`filter-chip ${tab === item.id ? "is-active" : ""}`}
                onClick={() => setTab(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-80">
            <Search
              size={16}
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2"
              style={{ color: "var(--cafe-soft)" }}
            />
            <input
              type="search"
              className="glass-input pl-10"
              placeholder="Buscar por paciente, especialidade, status ou data..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* Tabela completa */}
      {filtered.length === 0 ? (
        <EmptyGlassCard
          icon={<ClipboardList size={24} />}
          title="Nenhum atendimento encontrado"
          description="Não há registros correspondentes aos filtros aplicados no momento."
        />
      ) : (
        <div className="glass-table-wrap">
          <table className="glass-table">
            <thead>
              <tr>
                <th>{BRAND.vocabulary.clientSingular}</th>
                <th>Tipo de atendimento</th>
                <th>Data e horário</th>
                <th>Valor</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((appt) => {
                const client = appt.client_id ? clientMap.get(appt.client_id) : undefined;
                const service = appt.service_id ? serviceMap.get(appt.service_id) : undefined;
                return (
                  <tr key={appt.id}>
                    <td className="font-semibold">{client?.name ?? "Não vinculado"}</td>
                    <td>{service?.name ?? "Atendimento avulso"}</td>
                    <td>
                      {formatDateBR(appt.date)} · {formatTimeBR(appt.time)} ({appt.duration} min)
                    </td>
                    <td className="font-semibold">{formatCurrency(Number(service?.price ?? 0))}</td>
                    <td>
                      <span className={`status-badge ${statusClass(appt.status)}`}>
                        {appt.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
