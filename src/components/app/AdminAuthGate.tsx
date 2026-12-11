import { useEffect, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarCheck, LogOut, ShieldAlert } from "lucide-react";
import { queryKeys, sessionRoleQueryOptions, useAuth } from "@/lib/queries";
import { AuthPanel } from "./AuthPanel";
import { AdminLayout } from "./AdminLayout";

interface AdminAuthGateProps {
  children: ReactNode;
  brandName?: string;
}

/**
 * Protects all /painel/* routes using server-verified manager authorization.
 */
export function AdminAuthGate({ children, brandName }: AdminAuthGateProps) {
  const auth = useAuth();
  const queryClient = useQueryClient();

  const roleQuery = useQuery({
    ...sessionRoleQueryOptions(),
    enabled: !auth.loading && Boolean(auth.user),
  });

  const isManager = Boolean(roleQuery.data?.isManager);

  // Immediately reload private SiteData once verified manager session is granted
  useEffect(() => {
    if (isManager) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.siteData });
    }
  }, [isManager, queryClient]);

  if (auth.loading || (auth.user && roleQuery.isLoading)) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="glass-strong rounded-[28px] px-8 py-7 text-center">
          <p className="m-0 font-display text-sm font-bold">Verificando credenciais de gestão...</p>
        </div>
      </div>
    );
  }

  if (!auth.user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-5 p-5">
        <AuthPanel
          title="Painel Administrativo"
          description="Autentique-se com sua conta de gestor autorizada (Google, Microsoft, Apple ou credencial com papel de gestão)."
          redirectPath="/painel"
          allowSignup={false}
        />
        <Link to="/" className="btn-glass text-xs">
          Voltar para o site público
        </Link>
      </div>
    );
  }

  if (!isManager) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="glass-strong max-w-lg rounded-[30px] p-8 text-center">
          <div className="empty-glass-icon mx-auto mb-4">
            <ShieldAlert size={26} />
          </div>
          <span className="eyebrow-pill">ACESSO RESTRITO</span>
          <h1 className="mt-3 mb-2 text-2xl font-bold">
            Esta conta não possui permissão de gestão
          </h1>
          <p className="m-0 text-sm" style={{ color: "var(--cafe-muted)" }}>
            Você está conectado como <strong>{auth.email}</strong>. Apenas gestores autorizados no
            servidor podem acessar o painel administrativo.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link to="/agendamento" className="btn-primary">
              <CalendarCheck size={16} />
              <span>Ir para Agendamento</span>
            </Link>
            <button type="button" className="btn-glass" onClick={() => void auth.signOut()}>
              <LogOut size={15} />
              <span>Trocar de conta</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <AdminLayout {...(brandName ? { brandName } : {})}>{children}</AdminLayout>;
}
