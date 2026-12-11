import { useMemo, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Pencil, Plus, Trash2, Wallet, X } from "lucide-react";
import { EmptyGlassCard } from "@/components/app/EmptyGlassCard";
import { formatCurrency, formatDateBR, formatLocalIsoDate } from "@/lib/domain";
import { queryKeys, siteDataQueryOptions } from "@/lib/queries";
import { noindexMeta } from "@/lib/seo";
import { deleteRecord, saveRecord } from "@/lib/site.functions";
import type { Finance, FinanceStatus, FinanceType } from "@/lib/types";

export const Route = createFileRoute("/painel/financeiro")({
  head: () => noindexMeta("Financeiro", "/painel/financeiro"),
  component: PainelFinanceiroPage,
});

interface FinanceFormState {
  id?: string;
  description: string;
  category: string;
  type: FinanceType;
  amount: number;
  date: string;
  status: FinanceStatus;
  method: string;
}

function PainelFinanceiroPage() {
  const queryClient = useQueryClient();
  const { data } = useSuspenseQuery(siteDataQueryOptions());

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [form, setForm] = useState<FinanceFormState>({
    description: "",
    category: "",
    type: "Receita",
    amount: 0,
    date: formatLocalIsoDate(),
    status: "Pago",
    method: "",
  });

  const filtered = useMemo(() => {
    return data.finances.filter((item) => {
      if (fromDate && item.date < fromDate) return false;
      if (toDate && item.date > toDate) return false;
      return true;
    });
  }, [data.finances, fromDate, toDate]);

  const receitas = filtered
    .filter((f) => f.type === "Receita")
    .reduce((sum, f) => sum + Number(f.amount || 0), 0);
  const despesas = filtered
    .filter((f) => f.type === "Despesa")
    .reduce((sum, f) => sum + Number(f.amount || 0), 0);
  const resultado = receitas - despesas;

  const saveMutation = useMutation({
    mutationFn: (payload: FinanceFormState) =>
      saveRecord({
        data: {
          entity: "finances",
          data: payload,
        },
      }),
    onSuccess: () => {
      setModalOpen(false);
      setErrorMsg(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.siteData });
    },
    onError: (err) => {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao salvar lançamento.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteRecord({ data: { entity: "finances", id } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.siteData });
    },
  });

  const openCreate = () => {
    setErrorMsg(null);
    setForm({
      description: "",
      category: "",
      type: "Receita",
      amount: 0,
      date: formatLocalIsoDate(),
      status: "Pago",
      method: "",
    });
    setModalOpen(true);
  };

  const openEdit = (item: Finance) => {
    setErrorMsg(null);
    setForm({
      id: item.id,
      description: item.description,
      category: item.category,
      type: item.type,
      amount: Number(item.amount),
      date: item.date,
      status: item.status,
      method: item.method,
    });
    setModalOpen(true);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    saveMutation.mutate(form);
  };

  return (
    <div className="space-y-6">
      <header className="glass-surface flex flex-wrap items-center justify-between gap-4 rounded-[28px] px-6 py-6">
        <div>
          <span className="eyebrow-pill">CONTROLE DE CAIXA</span>
          <h1 className="mt-2.5 mb-1 text-2xl font-bold">Financeiro</h1>
          <p className="m-0 text-sm" style={{ color: "var(--cafe-muted)" }}>
            Registre receitas e despesas reais com filtragem por período.
          </p>
        </div>

        <button type="button" className="btn-primary" onClick={openCreate}>
          <Plus size={16} aria-hidden="true" />
          <span>Novo lançamento</span>
        </button>
      </header>

      {/* 3 KPIs */}
      <section className="kpi-grid-3">
        <div className="kpi-card">
          <span className="glass-label">Receitas</span>
          <div className="kpi-value" style={{ color: "var(--emerald)" }}>
            {formatCurrency(receitas)}
          </div>
        </div>
        <div className="kpi-card">
          <span className="glass-label">Despesas</span>
          <div className="kpi-value" style={{ color: "var(--bordeaux)" }}>
            {formatCurrency(despesas)}
          </div>
        </div>
        <div className="kpi-card">
          <span className="glass-label">Resultado</span>
          <div
            className="kpi-value"
            style={{ color: resultado >= 0 ? "var(--emerald)" : "var(--bordeaux)" }}
          >
            {formatCurrency(resultado)}
          </div>
        </div>
      </section>

      {/* Filtro por intervalo de datas */}
      <section className="glass-surface flex flex-wrap items-end gap-4 rounded-[24px] p-4">
        <div>
          <label htmlFor="fin-from" className="glass-label">
            De
          </label>
          <input
            id="fin-from"
            type="date"
            className="glass-input w-auto"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="fin-to" className="glass-label">
            Até
          </label>
          <input
            id="fin-to"
            type="date"
            className="glass-input w-auto"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
        </div>
        {fromDate || toDate ? (
          <button
            type="button"
            className="btn-glass py-2.5 text-xs"
            onClick={() => {
              setFromDate("");
              setToDate("");
            }}
          >
            Limpar período
          </button>
        ) : null}
      </section>

      {filtered.length === 0 ? (
        <EmptyGlassCard
          icon={<Wallet size={24} />}
          title="Nenhum lançamento encontrado"
          description="Adicione receitas ou despesas reais para acompanhar o fluxo financeiro da clínica."
        />
      ) : (
        <div className="glass-table-wrap">
          <table className="glass-table">
            <thead>
              <tr>
                <th>Data</th>
                <th>Descrição</th>
                <th>Categoria</th>
                <th>Tipo</th>
                <th>Pagamento</th>
                <th>Valor</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td>{formatDateBR(item.date)}</td>
                  <td className="font-semibold">{item.description}</td>
                  <td>{item.category || "—"}</td>
                  <td>
                    <span
                      className={`status-badge ${item.type === "Receita" ? "status-confirmado" : "status-despesa"}`}
                    >
                      {item.type}
                    </span>
                  </td>
                  <td>{item.method || "—"}</td>
                  <td className="font-semibold">{formatCurrency(Number(item.amount))}</td>
                  <td>
                    <span
                      className={`status-badge ${item.status === "Pago" ? "status-pago" : "status-pendente"}`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        className="btn-glass px-3 py-1.5 text-xs"
                        onClick={() => openEdit(item)}
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        className="btn-danger-soft px-3 py-1.5 text-xs"
                        onClick={() => deleteMutation.mutate(item.id)}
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
                {form.id ? "Editar lançamento" : "Novo lançamento financeiro"}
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
                <label htmlFor="fn-desc" className="glass-label">
                  Descrição
                </label>
                <input
                  id="fn-desc"
                  className="glass-input"
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="fn-type" className="glass-label">
                    Tipo
                  </label>
                  <select
                    id="fn-type"
                    className="glass-select"
                    value={form.type}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, type: e.target.value as FinanceType }))
                    }
                  >
                    <option value="Receita">Receita</option>
                    <option value="Despesa">Despesa</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="fn-amount" className="glass-label">
                    Valor (R$)
                  </label>
                  <input
                    id="fn-amount"
                    type="number"
                    min={0}
                    step="0.01"
                    className="glass-input"
                    value={form.amount}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, amount: Number(e.target.value) || 0 }))
                    }
                    required
                  />
                </div>
                <div>
                  <label htmlFor="fn-date" className="glass-label">
                    Data
                  </label>
                  <input
                    id="fn-date"
                    type="date"
                    className="glass-input"
                    value={form.date}
                    onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="fn-status" className="glass-label">
                    Status
                  </label>
                  <select
                    id="fn-status"
                    className="glass-select"
                    value={form.status}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, status: e.target.value as FinanceStatus }))
                    }
                  >
                    <option value="Pago">Pago</option>
                    <option value="Pendente">Pendente</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="fn-cat" className="glass-label">
                    Categoria
                  </label>
                  <input
                    id="fn-cat"
                    className="glass-input"
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  />
                </div>
                <div>
                  <label htmlFor="fn-method" className="glass-label">
                    Forma de pagamento
                  </label>
                  <input
                    id="fn-method"
                    className="glass-input"
                    value={form.method}
                    onChange={(e) => setForm((p) => ({ ...p, method: e.target.value }))}
                    placeholder="Pix, Cartão, Transferência..."
                  />
                </div>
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
