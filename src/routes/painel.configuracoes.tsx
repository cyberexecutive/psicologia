import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { CheckCircle2, Save } from "lucide-react";
import { parseAvailableDays, WEEKDAY_LABELS } from "@/lib/domain";
import { queryKeys, siteDataQueryOptions } from "@/lib/queries";
import { noindexMeta } from "@/lib/seo";
import { saveRecord } from "@/lib/site.functions";
import type { Settings } from "@/lib/types";

export const Route = createFileRoute("/painel/configuracoes")({
  head: () => noindexMeta("Configurações", "/painel/configuracoes"),
  component: PainelConfiguracoesPage,
});

function PainelConfiguracoesPage() {
  const { data } = useSuspenseQuery(siteDataQueryOptions());
  const settingsKey = JSON.stringify(data.settings);

  return (
    <div className="space-y-6">
      <header className="glass-surface rounded-[28px] px-6 py-6">
        <span className="eyebrow-pill">PREFERÊNCIAS DA CLÍNICA</span>
        <h1 className="mt-2.5 mb-1 text-2xl font-bold">Configurações</h1>
        <p className="m-0 text-sm" style={{ color: "var(--cafe-muted)" }}>
          Defina os canais oficiais exibidos na página de Contato, a apresentação institucional e o
          expediente padrão da agenda.
        </p>
      </header>

      <SettingsForm key={settingsKey} initialSettings={data.settings} />
    </div>
  );
}

function SettingsForm({ initialSettings }: { initialSettings: Settings }) {
  const queryClient = useQueryClient();

  const [name, setName] = useState(initialSettings.name);
  const [whatsapp, setWhatsapp] = useState(initialSettings.whatsapp);
  const [phone, setPhone] = useState(initialSettings.phone);
  const [address, setAddress] = useState(initialSettings.address);
  const [instagram, setInstagram] = useState(initialSettings.instagram);
  const [hours, setHours] = useState(initialSettings.hours);
  const [bio, setBio] = useState(initialSettings.bio);
  const [startHour, setStartHour] = useState(initialSettings.start_hour);
  const [endHour, setEndHour] = useState(initialSettings.end_hour);
  const [days, setDays] = useState<number[]>(() =>
    parseAvailableDays(initialSettings.available_days),
  );
  const [savedBanner, setSavedBanner] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const saveMutation = useMutation({
    mutationFn: () =>
      saveRecord({
        data: {
          entity: "settings",
          data: {
            id: 1,
            name,
            whatsapp,
            phone,
            address,
            instagram,
            hours,
            bio,
            start_hour: startHour,
            end_hour: endHour,
            available_days: days
              .slice()
              .sort((a, b) => a - b)
              .join(","),
          },
        },
      }),
    onSuccess: () => {
      setErrorMsg(null);
      setSavedBanner(true);
      void queryClient.invalidateQueries({ queryKey: queryKeys.siteData });
    },
    onError: (err) => {
      setSavedBanner(false);
      setErrorMsg(err instanceof Error ? err.message : "Erro ao salvar configurações.");
    },
  });

  const toggleDay = (day: number) => {
    setDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b),
    );
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSavedBanner(false);
    setErrorMsg(null);
    if (days.length === 0) {
      setErrorMsg("Selecione ao menos um dia de atendimento na semana.");
      return;
    }
    if (endHour <= startHour) {
      setErrorMsg("A hora final do expediente deve ser maior que a hora inicial.");
      return;
    }
    saveMutation.mutate();
  };

  return (
    <form onSubmit={handleSubmit} className="glass-strong space-y-6 rounded-[28px] p-6 md:p-8">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="cfg-name" className="glass-label">
            Nome da marca
          </label>
          <input
            id="cfg-name"
            className="glass-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="cfg-instagram" className="glass-label">
            Instagram
          </label>
          <input
            id="cfg-instagram"
            className="glass-input"
            value={instagram}
            onChange={(e) => setInstagram(e.target.value)}
            placeholder="@perfiloficial"
          />
        </div>

        <div>
          <label htmlFor="cfg-whatsapp" className="glass-label">
            WhatsApp
          </label>
          <input
            id="cfg-whatsapp"
            className="glass-input"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="(00) 00000-0000"
          />
        </div>

        <div>
          <label htmlFor="cfg-phone" className="glass-label">
            Telefone
          </label>
          <input
            id="cfg-phone"
            className="glass-input"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="(00) 0000-0000"
          />
        </div>

        <div className="md:col-span-2">
          <label htmlFor="cfg-address" className="glass-label">
            Endereço completo
          </label>
          <input
            id="cfg-address"
            className="glass-input"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Rua, número, bairro, cidade/UF"
          />
        </div>

        <div className="md:col-span-2">
          <label htmlFor="cfg-hours" className="glass-label">
            Texto de horários de atendimento (página Contato)
          </label>
          <input
            id="cfg-hours"
            className="glass-input"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            placeholder="Ex.: Segunda a sexta, das 08h às 19h"
          />
        </div>

        <div className="md:col-span-2">
          <label htmlFor="cfg-bio" className="glass-label">
            Biografia profissional / apresentação institucional (página Sobre)
          </label>
          <textarea
            id="cfg-bio"
            rows={4}
            className="glass-textarea"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />
        </div>
      </div>

      <div className="border-t border-white/70 pt-5">
        <h2 className="m-0 mb-4 text-base font-bold">Expediente padrão da agenda</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="cfg-start" className="glass-label">
              Hora inicial (0–22h)
            </label>
            <input
              id="cfg-start"
              type="number"
              min={0}
              max={22}
              className="glass-input"
              value={startHour}
              onChange={(e) => setStartHour(Number(e.target.value))}
              required
            />
          </div>
          <div>
            <label htmlFor="cfg-end" className="glass-label">
              Hora final (1–23h)
            </label>
            <input
              id="cfg-end"
              type="number"
              min={1}
              max={23}
              className="glass-input"
              value={endHour}
              onChange={(e) => setEndHour(Number(e.target.value))}
              required
            />
          </div>
        </div>

        <div className="mt-4">
          <span className="glass-label">Dias disponíveis da semana</span>
          <div className="flex flex-wrap gap-2">
            {WEEKDAY_LABELS.map((day) => {
              const active = days.includes(day.value);
              return (
                <button
                  key={day.value}
                  type="button"
                  className={`filter-chip py-1.5 text-xs ${active ? "is-active" : ""}`}
                  onClick={() => toggleDay(day.value)}
                >
                  {day.short}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {errorMsg ? (
        <p
          role="alert"
          className="m-0 rounded-xl px-4 py-3 text-sm font-medium"
          style={{ background: "var(--bordeaux-soft)", color: "var(--bordeaux)" }}
        >
          {errorMsg}
        </p>
      ) : null}

      {savedBanner ? (
        <p
          role="status"
          className="m-0 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium"
          style={{ background: "var(--emerald-soft)", color: "var(--emerald)" }}
        >
          <CheckCircle2 size={16} />
          <span>Configurações salvas com sucesso.</span>
        </p>
      ) : null}

      <div className="flex justify-end">
        <button type="submit" className="btn-primary" disabled={saveMutation.isPending}>
          <Save size={16} aria-hidden="true" />
          <span>{saveMutation.isPending ? "Salvando..." : "Salvar configurações"}</span>
        </button>
      </div>
    </form>
  );
}
