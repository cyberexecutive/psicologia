import { Link, createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { AtSign, CalendarCheck, Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { EmptyGlassCard } from "@/components/app/EmptyGlassCard";
import { PageIntro } from "@/components/app/PageIntro";
import { PublicLayout } from "@/components/app/PublicLayout";
import { BRAND } from "@/lib/brand";
import { buildInstagramUrl, buildMapsUrl, buildWhatsAppUrl } from "@/lib/domain";
import { siteDataQueryOptions } from "@/lib/queries";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/contato")({
  head: () =>
    meta(
      "Contato",
      "Canais oficiais de contato, horários e agendamento online da Psicologia Moderna.",
      "/contato",
    ),
  component: ContatoPage,
});

function ContatoPage() {
  const { data } = useSuspenseQuery(siteDataQueryOptions());
  const { settings } = data;
  const brandName = settings.name || BRAND.name;

  const whatsappUrl = buildWhatsAppUrl(settings.whatsapp);
  const mapsUrl = buildMapsUrl(settings.address);
  const instagramUrl = buildInstagramUrl(settings.instagram);

  const channels = [
    settings.whatsapp.trim()
      ? {
          id: "whatsapp",
          label: "WhatsApp",
          value: settings.whatsapp.trim(),
          href: whatsappUrl,
          external: true,
          icon: MessageCircle,
        }
      : null,
    settings.phone.trim()
      ? {
          id: "phone",
          label: "Telefone",
          value: settings.phone.trim(),
          href: `tel:${settings.phone.replace(/[^\d+]/g, "")}`,
          external: false,
          icon: Phone,
        }
      : null,
    settings.address.trim()
      ? {
          id: "address",
          label: "Endereço",
          value: settings.address.trim(),
          href: mapsUrl,
          external: true,
          icon: MapPin,
        }
      : null,
    settings.hours.trim()
      ? {
          id: "hours",
          label: "Horários de atendimento",
          value: settings.hours.trim(),
          href: null,
          external: false,
          icon: Clock,
        }
      : null,
    settings.instagram.trim()
      ? {
          id: "instagram",
          label: "Instagram",
          value: settings.instagram.trim(),
          href: instagramUrl,
          external: true,
          icon: AtSign,
        }
      : null,
  ].filter((item): item is NonNullable<typeof item> => item !== null);

  return (
    <PublicLayout brandName={brandName}>
      <PageIntro
        eyebrow="ATENDIMENTO E CANAIS"
        title="Contato"
        description="Utilize os canais oficiais configurados ou solicite diretamente seu horário pelo agendamento online."
      />

      <section className="section-block grid grid-cols-1 gap-6 lg:grid-cols-[1.35fr_1fr]">
        <div>
          {channels.length === 0 ? (
            <EmptyGlassCard
              icon={<Mail size={24} />}
              title="Canais diretos em configuração"
              description="Os canais diretos de contato aparecerão aqui assim que forem preenchidos no painel administrativo. Enquanto isso, você pode utilizar o agendamento online."
              action={
                <Link to="/agendamento" className="btn-primary">
                  <CalendarCheck size={16} aria-hidden="true" />
                  <span>Ir para Agendamento</span>
                </Link>
              }
            />
          ) : (
            <div className="cards-grid-2">
              {channels.map((channel) => {
                const Icon = channel.icon;
                const inner = (
                  <div className="flex items-start gap-3.5">
                    <span className="differential-icon-box shrink-0" aria-hidden="true">
                      <Icon size={20} />
                    </span>
                    <div className="min-w-0">
                      <span
                        className="font-display text-xs font-bold uppercase tracking-wider"
                        style={{ color: "var(--bronze)" }}
                      >
                        {channel.label}
                      </span>
                      <p className="m-0 mt-1 break-words text-sm font-semibold">{channel.value}</p>
                    </div>
                  </div>
                );

                return channel.href ? (
                  <a
                    key={channel.id}
                    href={channel.href}
                    target={channel.external ? "_blank" : undefined}
                    rel={channel.external ? "noopener noreferrer" : undefined}
                    className="glass-card glass-card-interactive block"
                  >
                    {inner}
                  </a>
                ) : (
                  <div key={channel.id} className="glass-card">
                    {inner}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <aside className="glass-strong flex flex-col justify-between gap-6 rounded-[28px] p-7">
          <div className="space-y-3">
            <span className="eyebrow-pill">AGENDA ONLINE</span>
            <h2 className="m-0 text-2xl font-bold">Prefere escolher seu horário agora?</h2>
            <p className="m-0 text-sm leading-relaxed" style={{ color: "var(--cafe-muted)" }}>
              No agendamento online você visualiza os horários realmente disponíveis conforme o
              expediente da clínica e envia sua solicitação em duas etapas simples.
            </p>
          </div>

          <Link to="/agendamento" className="btn-primary w-full">
            <CalendarCheck size={17} aria-hidden="true" />
            <span>Agendar consulta online</span>
          </Link>
        </aside>
      </section>
    </PublicLayout>
  );
}
