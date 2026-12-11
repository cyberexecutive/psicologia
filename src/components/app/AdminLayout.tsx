import { useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  BriefcaseMedical,
  Calendar,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { brandAssets } from "@/assets";
import { BRAND } from "@/lib/brand";
import { getInitials } from "@/lib/domain";
import { useAuth } from "@/lib/queries";

const ADMIN_NAV = [
  { to: "/painel", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/painel/atendimentos", label: "Atendimentos", icon: ClipboardList },
  { to: "/painel/agenda", label: "Agenda", icon: Calendar },
  { to: "/painel/clientes", label: BRAND.vocabulary.clients, icon: Users },
  { to: "/painel/servicos", label: BRAND.vocabulary.services, icon: BriefcaseMedical },
  { to: "/painel/financeiro", label: "Financeiro", icon: Wallet },
  { to: "/painel/blog", label: "Blog", icon: BookOpen },
  { to: "/painel/relatorios", label: "Relatórios", icon: BarChart3 },
  { to: "/painel/configuracoes", label: "Configurações", icon: Settings },
] as const;

interface AdminLayoutProps {
  children: ReactNode;
  brandName?: string;
}

export function AdminLayout({ children, brandName = BRAND.name }: AdminLayoutProps) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const auth = useAuth();
  const [openDrawerPath, setOpenDrawerPath] = useState<string | null>(null);
  const drawerOpen = openDrawerPath === pathname;
  const setDrawerOpen = (open: boolean) => setOpenDrawerPath(open ? pathname : null);

  const isActive = (to: string, exact?: boolean) =>
    exact ? pathname === to || pathname === `${to}/` : pathname.startsWith(to);

  return (
    <div className="admin-shell">
      {drawerOpen ? (
        <div
          className="fixed inset-0 z-65 bg-black/30 backdrop-blur-xs lg:hidden"
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        />
      ) : null}

      <aside
        className={`admin-sidebar ${drawerOpen ? "is-open" : ""}`}
        aria-label="Navegação do painel administrativo"
      >
        <div className="flex min-h-0 flex-1 flex-col gap-4">
          <div className="flex items-center justify-between gap-2 px-1">
            <Link to="/painel" className="flex min-w-0 items-center gap-2.5">
              <img
                src={brandAssets.logo.publicPath}
                alt={brandAssets.logo.alt}
                className="h-10 w-10 shrink-0 rounded-full border border-white/80 object-cover"
              />
              <div className="min-w-0 leading-tight">
                <div className="font-display text-[0.92rem] font-bold text-(--cafe)">
                  {brandName}
                </div>
                <div
                  className="font-display text-[0.62rem] font-bold uppercase tracking-[0.14em]"
                  style={{ color: "var(--bronze)" }}
                >
                  Painel de Gestão
                </div>
              </div>
            </Link>
            <button
              type="button"
              className="modal-close-btn lg:hidden"
              style={{ width: 34, height: 34 }}
              onClick={() => setDrawerOpen(false)}
              aria-label="Fechar menu lateral"
            >
              <X size={16} />
            </button>
          </div>

          <nav className="admin-sidebar-nav">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.to, "exact" in item ? item.exact : false);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`admin-nav-item ${active ? "is-active" : ""}`}
                >
                  <Icon size={17} aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2.5 border-t border-white/70 pt-3">
          <div className="flex items-center gap-2.5 rounded-2xl border border-white/80 bg-white/70 px-3 py-2.5">
            <span
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full font-display text-xs font-bold"
              style={{ background: "var(--bordeaux)", color: "var(--crystal)" }}
            >
              {getInitials(auth.displayName || auth.email)}
            </span>
            <div className="min-w-0">
              <div className="truncate font-display text-xs font-bold">{auth.displayName}</div>
              <div className="truncate text-[0.72rem]" style={{ color: "var(--cafe-muted)" }}>
                {auth.email || "Gestor autenticado"}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-1.5">
            <Link to="/" className="btn-glass w-full py-2 text-xs">
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Voltar ao site</span>
            </Link>
            <button
              type="button"
              className="btn-danger-soft w-full"
              onClick={() => void auth.signOut()}
            >
              <LogOut size={14} aria-hidden="true" />
              <span>Sair do painel</span>
            </button>
          </div>
        </div>
      </aside>

      <div className="admin-content">
        <div className="admin-mobile-bar">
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
                Painel de Gestão
              </div>
            </div>
          </div>
          <button
            type="button"
            className="menu-circle-btn"
            style={{ width: 42, height: 42 }}
            aria-label="Abrir menu do painel"
            onClick={() => setDrawerOpen(true)}
          >
            <Menu size={18} />
          </button>
        </div>

        <div className="mx-auto max-w-[1320px] space-y-6">{children}</div>
      </div>
    </div>
  );
}
