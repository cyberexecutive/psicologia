import { useMemo, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Ban, Calendar, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { EmptyGlassCard } from "@/components/app/EmptyGlassCard";
import { BRAND } from "@/lib/brand";
import { formatDateBR, formatLocalIsoDate, formatTimeBR, overlaps } from "@/lib/domain";
import { queryKeys, siteDataQueryOptions } from "@/lib/queries";
import { noindexMeta } from "@/lib/seo";
import { deleteRecord, saveRecord } from "@/lib/site.functions";
import type { Appointment, AppointmentStatus } from "@/lib/types";

export const Route = createFileRoute("/painel/agenda")({
  head: () => noindexMeta("Agenda", "/painel/agenda"),
  component: PainelAgendaPage,
});

const STATUS_OPTIONS: AppointmentStatus[] = [
  "Pendente",
  "Confirmado",
  "Concluído",
  "Cancelado",
  "Não compareceu",
  "Bloqueado",
];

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

interface AgendaFormState {
  id?: string;
  client_id: string;
  service_id: string;
  date: string;
  time: string;
  duration: number;
  status: AppointmentStatus;
  notes: string;
}

function PainelAgendaPage() {
  const queryClient = useQueryClient();
  const { data } = useSuspenseQuery(siteDataQueryOptions());

  const today = useMemo(() => formatLocalIsoDate(), []);
  const [viewMode, setViewMode] = useState<"diaria" | "semanal" | "mensal">("semanal");
  const [anchorDate, setAnchorDate] = useState(today);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [form, setForm] = useState<AgendaFormState>({
    client_id: "",
    service_id: "",
    date: today,
    time: "09:00",
    duration: 50,
    status: "Confirmado",
    notes: "",
  });

  const clientMap = useMemo(() => new Map(data.clients.map((c) => [c.id, c])), [data.clients]);
  const serviceMap = useMemo(() => new Map(data.services.map((s) => [s.id, s])), [data.services]);

  const rangeBounds = useMemo(() => {
    const [y = 2026, m = 1, d = 1] = anchorDate.split("-").map(Number);
    const base = new Date(y, m - 1, d);
    if (viewMode === "diaria") {
      return { start: anchorDate, end: anchorDate };
    }
    if (viewMode === "semanal") {
      const start = new Date(base);
      start.setDate(base.getDate() - base.getDay());
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      return { start: formatLocalIsoDate(start), end: formatLocalIsoDate(end) };
    }
    const start = new Date(base.getFullYear(), base.getMonth(), 1);
    const end = new Date(base.getFullYear(), base.getMonth() + 1, 0);
    return { start: formatLocalIsoDate(start), end: formatLocalIsoDate(end) };
  }, [anchorDate, viewMode]);

  const visibleAppointments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.appointments
      .filter((item) => {
        if (item.date < rangeBounds.start || item.date > rangeBounds.end) {
          return false;
        }
        if (!q) return true;
        const clientName = (
          item.client_id ? clientMap.get(item.client_id)?.name : ""
        )?.toLowerCase();
        const serviceName = (
          item.service_id ? serviceMap.get(item.service_id)?.name : ""
        )?.toLowerCase();
        return (
          Boolean(clientName?.includes(q)) ||
          Boolean(serviceName?.includes(q)) ||
          item.status.toLowerCase().includes(q) ||
          (item.notes ?? "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));
  }, [data.appointments, rangeBounds, search, clientMap, serviceMap]);

  const saveMutation = useMutation({
    mutationFn: (payload: AgendaFormState) =>
      saveRecord({
        data: {
          entity: "appointments",
          data: {
            id: payload.id,
            client_id:
              payload.status === "Bloqueado" || !payload.client_id ? null : payload.client_id,
            service_id:
              payload.status === "Bloqueado" || !payload.service_id ? null : payload.service_id,
            date: payload.date,
            time: payload.time,
            duration: payload.duration,
            status: payload.status,
            notes: payload.notes,
          },
        },
      }),
    onSuccess: () => {
      setModalOpen(false);
      setErrorMsg(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.siteData });
    },
    onError: (err) => {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao salvar agenda.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteRecord({ data: { entity: "appointments", id } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.siteData });
    },
  });

  const openNewAppointment = (asBlock = false) => {
    const firstService = data.services[0];
    setErrorMsg(null);
    setForm({
      client_id: "",
      service_id: asBlock ? "" : (firstService?.id ?? ""),
      date: anchorDate,
      time: `${String(data.settings.start_hour).padStart(2, "0")}:00`,
      duration: asBlock ? 60 : (firstService?.duration ?? 50),
      status: asBlock ? "Bloqueado" : "Confirmado",
      notes: "",
    });
    setModalOpen(true);
  };

  const openEdit = (appt: Appointment) => {
    setErrorMsg(null);
    setForm({
      id: appt.id,
      client_id: appt.client_id ?? "",
      service_id: appt.service_id ?? "",
      date: appt.date,
      time: formatTimeBR(appt.time),
      duration: appt.duration,
      status: appt.status,
      notes: appt.notes ?? "",
    });
    setModalOpen(true);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);
    if (
      overlaps(data.appointments, {
        id: form.id,
        date: form.date,
        time: form.time,
        duration: form.duration,
        status: form.status,
      })
    ) {
      setErrorMsg(
        "Conflito de horário: já existe outro atendimento ou bloqueio ativo nesse intervalo.",
      );
      return;
    }
    saveMutation.mutate(form);
  };

  return (
    <div className="space-y-6">
      <header className="glass-surface flex flex-wrap items-center justify-between gap-4 rounded-[28px] px-6 py-6">
        <div>
          <span className="eyebrow-pill">CONTROLE DE HORÁRIOS</span>
          <h1 className="mt-2.5 mb-1 text-2xl font-bold">Agenda</h1>
          <p className="m-0 text-sm" style={{ color: "var(--cafe-muted)" }}>
            Gerencie consultas, status e bloqueios de horário com proteção anti-sobreposição.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button type="button" className="btn-glass" onClick={() => openNewAppointment(true)}>
            <Ban size={15} aria-hidden="true" />
            <span>Bloquear horário</span>
          </button>
          <button type="button" className="btn-primary" onClick={() => openNewAppointment(false)}>
            <Plus size={16} aria-hidden="true" />
            <span>Novo agendamento</span>
          </button>
        </div>
      </header>

      {/* Controles de visão, data e busca */}
      <section className="glass-surface flex flex-wrap items-center justify-between gap-4 rounded-[24px] p-4">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "diaria", label: "Diária" },
              { id: "semanal", label: "Semanal" },
              { id: "mensal", label: "Mensal" },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              className={`filter-chip ${viewMode === mode.id ? "is-active" : ""}`}
              onClick={() => setViewMode(mode.id)}
            >
              {mode.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="date"
            aria-label="Filtrar data de referência"
            className="glass-input w-auto"
            value={anchorDate}
            onChange={(e) => setAnchorDate(e.target.value)}
          />
          <div className="relative w-64">
            <Search
              size={15}
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2"
              style={{ color: "var(--cafe-soft)" }}
            />
            <input
              type="search"
              className="glass-input pl-9"
              placeholder="Buscar paciente ou status..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </section>

      <div className="text-xs font-semibold" style={{ color: "var(--cafe-soft)" }}>
        Período exibido: {formatDateBR(rangeBounds.start)} até {formatDateBR(rangeBounds.end)} (
        {visibleAppointments.length} registro(s))
      </div>

      {visibleAppointments.length === 0 ? (
        <EmptyGlassCard
          icon={<Calendar size={24} />}
          title="Nenhum registro neste período"
          description="Use os botões acima para agendar uma consulta ou bloquear horários indisponíveis."
        />
      ) : (
        <div className="glass-table-wrap">
          <table className="glass-table">
            <thead>
              <tr>
                <th>Data</th>
                <th>Horário</th>
                <th>{BRAND.vocabulary.clientSingular}</th>
                <th>Especialidade</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {visibleAppointments.map((appt) => {
                const client = appt.client_id ? clientMap.get(appt.client_id) : undefined;
                const service = appt.service_id ? serviceMap.get(appt.service_id) : undefined;
                return (
                  <tr key={appt.id}>
                    <td className="font-semibold">{formatDateBR(appt.date)}</td>
                    <td>
                      {formatTimeBR(appt.time)} ({appt.duration} min)
                    </td>
                    <td>
                      {appt.status === "Bloqueado"
                        ? appt.notes || "Horário bloqueado"
                        : (client?.name ?? "Não vinculado")}
                    </td>
                    <td>
                      {appt.status === "Bloqueado" ? "—" : (service?.name ?? "Não informada")}
                    </td>
                    <td>
                      <span className={`status-badge ${statusClass(appt.status)}`}>
                        {appt.status}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          className="btn-glass px-3 py-1.5 text-xs"
                          onClick={() => openEdit(appt)}
                        >
                          <Pencil size={13} /> Editar
                        </button>
                        <button
                          type="button"
                          className="btn-danger-soft px-3 py-1.5 text-xs"
                          onClick={() => deleteMutation.mutate(appt.id)}
                          disabled={deleteMutation.isPending}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen ? (
        <div
          className="glass-modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="glass-modal-panel" role="dialog" aria-modal="true">
            <div className="glass-modal-header">
              <h2 className="m-0 text-lg font-bold">
                {form.id ? "Editar registro da agenda" : "Novo registro na agenda"}
              </h2>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setModalOpen(false)}
                aria-label="Fechar"
              >
                <X size={17} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="glass-modal-body">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="ag-status" className="glass-label">
                    Status
                  </label>
                  <select
                    id="ag-status"
                    className="glass-select"
                    value={form.status}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        status: e.target.value as AppointmentStatus,
                      }))
                    }
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="ag-date" className="glass-label">
                    Data
                  </label>
                  <input
                    id="ag-date"
                    type="date"
                    className="glass-input"
                    value={form.date}
                    onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="ag-time" className="glass-label">
                    Horário
                  </label>
                  <input
                    id="ag-time"
                    type="time"
                    className="glass-input"
                    value={form.time}
                    onChange={(e) => setForm((p) => ({ ...p, time: e.target.value }))}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="ag-duration" className="glass-label">
                    Duração (min)
                  </label>
                  <input
                    id="ag-duration"
                    type="number"
                    min={15}
                    max={480}
                    className="glass-input"
                    value={form.duration}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, duration: Number(e.target.value) || 50 }))
                    }
                    required
                  />
                </div>

                {form.status !== "Bloqueado" ? (
                  <>
                    <div>
                      <label htmlFor="ag-client" className="glass-label">
                        {BRAND.vocabulary.clientSingular}
                      </label>
                      <select
                        id="ag-client"
                        className="glass-select"
                        value={form.client_id}
                        onChange={(e) => setForm((p) => ({ ...p, client_id: e.target.value }))}
                      >
                        <option value="">Selecionar...</option>
                        {data.clients.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="ag-service" className="glass-label">
                        {BRAND.vocabulary.serviceSingular}
                      </label>
                      <select
                        id="ag-service"
                        className="glass-select"
                        value={form.service_id}
                        onChange={(e) => {
                          const svc = serviceMap.get(e.target.value);
                          setForm((p) => ({
                            ...p,
                            service_id: e.target.value,
                            duration: svc ? svc.duration : p.duration,
                          }));
                        }}
                      >
                        <option value="">Selecionar...</option>
                        {data.services.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} ({s.duration} min)
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                ) : null}
              </div>

              <div>
                <label htmlFor="ag-notes" className="glass-label">
                  Observação / Motivo do bloqueio
                </label>
                <textarea
                  id="ag-notes"
                  rows={2}
                  className="glass-textarea"
                  value={form.notes}
                  onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                />
              </div>

              {errorMsg ? (
                <p
                  role="alert"
                  className="m-0 rounded-xl px-3.5 py-2.5 text-xs font-medium"
                  style={{ background: "var(--bordeaux-soft)", color: "var(--bordeaux)" }}
                >
                  {errorMsg}
                </p>
              ) : null}

              <div className="flex justify-end gap-2.5 pt-2">
                <button type="button" className="btn-glass" onClick={() => setModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn-primary" disabled={saveMutation.isPending}>
                  {saveMutation.isPending ? "Salvando..." : "Salvar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
