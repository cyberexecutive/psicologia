import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  BookOpen,
  Brain,
  CalendarCheck,
  ChevronDown,
  Compass,
  Home,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  ShieldCheck,
  X,
} from "lucide-react";
import { brandAssets } from "@/assets";
import { BRAND, FAQ_ITEMS, LGPD_SECTIONS } from "@/lib/brand";
import { getInitials } from "@/lib/domain";
import { useAuth } from "@/lib/queries";

interface PublicLayoutProps {
  children: ReactNode;
  brandName?: string;
}

type FooterModalMode = "faq" | "lgpd" | null;

const PRIMARY_NAV = [
  { to: "/", label: "Início" },
  { to: "/sobre", label: "Sobre" },
  { to: "/especialidades", label: BRAND.vocabulary.services },
  { to: "/blog", label: "Blog" },
] as const;

const FULL_MENU_ITEMS = [
  {
    to: "/",
    title: "Início",
    subtitle: "Apresentação, diferenciais e visão geral",
    icon: Home,
  },
  {
    to: "/sobre",
    title: "Sobre a Psicologia Moderna",
    subtitle: "Identidade clínica, ética e proposta de atendimento",
    icon: Compass,
  },
  {
    to: "/especialidades",
    title: BRAND.vocabulary.services,
    subtitle: "Modalidades e áreas de atendimento clínico",
    icon: Brain,
  },
  {
    to: "/agendamento",
    title: "Agendamento Online",
    subtitle: "Consulte horários livres e solicite sua consulta",
    icon: CalendarCheck,
  },
  {
    to: "/blog",
    title: "Blog",
    subtitle: "Artigos e reflexões sobre saúde mental",
    icon: BookOpen,
  },
  {
    to: "/contato",
    title: "Contato",
    subtitle: "Canais oficiais e localização",
    icon: Mail,
  },
] as const;

function FooterDialog({ mode, onClose }: { mode: FooterModalMode; onClose: () => void }) {
  const [openFaqId, setOpenFaqId] = useState<string>(FAQ_ITEMS[0]?.id ?? "");

  useEffect(() => {
    if (!mode) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [mode, onClose]);

  if (!mode || typeof document === "undefined") return null;

  const isFaq = mode === "faq";

  return createPortal(
    <div
      className="glass-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="footer-dialog-title"
        className="glass-modal-panel"
      >
        <div className="glass-modal-header">
          <div>
            <span
              className="font-display text-[0.72rem] font-bold uppercase tracking-[0.12em]"
              style={{ color: "var(--bronze)" }}
            >
              {isFaq ? "Dúvidas Frequentes" : "Lei nº 13.709/2018"}
            </span>
            <h2 id="footer-dialog-title" className="m-0 mt-1 text-xl font-bold">
              {isFaq ? "Perguntas frequentes sobre o atendimento" : "LGPD e Privacidade"}
            </h2>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Fechar janela"
          >
            <X size={18} />
          </button>
        </div>

        <div className="glass-modal-body">
          {isFaq ? (
            <div className="space-y-3">
              {FAQ_ITEMS.map((item) => {
                const isOpen = openFaqId === item.id;
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-white/75 bg-white/60 transition-colors"
                  >
                    <button
                      type="button"
                      className="flex w-full cursor-pointer items-center justify-between gap-3 border-0 bg-transparent px-4 py-3.5 text-left font-display text-sm font-bold"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqId(isOpen ? "" : item.id)}
                    >
                      <span>{item.question}</span>
                      <ChevronDown
                        size={17}
                        style={{
                          transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                          transition: "transform 200ms var(--ease-liquid)",
                          color: "var(--bordeaux)",
                          flexShrink: 0,
                        }}
                      />
                    </button>
                    {isOpen ? (
                      <div
                        className="px-4 pb-4 text-sm leading-relaxed"
                        style={{ color: "var(--cafe-muted)" }}
                      >
                        {item.answer}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              {LGPD_SECTIONS.map((sec) => (
                <div key={sec.title} className="rounded-2xl border border-white/75 bg-white/60 p-4">
                  <h3 className="m-0 mb-1.5 flex items-center gap-2 text-sm font-bold">
                    <ShieldCheck size={16} style={{ color: "var(--emerald)" }} aria-hidden="true" />
                    <span>{sec.title}</span>
                  </h3>
                  <p className="m-0 text-sm leading-relaxed" style={{ color: "var(--cafe-muted)" }}>
                    {sec.body}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-modal-footer">
          <span className="text-xs" style={{ color: "var(--cafe-soft)" }}>
            {BRAND.name} · {BRAND.subtitle}
          </span>
          <button type="button" className="btn-glass" onClick={onClose}>
            Fechar
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function PublicLayout({ children, brandName = BRAND.name }: PublicLayoutProps) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const auth = useAuth();
  const [openMenuPath, setOpenMenuPath] = useState<string | null>(null);
  const menuOpen = openMenuPath === pathname;
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [footerModal, setFooterModal] = useState<FooterModalMode>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);

  const setMenuOpen = (open: boolean | ((prev: boolean) => boolean)) => {
    setOpenMenuPath((prevPath) => {
      const current = prevPath === pathname;
      const next = typeof open === "function" ? open(current) : open;
      return next ? pathname : null;
    });
  };

  useEffect(() => {
    const media = window.matchMedia("(max-width: 820px)");
    const update = () => setIsMobileViewport(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenMenuPath(null);
    };

    const handleOutside = (event: MouseEvent) => {
      if (
        !isMobileViewport &&
        headerRef.current &&
        !headerRef.current.contains(event.target as Node)
      ) {
        setOpenMenuPath(null);
      }
    };

    document.addEventListener("keydown", handleKey);
    document.addEventListener("mousedown", handleOutside);
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.removeEventListener("mousedown", handleOutside);
    };
  }, [menuOpen, isMobileViewport]);

  const isRouteActive = (to: string) =>
    to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`);

  const menuList = (
    <div className="flex flex-col gap-1">
      {FULL_MENU_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isRouteActive(item.to);
        return (
          <Link
            key={item.to}
            to={item.to}
            className={`menu-item-row ${active ? "is-active" : ""}`}
            onClick={() => setMenuOpen(false)}
          >
            <span className="menu-item-icon" aria-hidden="true">
              <Icon size={18} />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="font-display text-sm font-bold leading-tight">{item.title}</span>
              <span className="truncate text-xs" style={{ color: "var(--cafe-muted)" }}>
                {item.subtitle}
              </span>
            </span>
          </Link>
        );
      })}

      <div className="menu-divider" />

      <Link to="/painel" className="menu-item-row is-admin" onClick={() => setMenuOpen(false)}>
        <span
          className="menu-item-icon"
          style={{
            background: "var(--bordeaux)",
            color: "var(--crystal)",
            borderColor: "var(--bordeaux)",
          }}
          aria-hidden="true"
        >
          <LayoutDashboard size={18} />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="font-display text-sm font-bold leading-tight">
            Painel administrativo
          </span>
          <span className="text-xs" style={{ color: "var(--cafe-muted)" }}>
            Acesso restrito à gestão clínica
          </span>
        </span>
      </Link>

      {auth.user ? (
        <>
          <div className="menu-divider" />
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/75 bg-white/70 px-3 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full font-display text-xs font-bold"
                style={{ background: "var(--emerald)", color: "var(--crystal)" }}
              >
                {getInitials(auth.displayName || auth.email)}
              </span>
              <div className="min-w-0">
                <div className="truncate font-display text-xs font-bold">{auth.displayName}</div>
                <div className="truncate text-[0.72rem]" style={{ color: "var(--cafe-muted)" }}>
                  {auth.email}
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn-danger-soft shrink-0"
              onClick={() => {
                void auth.signOut();
                setMenuOpen(false);
              }}
            >
              <LogOut size={14} aria-hidden="true" />
              <span>Sair</span>
            </button>
          </div>
        </>
      ) : null}
    </div>
  );

  const year = new Date().getFullYear();

  return (
    <div className="site-shell">
      <div className="floating-header-wrap">
        <header ref={headerRef} className="floating-header">
          <Link to="/" className="brand-lockup" aria-label={`${brandName} — Início`}>
            <img
              src={brandAssets.logo.publicPath}
              alt={brandAssets.logo.alt}
              className="brand-logo-circle"
              width={44}
              height={44}
            />
            <span className="brand-text">
              <span className="brand-title">{brandName}</span>
              <span className="brand-subtitle">{BRAND.subtitle}</span>
            </span>
          </Link>

          <nav className="header-pill-nav" aria-label="Navegação principal">
            {PRIMARY_NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`header-nav-link ${isRouteActive(item.to) ? "is-active" : ""}`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="header-actions">
            <Link to="/agendamento" className="btn-primary header-cta">
              <CalendarCheck size={16} aria-hidden="true" />
              <span>Agendar</span>
            </Link>

            <button
              type="button"
              className="menu-circle-btn"
              aria-label={menuOpen ? "Fechar menu" : "Abrir menu de navegação"}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>

          {menuOpen && !isMobileViewport ? (
            <div className="menu-popover-desktop" role="menu">
              {menuList}
            </div>
          ) : null}
        </header>
      </div>

      {menuOpen && isMobileViewport && typeof document !== "undefined"
        ? createPortal(
            <div
              className="mobile-sheet-backdrop"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) setMenuOpen(false);
              }}
            >
              <div
                className="mobile-sheet-panel"
                role="dialog"
                aria-modal="true"
                aria-label="Menu de navegação"
              >
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={brandAssets.logo.publicPath}
                      alt={brandAssets.logo.alt}
                      className="h-9 w-9 rounded-full border border-white/80 object-cover"
                    />
                    <div>
                      <div className="font-display text-sm font-bold">{brandName}</div>
                      <div
                        className="font-display text-[0.65rem] font-semibold uppercase tracking-widest"
                        style={{ color: "var(--bronze)" }}
                      >
                        Navegação
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="modal-close-btn"
                    onClick={() => setMenuOpen(false)}
                    aria-label="Fechar menu"
                  >
                    <X size={18} />
                  </button>
                </div>
                {menuList}
              </div>
            </div>,
            document.body,
          )
        : null}

      <main className="site-main">{children}</main>

      <footer className="site-footer-wrap">
        <div className="site-footer">
          <div className="footer-left">
            <img
              src={brandAssets.logo.publicPath}
              alt={brandAssets.logo.alt}
              className="footer-logo"
              width={28}
              height={28}
            />
            <span className="footer-brand-name">{brandName}</span>
            <span className="footer-sep" aria-hidden="true" />
            <span className="footer-copy">
              © {year} {brandName}. Todos os direitos reservados.
            </span>
          </div>

          <div className="footer-center">
            <button type="button" className="footer-pill-btn" onClick={() => setFooterModal("faq")}>
              FAQ
            </button>
            <button
              type="button"
              className="footer-pill-btn"
              onClick={() => setFooterModal("lgpd")}
            >
              LGPD e Privacidade
            </button>
          </div>

          {BRAND.footerCredit ? (
            <div className="footer-right">
              <img
                src={brandAssets.footerSeal.publicPath}
                alt={brandAssets.footerSeal.alt}
                className="footer-credit-seal"
                width={22}
                height={22}
              />
              <span>{BRAND.footerCredit}</span>
            </div>
          ) : null}
        </div>
      </footer>

      <FooterDialog mode={footerModal} onClose={() => setFooterModal(null)} />
    </div>
  );
}
