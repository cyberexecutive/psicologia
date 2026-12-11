import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider, createMemoryHistory, createRouter } from "@tanstack/react-router";
import { routeTree } from "@/routeTree.gen";
import { EMPTY_SITE_DATA, type SessionRoleResult } from "@/lib/types";

const mockAuthState = {
  session: { access_token: "test-token", user: { id: "mgr-1", email: "gestor@clinica.test" } },
  user: { id: "mgr-1", email: "gestor@clinica.test" },
  loading: false,
  configured: true,
  displayName: "Gestão Clínica",
  email: "gestor@clinica.test",
  signOut: vi.fn(),
};

vi.mock("@/lib/site.functions", () => ({
  getSiteData: vi.fn(async () => ({
    ...EMPTY_SITE_DATA,
    isManager: true,
    supabaseConfigured: true,
  })),
  getSessionRole: vi.fn(async (): Promise<SessionRoleResult> => ({
    authenticated: true,
    isManager: true,
    userId: "mgr-1",
    email: "gestor@clinica.test",
    supabaseConfigured: true,
  })),
  bookAppointment: vi.fn(),
  saveRecord: vi.fn(),
  deleteRecord: vi.fn(),
  uploadImage: vi.fn(),
}));

vi.mock("@/lib/queries", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/queries")>();
  return {
    ...actual,
    useAuth: () => mockAuthState,
  };
});

async function renderPath(path: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: [path] }),
  });

  await router.load();

  return render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

describe("Roteamento completo — Páginas públicas", () => {
  it("renderiza a página inicial (/) com Hero, marca oficial e zero dados fictícios", async () => {
    await renderPath("/");
    expect(
      await screen.findByRole("heading", { level: 1, name: /psicologia clínica/i }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/depoimentos de quem caminha/i)).not.toBeInTheDocument();
  });

  const publicRoutes: Array<{ path: string; heading: RegExp }> = [
    { path: "/sobre", heading: /sobre a psicologia moderna/i },
    { path: "/especialidades", heading: /especialidades/i },
    { path: "/agendamento", heading: /solicite sua consulta/i },
    { path: "/blog", heading: /blog e reflexões/i },
    { path: "/contato", heading: /^contato$/i },
  ];

  for (const route of publicRoutes) {
    it(`renderiza a rota pública ${route.path}`, async () => {
      await renderPath(route.path);
      expect(
        await screen.findByRole("heading", { level: 1, name: route.heading }),
      ).toBeInTheDocument();
    });
  }
});

describe("Roteamento completo — Todas as 9 rotas do Painel Administrativo", () => {
  const adminRoutes: Array<{ path: string; heading: RegExp }> = [
    { path: "/painel", heading: /olá,\s*gestão clínica/i },
    { path: "/painel/atendimentos", heading: /^atendimentos$/i },
    { path: "/painel/agenda", heading: /^agenda$/i },
    { path: "/painel/clientes", heading: /^pacientes$/i },
    { path: "/painel/servicos", heading: /^especialidades$/i },
    { path: "/painel/financeiro", heading: /^financeiro$/i },
    { path: "/painel/blog", heading: /^blog$/i },
    { path: "/painel/relatorios", heading: /^relatórios$/i },
    { path: "/painel/configuracoes", heading: /^configurações$/i },
  ];

  for (const route of adminRoutes) {
    it(`renderiza a rota administrativa ${route.path}`, async () => {
      await renderPath(route.path);
      expect(
        await screen.findByRole("heading", { level: 1, name: route.heading }),
      ).toBeInTheDocument();
    });
  }
});
