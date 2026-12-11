import { useMemo, useState, type FormEvent } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { AuthPanel } from "@/components/app/AuthPanel";
import { EmptyGlassCard } from "@/components/app/EmptyGlassCard";
import { PageIntro } from "@/components/app/PageIntro";
import { PublicLayout } from "@/components/app/PublicLayout";
import { BRAND } from "@/lib/brand";
import {
  buildWhatsAppUrl,
  formatDateBR,
  formatLocalIsoDate,
  getAvailableTimeSlots,
  getInitials,
  isDateAvailableForService,
} from "@/lib/domain";
import { queryKeys, sessionRoleQueryOptions, siteDataQueryOptions, useAuth } from "@/lib/queries";
import { meta } from "@/lib/seo";
import { bookAppointment } from "@/lib/site.functions";
import type { BookingResult } from "@/lib/types";

export const Route = createFileRoute("/agendamento")({
  validateSearch: (search: Record<string, unknown>): { servico?: string } => {
    const raw = search["servico"];
    return typeof raw === "string" && raw ? { servico: raw } : {};
  },
  head: () =>
    meta(
      "Agendamento Online",
      "Escolha sua especialidade, consulte horários livres em tempo real e solicite sua consulta na Psicologia Moderna.",
      "/agendamento",
    ),
  component: AgendamentoPage,
});

function AgendamentoPage() {
  const { servico } = Route.useSearch();
  const queryClient = useQueryClient();
  const { data } = useSuspenseQuery(siteDataQueryOptions());
  const auth = useAuth();

  const roleQuery = useQuery({
    ...sessionRoleQueryOptions(),
    enabled: !auth.loading && Boolean(auth.user),
  });

  const brandName = data.settings.name || BRAND.name;
  const activeServices = useMemo(
    () => data.services.filter((item) => item.active),
    [data.services],
  );

  const todayIso = useMemo(() => formatLocalIsoDate(), []);

  const [step, setStep] = useState<1 | 2>(1);
  const [chosenServiceId, setChosenServiceId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [chosenTime, setChosenTime] = useState<string>("");
  const [nameInput, setNameInput] = useState<string | null>(null);
  const [phone, setPhone] = useState<string>("");
  const [emailInput, setEmailInput] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<BookingResult | null>(null);

  const selectedServiceId = useMemo(() => {
    if (activeServices.length === 0) return "";
    if (chosenServiceId && activeServices.some((s) => s.id === chosenServiceId)) {
      return chosenServiceId;
    }
    if (servico && activeServices.some((s) => s.id === servico)) {
      return servico;
    }
    return activeServices[0]?.id ?? "";
  }, [activeServices, chosenServiceId, servico]);

  const name = nameInput ?? (auth.user ? auth.displayName : "");
  const email = emailInput ?? (auth.user ? auth.email : "");

  const selectedService = activeServices.find((item) => item.id === selectedServiceId);

  const effectiveDays =
    selectedService?.available_days?.trim() || data.settings.available_days || "1,2,3,4,5";

  const dayAvailable = useMemo(
    () =>
      selectedDate
        ? isDateAvailableForService(
            selectedDate,
            selectedService?.available_days,
            data.settings.available_days,
          )
        : false,
    [selectedDate, selectedService?.available_days, data.settings.available_days],
  );

  const availableSlots = useMemo(() => {
    if (!selectedService || !selectedDate) return [];
    return getAvailableTimeSlots({
      date: selectedDate,
      duration: selectedService.duration,
      startHour: data.settings.start_hour,
      endHour: data.settings.end_hour,
      availableDays: effectiveDays,
      appointments: data.appointments,
    });
  }, [
    selectedService,
    selectedDate,
    data.settings.start_hour,
    data.settings.end_hour,
    effectiveDays,
    data.appointments,
  ]);

  const selectedTime = availableSlots.includes(chosenTime) ? chosenTime : "";

  const bookingMutation = useMutation({
    mutationFn: () =>
      bookAppointment({
        data: {
          serviceId: selectedServiceId,
          date: selectedDate,
          time: selectedTime,
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
        },
      }),
    onSuccess: (result) => {
      setConfirmed(result);
      setFormError(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.siteData });
    },
    onError: (err) => {
      setFormError(
        err instanceof Error
          ? err.message
          : "Não foi possível registrar o agendamento. Tente outro horário.",
      );
    },
  });

  const handleAdvanceToReview = (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    if (!selectedService) {
      setFormError("Selecione uma especialidade.");
      return;
    }
    if (!selectedDate || !selectedTime) {
      setFormError("Selecione uma data e um horário disponível.");
      return;
    }
    if (name.trim().length < 2) {
      setFormError("Informe seu nome completo.");
      return;
    }
    if (phone.replace(/\D/g, "").length < 8) {
      setFormError("Informe um telefone ou WhatsApp válido.");
      return;
    }
    if (!email.includes("@")) {
      setFormError("Informe um e-mail válido.");
      return;
    }

    setStep(2);
  };

  const whatsappConfirmUrl =
    confirmed && data.settings.whatsapp
      ? buildWhatsAppUrl(
          data.settings.whatsapp,
          `Olá! Acabei de solicitar um agendamento na ${brandName}:\n• Especialidade: ${confirmed.service_name}\n• Data: ${formatDateBR(confirmed.date)} às ${confirmed.time}\n• Paciente: ${name}`,
        )
      : null;

  const isManager = Boolean(roleQuery.data?.isManager);

  return (
    <PublicLayout brandName={brandName}>
      <PageIntro
        eyebrow="AGENDAMENTO ONLINE"
        title="Solicite sua consulta com praticidade"
        description="A agenda reflete em tempo real o expediente configurado e protege automaticamente contra conflitos de horário."
      />

      <section className="section-block">
        {auth.loading ? (
          <div className="glass-card text-center">
            <p className="m-0 font-display text-sm font-semibold">Carregando sua sessão...</p>
          </div>
        ) : !auth.user ? (
          <AuthPanel
            title="Entre para agendar sua consulta"
            description="A autenticação protege sua reserva e garante a confidencialidade dos seus dados de contato."
            redirectPath={
              servico ? `/agendamento?servico=${encodeURIComponent(servico)}` : "/agendamento"
            }
          />
        ) : (
          <div className="space-y-6">
            {/* Barra de sessão autenticada */}
            <div className="glass-strong flex flex-wrap items-center justify-between gap-4 rounded-[24px] px-5 py-4">
              <div className="flex items-center gap-3">
                <span
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full font-display text-sm font-bold"
                  style={{ background: "var(--bordeaux)", color: "var(--crystal)" }}
                >
                  {getInitials(auth.displayName || auth.email)}
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-bold">{auth.displayName}</span>
                    <span
                      className={`status-badge ${isManager ? "status-confirmado" : "status-pendente"}`}
                    >
                      <ShieldCheck size={12} aria-hidden="true" />
                      <span>{isManager ? "Gestor" : BRAND.vocabulary.clientSingular}</span>
                    </span>
                  </div>
                  <div className="text-xs" style={{ color: "var(--cafe-muted)" }}>
                    {auth.email}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {isManager ? (
                  <Link to="/painel" className="btn-glass py-2 text-xs">
                    <LayoutDashboard size={14} aria-hidden="true" />
                    <span>Abrir painel</span>
                  </Link>
                ) : null}
                <button
                  type="button"
                  className="btn-danger-soft"
                  onClick={() => void auth.signOut()}
                >
                  <LogOut size={14} aria-hidden="true" />
                  <span>Sair</span>
                </button>
              </div>
            </div>

            {activeServices.length === 0 ? (
              <EmptyGlassCard
                icon={<Calendar size={24} />}
                title="Nenhuma especialidade disponível no momento"
                description="O agendamento online ficará disponível assim que o gestor cadastrar e ativar as especialidades no painel administrativo."
                action={
                  isManager ? (
                    <Link to="/painel/servicos" className="btn-primary">
                      Cadastrar especialidades no painel
                    </Link>
                  ) : (
                    <Link to="/contato" className="btn-glass">
                      Ir para Contato
                    </Link>
                  )
                }
              />
            ) : confirmed ? (
              <div className="glass-strong mx-auto max-w-2xl rounded-[30px] p-7 text-center md:p-9">
                <div className="empty-glass-icon mx-auto mb-4" style={{ color: "var(--emerald)" }}>
                  <CheckCircle2 size={28} />
                </div>
                <span className="eyebrow-pill">SOLICITAÇÃO REGISTRADA</span>
                <h2 className="mt-3 mb-2 text-2xl font-bold">Agendamento enviado com sucesso</h2>
                <p className="m-0 text-sm" style={{ color: "var(--cafe-muted)" }}>
                  Seu horário foi reservado com status <strong>{confirmed.status}</strong>.
                </p>

                <div className="glass-tinted mt-6 space-y-2.5 rounded-[22px] p-5 text-left text-sm">
                  <div className="flex justify-between gap-3">
                    <span style={{ color: "var(--cafe-muted)" }}>Especialidade</span>
                    <strong>{confirmed.service_name}</strong>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span style={{ color: "var(--cafe-muted)" }}>Data e horário</span>
                    <strong>
                      {formatDateBR(confirmed.date)} às {confirmed.time}
                    </strong>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span style={{ color: "var(--cafe-muted)" }}>Duração</span>
                    <strong>{confirmed.duration} minutos</strong>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span style={{ color: "var(--cafe-muted)" }}>Paciente</span>
                    <strong>{name}</strong>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  {whatsappConfirmUrl ? (
                    <a
                      href={whatsappConfirmUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary"
                    >
                      <MessageCircle size={16} aria-hidden="true" />
                      <span>Enviar resumo pelo WhatsApp</span>
                    </a>
                  ) : null}
                  <button
                    type="button"
                    className="btn-glass"
                    onClick={() => {
                      setConfirmed(null);
                      setStep(1);
                      setChosenTime("");
                    }}
                  >
                    Fazer outro agendamento
                  </button>
                </div>
              </div>
            ) : (
              <div className="glass-strong rounded-[30px] p-6 md:p-8">
                {/* Indicador das 2 etapas */}
                <div className="mb-6 flex flex-wrap items-center gap-3 border-b border-white/70 pb-4">
                  <span
                    className={`filter-chip ${step === 1 ? "is-active" : ""}`}
                    aria-current={step === 1 ? "step" : undefined}
                  >
                    01 · Escolha o horário
                  </span>
                  <span
                    className={`filter-chip ${step === 2 ? "is-active" : ""}`}
                    aria-current={step === 2 ? "step" : undefined}
                  >
                    02 · Revise e confirme
                  </span>
                </div>

                {step === 1 ? (
                  <form onSubmit={handleAdvanceToReview} className="space-y-6">
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                      <div className="space-y-4">
                        <div>
                          <label htmlFor="booking-service" className="glass-label">
                            {BRAND.vocabulary.serviceSingular}
                          </label>
                          <select
                            id="booking-service"
                            className="glass-select"
                            value={selectedServiceId}
                            onChange={(e) => {
                              setChosenServiceId(e.target.value);
                              setChosenTime("");
                            }}
                            required
                          >
                            {activeServices.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.name} ({item.duration} min)
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label htmlFor="booking-date" className="glass-label">
                            Data da consulta
                          </label>
                          <input
                            id="booking-date"
                            type="date"
                            className="glass-input"
                            min={todayIso}
                            value={selectedDate}
                            onChange={(e) => {
                              setSelectedDate(e.target.value);
                              setChosenTime("");
                            }}
                            required
                          />
                        </div>

                        <div>
                          <span className="glass-label">Horários disponíveis</span>
                          {!dayAvailable ? (
                            <p
                              className="m-0 rounded-2xl border border-white/70 bg-white/55 p-4 text-xs"
                              style={{ color: "var(--cafe-muted)" }}
                            >
                              Não há atendimento configurado para este dia da semana. Selecione
                              outra data no calendário.
                            </p>
                          ) : availableSlots.length === 0 ? (
                            <p
                              className="m-0 rounded-2xl border border-white/70 bg-white/55 p-4 text-xs"
                              style={{ color: "var(--cafe-muted)" }}
                            >
                              Todos os horários desta data estão ocupados ou fora do expediente.
                              Escolha outra data.
                            </p>
                          ) : (
                            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                              {availableSlots.map((slot) => {
                                const isSelected = selectedTime === slot;
                                return (
                                  <button
                                    key={slot}
                                    type="button"
                                    className={`filter-chip justify-center py-2.5 ${isSelected ? "is-active" : ""}`}
                                    onClick={() => setChosenTime(slot)}
                                  >
                                    <Clock size={13} aria-hidden="true" />
                                    <span>{slot}</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <label htmlFor="booking-name" className="glass-label">
                            Nome completo
                          </label>
                          <input
                            id="booking-name"
                            type="text"
                            className="glass-input"
                            value={name}
                            onChange={(e) => setNameInput(e.target.value)}
                            placeholder="Seu nome completo"
                            required
                          />
                        </div>

                        <div>
                          <label htmlFor="booking-phone" className="glass-label">
                            Telefone / WhatsApp
                          </label>
                          <input
                            id="booking-phone"
                            type="tel"
                            className="glass-input"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="(00) 00000-0000"
                            required
                          />
                        </div>

                        <div>
                          <label htmlFor="booking-email" className="glass-label">
                            E-mail
                          </label>
                          <input
                            id="booking-email"
                            type="email"
                            className="glass-input"
                            value={email}
                            onChange={(e) => setEmailInput(e.target.value)}
                            placeholder="seu@email.com"
                            required
                          />
                        </div>
                      </div>
                    </div>

                    {formError ? (
                      <p
                        role="alert"
                        className="m-0 rounded-2xl px-4 py-3 text-sm font-medium"
                        style={{ background: "var(--bordeaux-soft)", color: "var(--bordeaux)" }}
                      >
                        {formError}
                      </p>
                    ) : null}

                    <div className="flex justify-end">
                      <button type="submit" className="btn-primary">
                        <span>Revisar agendamento</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-6">
                    <div className="glass-tinted space-y-3 rounded-[24px] p-6">
                      <h2 className="m-0 text-lg font-bold">Revise os dados antes de confirmar</h2>
                      <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                        <div>
                          <span className="block text-xs" style={{ color: "var(--cafe-soft)" }}>
                            Especialidade
                          </span>
                          <strong>{selectedService?.name}</strong>
                        </div>
                        <div>
                          <span className="block text-xs" style={{ color: "var(--cafe-soft)" }}>
                            Data e horário
                          </span>
                          <strong>
                            {formatDateBR(selectedDate)} às {selectedTime} (
                            {selectedService?.duration} min)
                          </strong>
                        </div>
                        <div>
                          <span className="block text-xs" style={{ color: "var(--cafe-soft)" }}>
                            Paciente
                          </span>
                          <strong>{name}</strong>
                        </div>
                        <div>
                          <span className="block text-xs" style={{ color: "var(--cafe-soft)" }}>
                            Contato
                          </span>
                          <strong>
                            {phone} · {email}
                          </strong>
                        </div>
                      </div>
                    </div>

                    {formError ? (
                      <p
                        role="alert"
                        className="m-0 rounded-2xl px-4 py-3 text-sm font-medium"
                        style={{ background: "var(--bordeaux-soft)", color: "var(--bordeaux)" }}
                      >
                        {formError}
                      </p>
                    ) : null}

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        className="btn-glass"
                        onClick={() => setStep(1)}
                        disabled={bookingMutation.isPending}
                      >
                        <ArrowLeft size={15} aria-hidden="true" />
                        <span>Voltar e alterar</span>
                      </button>

                      <button
                        type="button"
                        className="btn-primary"
                        disabled={bookingMutation.isPending}
                        onClick={() => bookingMutation.mutate()}
                      >
                        <CalendarCheck size={16} aria-hidden="true" />
                        <span>
                          {bookingMutation.isPending
                            ? "Confirmando horário..."
                            : "Confirmar agendamento"}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
