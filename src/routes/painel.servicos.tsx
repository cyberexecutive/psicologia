import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { BriefcaseMedical, Clock, Pencil, Plus, Trash2, X } from "lucide-react";
import { EmptyGlassCard } from "@/components/app/EmptyGlassCard";
import { BRAND } from "@/lib/brand";
import { formatCurrency, parseAvailableDays, WEEKDAY_LABELS } from "@/lib/domain";
import { queryKeys, siteDataQueryOptions } from "@/lib/queries";
import { noindexMeta } from "@/lib/seo";
import { deleteRecord, saveRecord } from "@/lib/site.functions";
import type { Service } from "@/lib/types";

export const Route = createFileRoute("/painel/servicos")({
  head: () => noindexMeta(BRAND.vocabulary.services, "/painel/servicos"),
  component: PainelServicosPage,
});

interface ServiceFormState {
  id?: string;
  name: string;
  description: string;
  duration: number;
  price: number;
  active: boolean;
  audience: string;
  days: number[];
}

function PainelServicosPage() {
  const queryClient = useQueryClient();
  const { data } = useSuspenseQuery(siteDataQueryOptions());

  const [modalOpen, setModalOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [form, setForm] = useState<ServiceFormState>({
    name: "",
    description: "",
    duration: 50,
    price: 0,
    active: true,
    audience: "",
    days: [1, 2, 3, 4, 5],
  });

  const saveMutation = useMutation({
    mutationFn: (payload: ServiceFormState) =>
      saveRecord({
        data: {
          entity: "services",
          data: {
            id: payload.id,
            name: payload.name,
            description: payload.description,
            duration: payload.duration,
            price: payload.price,
            active: payload.active,
            audience: payload.audience,
            available_days:
              payload.days.length > 0
                ? payload.days
                    .slice()
                    .sort((a, b) => a - b)
                    .join(",")
                : "1,2,3,4,5",
          },
        },
      }),
    onSuccess: () => {
      setModalOpen(false);
      setErrorMsg(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.siteData });
    },
    onError: (err) => {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao salvar especialidade.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteRecord({ data: { entity: "services", id } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.siteData });
    },
  });

  const openCreate = () => {
    setErrorMsg(null);
    setForm({
      name: "",
      description: "",
      duration: 50,
      price: 0,
      active: true,
      audience: "",
      days: parseAvailableDays(data.settings.available_days),
    });
    setModalOpen(true);
  };

  const openEdit = (svc: Service) => {
    setErrorMsg(null);
    setForm({
      id: svc.id,
      name: svc.name,
      description: svc.description,
      duration: svc.duration,
      price: Number(svc.price),
      active: svc.active,
      audience: svc.audience,
      days: parseAvailableDays(svc.available_days),
    });
    setModalOpen(true);
  };

  const toggleDay = (day: number) => {
    setForm((prev) => {
      const exists = prev.days.includes(day);
      const next = exists
        ? prev.days.filter((d) => d !== day)
        : [...prev.days, day].sort((a, b) => a - b);
      return { ...prev, days: next };
    });
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (form.days.length === 0) {
      setErrorMsg("Selecione pelo menos um dia da semana disponível.");
      return;
    }
    saveMutation.mutate(form);
  };

  return (
    <div className="space-y-6">
      <header className="glass-surface flex flex-wrap items-center justify-between gap-4 rounded-[28px] px-6 py-6">
        <div>
          <span className="eyebrow-pill">CATÁLOGO CLÍNICO</span>
          <h1 className="mt-2.5 mb-1 text-2xl font-bold">{BRAND.vocabulary.services}</h1>
          <p className="m-0 text-sm" style={{ color: "var(--cafe-muted)" }}>
            Cadastre as especialidades exibidas no site público e disponíveis para agendamento.
          </p>
        </div>

        <button type="button" className="btn-primary" onClick={openCreate}>
          <Plus size={16} aria-hidden="true" />
          <span>Nova especialidade</span>
        </button>
      </header>

      {data.services.length === 0 ? (
        <EmptyGlassCard
          icon={<BriefcaseMedical size={24} />}
          title="Nenhuma especialidade cadastrada"
          description="Cadastre sua primeira especialidade para ativar a exibição pública e o agendamento online."
          action={
            <button type="button" className="btn-primary" onClick={openCreate}>
              <Plus size={15} /> Cadastrar especialidade
            </button>
          }
        />
      ) : (
        <div className="cards-grid-3">
          {data.services.map((service) => (
            <article key={service.id} className="glass-card flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`status-badge ${service.active ? "status-confirmado" : "status-rascunho"}`}
                  >
                    {service.active ? "Ativa" : "Inativa"}
                  </span>
                  <span className="status-badge status-pendente">
                    <Clock size={12} /> {service.duration} min
                  </span>
                </div>

                <h2 className="m-0 text-lg font-bold">{service.name}</h2>

                {service.description ? (
                  <p className="m-0 text-sm" style={{ color: "var(--cafe-muted)" }}>
                    {service.description}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span style={{ color: "var(--cafe-soft)" }}>
                    {service.audience || "Público geral"}
                  </span>
                  <strong className="font-display text-sm">
                    {formatCurrency(Number(service.price))}
                  </strong>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-white/65 pt-3">
                <button
                  type="button"
                  className="btn-glass px-3 py-1.5 text-xs"
                  onClick={() => openEdit(service)}
                >
                  <Pencil size={13} /> Editar
                </button>
                <button
                  type="button"
                  className="btn-danger-soft px-3 py-1.5 text-xs"
                  onClick={() => deleteMutation.mutate(service.id)}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </article>
          ))}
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
                {form.id ? "Editar especialidade" : "Nova especialidade"}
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
                <label htmlFor="sv-name" className="glass-label">
                  Nome
                </label>
                <input
                  id="sv-name"
                  className="glass-input"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  required
                />
              </div>

              <div>
                <label htmlFor="sv-desc" className="glass-label">
                  Descrição
                </label>
                <textarea
                  id="sv-desc"
                  rows={3}
                  className="glass-textarea"
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="sv-dur" className="glass-label">
                    Duração (min)
                  </label>
                  <input
                    id="sv-dur"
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
                <div>
                  <label htmlFor="sv-price" className="glass-label">
                    Valor (R$)
                  </label>
                  <input
                    id="sv-price"
                    type="number"
                    min={0}
                    step="0.01"
                    className="glass-input"
                    value={form.price}
                    onChange={(e) => setForm((p) => ({ ...p, price: Number(e.target.value) || 0 }))}
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="sv-audience" className="glass-label">
                  Público atendido
                </label>
                <input
                  id="sv-audience"
                  className="glass-input"
                  value={form.audience}
                  onChange={(e) => setForm((p) => ({ ...p, audience: e.target.value }))}
                  placeholder="Ex.: Adultos, Adolescentes, Casais"
                />
              </div>

              <div>
                <span className="glass-label">Dias disponíveis</span>
                <div className="flex flex-wrap gap-2">
                  {WEEKDAY_LABELS.map((day) => {
                    const checked = form.days.includes(day.value);
                    return (
                      <button
                        key={day.value}
                        type="button"
                        className={`filter-chip py-1.5 text-xs ${checked ? "is-active" : ""}`}
                        onClick={() => toggleDay(day.value)}
                      >
                        {day.short}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm((p) => ({ ...p, active: e.target.checked }))}
                />
                <span>Especialidade ativa e visível no agendamento público</span>
              </label>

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
