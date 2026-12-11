import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  HeadContent,
  Link,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import { brandAssets } from "@/assets";
import { BRAND } from "@/lib/brand";
import { reportLovableError } from "@/lib/lovable-error-reporting";
import { siteDataQueryOptions } from "@/lib/queries";
import appCss from "@/styles.css?url";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="glass-strong max-w-md rounded-[30px] p-8 text-center">
        <span className="eyebrow-pill">404</span>
        <h1 className="mt-3 mb-2 text-2xl font-bold">Página não encontrada</h1>
        <p className="m-0 mb-6 text-sm" style={{ color: "var(--cafe-muted)" }}>
          O endereço acessado não existe ou foi movido.
        </p>
        <Link to="/" className="btn-primary">
          Voltar para o início
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="glass-strong max-w-md rounded-[30px] p-8 text-center">
        <span className="eyebrow-pill">ERRO INESPERADO</span>
        <h1 className="mt-3 mb-2 text-xl font-bold">Não foi possível carregar esta página</h1>
        <p className="m-0 mb-6 text-sm" style={{ color: "var(--cafe-muted)" }}>
          Ocorreu uma instabilidade temporária. Tente novamente ou volte para a página inicial.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              void router.invalidate();
              reset();
            }}
          >
            Tentar novamente
          </button>
          <a href="/" className="btn-glass">
            Ir para o início
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(siteDataQueryOptions());
  },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#F5EBDD" },
      { title: `${BRAND.name} | ${BRAND.subtitle}` },
      { name: "description", content: BRAND.heroDescription },
      { property: "og:title", content: `${BRAND.name} | ${BRAND.subtitle}` },
      { property: "og:description", content: BRAND.heroDescription },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      ...(appCss ? [{ rel: "stylesheet", href: appCss }] : []),
      {
        rel: "icon",
        type: "image/png",
        sizes: "64x64",
        href: brandAssets.favicon.publicPath,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      {
        rel: "preconnect",
        href: "https://fonts.gstatic.com",
        crossOrigin: "anonymous",
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Montserrat:wght@500;600;700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
    </QueryClientProvider>
  );
}
