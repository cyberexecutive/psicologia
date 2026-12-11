import { useState, type FormEvent } from "react";
import { KeyRound, Lock, Mail, ShieldAlert, UserPlus } from "lucide-react";
import { lovable } from "@/integrations/lovable";
import { getSupabaseClient, isSupabaseClientConfigured } from "@/lib/supabase";

interface AuthPanelProps {
  title?: string;
  description?: string;
  redirectPath?: string;
  allowSignup?: boolean;
}

type AuthMode = "login" | "signup" | "reset";

export function AuthPanel({
  title = "Acesse sua conta",
  description = "Entre com sua conta para continuar com segurança.",
  redirectPath = "/agendamento",
  allowSignup = true,
}: AuthPanelProps) {
  const configured = isSupabaseClientConfigured();
  const [mode, setMode] = useState<AuthMode>("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleOAuth = async (provider: "google" | "azure" | "apple") => {
    const client = getSupabaseClient();
    if (!client) {
      setErrorMsg(
        "Ative o Lovable Cloud (Supabase integrado) no editor do Lovable para habilitar a autenticação.",
      );
      return;
    }
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      const redirectTo = `${window.location.origin}${redirectPath}`;
      if (provider === "google" || provider === "apple") {
        const result = await lovable.auth.signInWithOAuth(provider, {
          redirect_uri: redirectTo,
        });
        if (result && "error" in result && result.error) {
          setErrorMsg(result.error instanceof Error ? result.error.message : String(result.error));
        }
        return;
      }

      const { error } = await client.auth.signInWithOAuth({
        provider,
        options: { redirectTo },
      });
      if (error) setErrorMsg(error.message);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Não foi possível iniciar o login.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const client = getSupabaseClient();
    if (!client) {
      setErrorMsg(
        "Ative o Lovable Cloud no editor do Lovable (VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY).",
      );
      return;
    }

    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);

    try {
      if (mode === "reset") {
        const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}${redirectPath}`,
        });
        if (error) {
          setErrorMsg(error.message);
        } else {
          setInfoMsg(
            "Se o e-mail estiver cadastrado, você receberá um link de redefinição de senha em instantes.",
          );
        }
        return;
      }

      if (mode === "signup") {
        const signUpOptions: { emailRedirectTo: string; data?: { full_name: string } } = {
          emailRedirectTo: `${window.location.origin}${redirectPath}`,
        };
        if (fullName.trim()) {
          signUpOptions.data = { full_name: fullName.trim() };
        }
        const { error } = await client.auth.signUp({
          email: email.trim(),
          password,
          options: signUpOptions,
        });
        if (error) {
          setErrorMsg(error.message);
        } else {
          setInfoMsg(
            "Cadastro iniciado. Verifique sua caixa de entrada para confirmar seu e-mail antes de entrar.",
          );
          setMode("login");
        }
        return;
      }

      const { error } = await client.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setErrorMsg("Credenciais inválidas ou e-mail ainda não confirmado.");
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao autenticar.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="glass-strong mx-auto w-full max-w-md rounded-[30px] p-6 md:p-8">
      <div className="mb-6 text-center">
        <span className="eyebrow-pill">ACESSO SEGURO</span>
        <h2 className="mt-3 mb-1.5 text-xl font-bold">{title}</h2>
        <p className="m-0 text-sm" style={{ color: "var(--cafe-muted)" }}>
          {description}
        </p>
      </div>

      {!configured ? (
        <div
          className="mb-5 flex items-start gap-3 rounded-2xl border p-3.5 text-xs"
          style={{
            background: "var(--champagne-soft)",
            borderColor: "var(--glass-border-warm)",
            color: "var(--cafe)",
          }}
        >
          <ShieldAlert size={18} className="mt-0.5 shrink-0" style={{ color: "var(--bronze)" }} />
          <div>
            <strong className="font-display">Lovable Cloud ainda não ativado.</strong> Ative o
            Lovable Cloud (Supabase integrado) no editor do Lovable — as variáveis{" "}
            <code>VITE_SUPABASE_URL</code>, <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> e{" "}
            <code>SUPABASE_SERVICE_ROLE_KEY</code> são conectadas automaticamente.
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-2.5">
        <button
          type="button"
          className="btn-glass w-full justify-center"
          disabled={submitting || !configured}
          onClick={() => void handleOAuth("google")}
        >
          <span>Continuar com Google</span>
        </button>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            className="btn-glass w-full justify-center text-xs"
            disabled={submitting || !configured}
            onClick={() => void handleOAuth("azure")}
          >
            <span>Microsoft</span>
          </button>
          <button
            type="button"
            className="btn-glass w-full justify-center text-xs"
            disabled={submitting || !configured}
            onClick={() => void handleOAuth("apple")}
          >
            <span>Apple</span>
          </button>
        </div>
      </div>

      <div className="my-5 flex items-center gap-3 text-xs" style={{ color: "var(--cafe-soft)" }}>
        <span className="h-px flex-1 bg-white/80" />
        <span>ou com e-mail</span>
        <span className="h-px flex-1 bg-white/80" />
      </div>

      <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-3.5">
        {mode === "signup" ? (
          <div>
            <label htmlFor="auth-fullname" className="glass-label">
              Nome completo
            </label>
            <input
              id="auth-fullname"
              type="text"
              className="glass-input"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Seu nome completo"
              required
            />
          </div>
        ) : null}

        <div>
          <label htmlFor="auth-email" className="glass-label">
            E-mail
          </label>
          <input
            id="auth-email"
            type="email"
            className="glass-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="seu@email.com"
            autoComplete="email"
            required
          />
        </div>

        {mode !== "reset" ? (
          <div>
            <label htmlFor="auth-password" className="glass-label">
              Senha
            </label>
            <input
              id="auth-password"
              type="password"
              className="glass-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Sua senha"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              minLength={6}
              required
            />
          </div>
        ) : null}

        {errorMsg ? (
          <p
            role="alert"
            className="m-0 rounded-xl px-3.5 py-2.5 text-xs font-medium"
            style={{ background: "var(--bordeaux-soft)", color: "var(--bordeaux)" }}
          >
            {errorMsg}
          </p>
        ) : null}

        {infoMsg ? (
          <p
            role="status"
            className="m-0 rounded-xl px-3.5 py-2.5 text-xs font-medium"
            style={{ background: "var(--emerald-soft)", color: "var(--emerald)" }}
          >
            {infoMsg}
          </p>
        ) : null}

        <button type="submit" className="btn-primary w-full" disabled={submitting || !configured}>
          {mode === "login" ? (
            <>
              <Lock size={15} aria-hidden="true" />
              <span>{submitting ? "Entrando..." : "Entrar com e-mail"}</span>
            </>
          ) : mode === "signup" ? (
            <>
              <UserPlus size={15} aria-hidden="true" />
              <span>{submitting ? "Criando conta..." : "Criar conta"}</span>
            </>
          ) : (
            <>
              <KeyRound size={15} aria-hidden="true" />
              <span>{submitting ? "Enviando..." : "Enviar link de recuperação"}</span>
            </>
          )}
        </button>
      </form>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs">
        {mode !== "reset" ? (
          <button
            type="button"
            className="cursor-pointer border-0 bg-transparent p-0 font-semibold underline"
            style={{ color: "var(--bronze)" }}
            onClick={() => {
              setMode("reset");
              setErrorMsg(null);
              setInfoMsg(null);
            }}
          >
            Esqueci minha senha
          </button>
        ) : (
          <button
            type="button"
            className="cursor-pointer border-0 bg-transparent p-0 font-semibold underline"
            style={{ color: "var(--bronze)" }}
            onClick={() => {
              setMode("login");
              setErrorMsg(null);
              setInfoMsg(null);
            }}
          >
            Voltar ao login
          </button>
        )}

        {allowSignup && mode !== "signup" ? (
          <button
            type="button"
            className="cursor-pointer border-0 bg-transparent p-0 font-semibold underline"
            style={{ color: "var(--bordeaux)" }}
            onClick={() => {
              setMode("signup");
              setErrorMsg(null);
              setInfoMsg(null);
            }}
          >
            <span className="inline-flex items-center gap-1">
              <Mail size={13} /> Criar conta
            </span>
          </button>
        ) : allowSignup ? (
          <button
            type="button"
            className="cursor-pointer border-0 bg-transparent p-0 font-semibold underline"
            style={{ color: "var(--bordeaux)" }}
            onClick={() => {
              setMode("login");
              setErrorMsg(null);
              setInfoMsg(null);
            }}
          >
            Já tenho conta
          </button>
        ) : null}
      </div>
    </div>
  );
}
