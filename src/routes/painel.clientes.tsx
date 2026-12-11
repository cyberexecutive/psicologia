import { useMemo, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { History, Pencil, Plus, Search, Trash2, Users, X } from "lucide-react";
import { EmptyGlassCard } from "@/components/app/EmptyGlassCard";
import { BRAND } from "@/lib/brand";
import { formatDateBR, formatTimeBR } from "@/lib/domain";
import { queryKeys, siteDataQueryOptions } from "@/lib/queries";
import { noindexMeta } from "@/lib/seo";
import { deleteRecord, saveRecord } from "@/lib/site.functions";
import type { Client } from "@/lib/types";

export const Route = createFileRoute("/painel/clientes")({
  head: () => noindexMeta(BRAND.vocabulary.clients, "/painel/clientes"),
  component: PainelClientesPage,
});

interface ClientFormState {
  id?: string;
  name: string;
  phone: string;
  email: string;
  birth_date: string;
}

function PainelClientesPage() {
  const queryClient = useQueryClient();
  const { data } = useSuspenseQuery(siteDataQueryOptions());

  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [historyClient, setHistoryClient] = useState<Client | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [form, setForm] = useState<ClientFormState>({
    name: "",
    phone: "",
    email: "",
    birth_date: "",
  });

  const serviceMap = useMemo(() => new Map(data.services.map((s) => [s.id, s])), [data.services]);

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data.clients;
    return data.clients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q),
    );
  }, [data.clients, search]);

  const saveMutation = useMutation({
    mutationFn: (payload: ClientFormState) =>
      saveRecord({
        data: {
          entity: "clients",
          data: {
            id: payload.id,
            name: payload.name,
            phone: payload.phone,
            email: payload.email,
            birth_date: payload.birth_date || null,
          },
        },
      }),
    onSuccess: () => {
      setModalOpen(false);
      setErrorMsg(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.siteData });
    },
    onError: (err) => {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao salvar cadastro.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteRecord({ data: { entity: "clients", id } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.siteData });
    },
  });

  const openCreate = () => {
    setErrorMsg(null);
    setForm({ name: "", phone: "", email: "", birth_date: "" });
    setModalOpen(true);
  };

  const openEdit = (client: Client) => {
    setErrorMsg(null);
    setForm({
      id: client.id,
      name: client.name,
      phone: client.phone,
      email: client.email,
      birth_date: client.birth_date ?? "",
    });
    setModalOpen(true);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    saveMutation.mutate(form);
  };

  const clientAppointments = useMemo(() => {
    if (!historyClient) return [];
    return data.appointments
      .filter((a) => a.client_id === historyClient.id)
      .sort((a, b) => `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`));
  }, [data.appointments, historyClient]);

  return (
    <div className="space-y-6">
      <header className="glass-surface flex flex-wrap items-center justify-between gap-4 rounded-[28px] px-6 py-6">
        <div>
          <span className="eyebrow-pill">BASE DE CADASTROS</span>
          <h1 className="mt-2.5 mb-1 text-2xl font-bold">{BRAND.vocabulary.clients}</h1>
          <p className="m-0 text-sm" style={{ color: "var(--cafe-muted)" }}>
            Cadastro completo e histórico individual de atendimentos.
          </p>
        </div>

        <button type="button" className="btn-primary" onClick={openCreate}>
          <Plus size={16} aria-hidden="true" />
          <span>Novo cadastro</span>
        </button>
      </header>

      <div className="glass-surface flex items-center justify-between gap-4 rounded-[24px] p-4">
        <div className="relative w-full max-w-md">
          <Search
            size={15}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2"
            style={{ color: "var(--cafe-soft)" }}
          />
          <input
            type="search"
            className="glass-input pl-9"
            placeholder="Buscar por nome, telefone ou e-mail..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <span className="text-xs font-semibold" style={{ color: "var(--cafe-soft)" }}>
          {filteredClients.length} registro(s)
        </span>
      </div>

      {filteredClients.length === 0 ? (
        <EmptyGlassCard
          icon={<Users size={24} />}
          title="Nenhum cadastro encontrado"
          description="Pacientes cadastrados manualmente ou por meio de agendamentos online aparecerão aqui."
        />
      ) : (
        <div className="glass-table-wrap">
          <table className="glass-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Telefone</th>
                <th>E-mail</th>
                <th>Nascimento</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {filteredClients.map((client) => (
                <tr key={client.id}>
                  <td className="font-semibold">{client.name}</td>
                  <td>{client.phone || "—"}</td>
                  <td>{client.email || "—"}</td>
                  <td>{client.birth_date ? formatDateBR(client.birth_date) : "—"}</td>
                  <td>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        className="btn-glass px-3 py-1.5 text-xs"
                        onClick={() => setHistoryClient(client)}
                      >
                        <History size={13} /> Histórico
                      </button>
                      <button
                        type="button"
                        className="btn-glass px-3 py-1.5 text-xs"
                        onClick={() => openEdit(client)}
                      >
                        <Pencil size={13} /> Editar
                      </button>
                      <button
                        type="button"
                        className="btn-danger-soft px-3 py-1.5 text-xs"
                        onClick={() => deleteMutation.mutate(client.id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal CRUD Cliente */}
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
                {form.id
                  ? "Editar cadastro"
                  : `Novo ${BRAND.vocabulary.clientSingular.toLowerCase()}`}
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
              <div>
                <label htmlFor="cl-name" className="glass-label">
                  Nome completo
                </label>
                <input
                  id="cl-name"
                  className="glass-input"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  required
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="cl-phone" className="glass-label">
                    Telefone / WhatsApp
                  </label>
                  <input
                    id="cl-phone"
                    className="glass-input"
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  />
                </div>
                <div>
                  <label htmlFor="cl-birth" className="glass-label">
                    Data de nascimento
                  </label>
                  <input
                    id="cl-birth"
                    type="date"
                    className="glass-input"
                    value={form.birth_date}
                    onChange={(e) => setForm((p) => ({ ...p, birth_date: e.target.value }))}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="cl-email" className="glass-label">
                  E-mail
                </label>
                <input
                  id="cl-email"
                  type="email"
                  className="glass-input"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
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

      {/* Modal Histórico do Cliente */}
      {historyClient ? (
        <div
          className="glass-modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setHistoryClient(null);
          }}
        >
          <div className="glass-modal-panel" role="dialog" aria-modal="true">
            <div className="glass-modal-header">
              <div>
                <span
                  className="font-display text-xs font-bold uppercase tracking-wider"
                  style={{ color: "var(--bronze)" }}
                >
                  Histórico de atendimentos
                </span>
                <h2 className="m-0 mt-1 text-lg font-bold">{historyClient.name}</h2>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setHistoryClient(null)}
                aria-label="Fechar histórico"
              >
                <X size={17} />
              </button>
            </div>
            <div className="glass-modal-body">
              {clientAppointments.length === 0 ? (
                <p className="m-0 text-sm" style={{ color: "var(--cafe-muted)" }}>
                  Nenhum atendimento vinculado a este cadastro até o momento.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {clientAppointments.map((appt) => (
                    <div
                      key={appt.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/75 bg-white/65 px-4 py-3 text-sm"
                    >
                      <div>
                        <div className="font-semibold">
                          {appt.service_id
                            ? (serviceMap.get(appt.service_id)?.name ?? "Atendimento")
                            : "Atendimento"}
                        </div>
                        <div className="text-xs" style={{ color: "var(--cafe-muted)" }}>
                          {formatDateBR(appt.date)} às {formatTimeBR(appt.time)} ({appt.duration}{" "}
                          min)
                        </div>
                      </div>
                      <span className="status-badge status-pendente">{appt.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="glass-modal-footer">
              <span className="text-xs" style={{ color: "var(--cafe-soft)" }}>
                Total: {clientAppointments.length} atendimento(s)
              </span>
              <button type="button" className="btn-glass" onClick={() => setHistoryClient(null)}>
                Fechar
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
