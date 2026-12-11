import { describe, expect, it, vi } from "vitest";
import {
  detectImageMimeFromMagicBytes,
  isSupabaseServerConfigured,
  isVerifiedManagerUser,
  parseManagerEmails,
  resolveServerSupabaseEnv,
  sanitizeSiteDataForVisitor,
  type MinimalAuthUser,
} from "@/lib/supabase.server";
import { runWithRuntimeEnv } from "@/lib/runtime-env.server";
import { DEFAULT_SETTINGS, type SiteData } from "@/lib/types";

describe("Segurança — Autorização de gestor (isVerifiedManagerUser)", () => {
  const allowList = parseManagerEmails("gestor@clinica.org, admin@clinica.org");

  it("aceita app_metadata.role em ['admin', 'manager', 'gestor']", () => {
    for (const role of ["admin", "manager", "gestor"]) {
      const user: MinimalAuthUser = {
        id: "u-role",
        email: "qualquer@conta.org",
        app_metadata: { role, provider: "email" },
        user_metadata: {},
      };
      expect(isVerifiedManagerUser(user, new Set())).toBe(true);
    }
  });

  it("REJEITA tentativa de elevação de privilégio via user_metadata.role", () => {
    const attacker: MinimalAuthUser = {
      id: "u-attacker",
      email: "usuario@externo.org",
      app_metadata: { provider: "email" },
      user_metadata: { role: "admin", roles: ["gestor"] },
    };
    expect(isVerifiedManagerUser(attacker, allowList)).toBe(false);
  });

  it("aceita e-mail da allow-list quando autenticado por provedor OAuth verificado (Google, Microsoft, Apple)", () => {
    for (const provider of ["google", "azure", "microsoft", "apple"]) {
      const manager: MinimalAuthUser = {
        id: `u-${provider}`,
        email: "GESTOR@clinica.org",
        email_confirmed_at: "2026-01-10T10:00:00Z",
        app_metadata: { provider, providers: [provider] },
      };
      expect(isVerifiedManagerUser(manager, allowList)).toBe(true);
    }
  });

  it("REJEITA e-mail da allow-list autenticado apenas por auto-cadastro e-mail/senha", () => {
    const emailPasswordUser: MinimalAuthUser = {
      id: "u-pwd",
      email: "gestor@clinica.org",
      email_confirmed_at: "2026-01-10T10:00:00Z",
      app_metadata: { provider: "email", providers: ["email"] },
    };
    expect(isVerifiedManagerUser(emailPasswordUser, allowList)).toBe(false);
  });

  it("REJEITA e-mail da allow-list sem confirmação de e-mail mesmo com OAuth", () => {
    const unconfirmed: MinimalAuthUser = {
      id: "u-unconf",
      email: "gestor@clinica.org",
      email_confirmed_at: null,
      app_metadata: { provider: "google" },
    };
    expect(isVerifiedManagerUser(unconfirmed, allowList)).toBe(false);
  });

  it("REJEITA usuários comuns que não estão na allow-list e sem app_metadata.role", () => {
    const regularUser: MinimalAuthUser = {
      id: "u-regular",
      email: "paciente@conta.org",
      email_confirmed_at: "2026-01-10T10:00:00Z",
      app_metadata: { provider: "google" },
    };
    expect(isVerifiedManagerUser(regularUser, allowList)).toBe(false);
  });
});

describe("Segurança — Sanitização da resposta pública (sanitizeSiteDataForVisitor)", () => {
  const fullData: SiteData = {
    services: [
      {
        id: "s1",
        name: "Ativa",
        description: "Descrição",
        duration: 50,
        price: 200,
        active: true,
        audience: "",
        available_days: "1,2,3,4,5",
      },
      {
        id: "s2",
        name: "Inativa",
        description: "Oculta",
        duration: 50,
        price: 200,
        active: false,
        audience: "",
        available_days: "1,2,3,4,5",
      },
    ],
    clients: [
      {
        id: "c1",
        name: "Registro Privado",
        phone: "0000000000",
        email: "privado@dominio.invalid",
        birth_date: "1990-01-01",
      },
    ],
    appointments: [
      {
        id: "ap1",
        client_id: "c1",
        service_id: "s1",
        date: "2026-12-15",
        time: "10:00:00",
        duration: 50,
        status: "Confirmado",
        notes: "Observação clínica sigilosa",
      },
    ],
    finances: [
      {
        id: "f1",
        description: "Receita sigilosa",
        category: "Clínica",
        type: "Receita",
        amount: 200,
        date: "2026-12-15",
        status: "Pago",
        method: "Pix",
      },
    ],
    posts: [
      {
        id: "p1",
        title: "Publicado",
        slug: "publicado",
        summary: "",
        content: "",
        category: "",
        cover_url: "",
        status: "Publicado",
        published_at: "2026-12-01T00:00:00Z",
      },
      {
        id: "p2",
        title: "Rascunho Interno",
        slug: "rascunho",
        summary: "",
        content: "",
        category: "",
        cover_url: "",
        status: "Rascunho",
        published_at: null,
      },
    ],
    settings: DEFAULT_SETTINGS,
    testimonials: [],
    isManager: true,
    supabaseConfigured: true,
  };

  it("remove PII de clientes, finanças, rascunhos, inativos e client_id/notes para visitantes", () => {
    const publicResult = sanitizeSiteDataForVisitor(fullData, false);

    expect(publicResult.isManager).toBe(false);
    expect(publicResult.clients).toEqual([]);
    expect(publicResult.finances).toEqual([]);
    expect(publicResult.services.map((s) => s.id)).toEqual(["s1"]);
    expect(publicResult.posts.map((p) => p.id)).toEqual(["p1"]);
    expect(publicResult.appointments).toHaveLength(1);
    expect(publicResult.appointments[0]?.client_id).toBeNull();
    expect(publicResult.appointments[0]?.notes).toBe("");
    expect(publicResult.appointments[0]?.time).toBe("10:00");
  });

  it("preserva todos os dados privados para gestores verificados", () => {
    const adminResult = sanitizeSiteDataForVisitor(fullData, true);

    expect(adminResult.isManager).toBe(true);
    expect(adminResult.clients).toHaveLength(1);
    expect(adminResult.finances).toHaveLength(1);
    expect(adminResult.services).toHaveLength(2);
    expect(adminResult.posts).toHaveLength(2);
    expect(adminResult.appointments[0]?.client_id).toBe("c1");
  });
});

describe("Segurança — Validação de assinatura binária de imagem", () => {
  it("identifica corretamente PNG, JPEG e WebP e rejeita payloads inválidos", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const webp = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ]);
    const fakeSvg = new TextEncoder().encode("<svg onload=alert(1)></svg>");

    expect(detectImageMimeFromMagicBytes(png)).toBe("image/png");
    expect(detectImageMimeFromMagicBytes(jpg)).toBe("image/jpeg");
    expect(detectImageMimeFromMagicBytes(webp)).toBe("image/webp");
    expect(detectImageMimeFromMagicBytes(fakeSvg)).toBeNull();
  });
});

describe("Lovable Cloud — Resolução de variáveis no runtime Cloudflare Workers", () => {
  it("lê SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY e MANAGER_EMAILS do binding env do Worker", () => {
    const resolved = runWithRuntimeEnv(
      {
        SUPABASE_URL: "https://projeto-lovable.supabase.co",
        SUPABASE_SERVICE_ROLE_KEY: "srv_lovable_runtime_key",
        MANAGER_EMAILS: "gestor@clinica.org",
      },
      () => ({
        env: resolveServerSupabaseEnv(),
        configured: isSupabaseServerConfigured(),
      }),
    );

    expect(resolved.configured).toBe(true);
    expect(resolved.env.url).toBe("https://projeto-lovable.supabase.co");
    expect(resolved.env.serviceKey).toBe("srv_lovable_runtime_key");
    expect(resolved.env.managerEmailsRaw).toBe("gestor@clinica.org");
  });

  it("também aceita VITE_SUPABASE_PROJECT_ID e SUPABASE_SECRET_KEY do Lovable Cloud", () => {
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("VITE_SUPABASE_URL", "");
    try {
      const resolved = runWithRuntimeEnv(
        {
          VITE_SUPABASE_PROJECT_ID: "abc123lovable",
          SUPABASE_SECRET_KEY: "sb_secret_lovable_key",
        },
        () => resolveServerSupabaseEnv(),
      );

      expect(resolved.url).toBe("https://abc123lovable.supabase.co");
      expect(resolved.serviceKey).toBe("sb_secret_lovable_key");
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
