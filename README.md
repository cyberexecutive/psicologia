# Psicologia Moderna — Site Institucional, Agendamento Online e Painel Administrativo

Aplicação web completa construída com **TanStack Start (React 19 + TypeScript)**, **TanStack Query**, **Tailwind CSS v4 (Design System Liquid Glass Fosco)**, **Recharts**, **Zod** e **Supabase (PostgreSQL + RLS estrito + Auth + Storage privado)**.

## Principais Recursos

- **Design System Liquid Glass Fosco** centralizado em [`src/styles.css`](src/styles.css) com a paleta oficial de 8 cores, tipografia `Montserrat` + `Inter`, acessibilidade WCAG AA e responsividade em 3 faixas (`> 1080px`, `<= 1080px`/`<= 1260px`, `<= 820px`).
- **Site Público Institucional**:
  - `/` — Hero 50/50, 4 diferenciais interativos com modais acessíveis via Portal (`ESC`, backdrop, scroll-lock, focus trap e CTA para `/agendamento`), seção automática de Especialidades, Blog e Depoimentos reais.
  - `/sobre`, `/especialidades`, `/especialidades/$id`, `/agendamento` (fluxo em 2 etapas com login obrigatório), `/blog`, `/blog/$slug` (com JSON-LD `Article`), `/contato` (canais dinâmicos) e `/sitemap.xml`.
- **Painel Administrativo (`/painel/*`)**:
  - Protegido no servidor por `AdminAuthGate` + `assertManagerUser`, com 9 módulos completos: Dashboard, Atendimentos, Agenda, Pacientes (`/painel/clientes`), Especialidades (`/painel/servicos`), Financeiro, Blog (com upload privado de capas), Relatórios e Configurações.
- **Segurança & Zero Dados Fictícios**:
  - RLS fechado nas 6 tabelas sem políticas públicas/anônimas (`docs/database-schema.sql`).
  - Função RPC transacional `book_appointment` com trigger `pg_advisory_xact_lock` anti-sobreposição e `EXECUTE` revogado de `public`, `anon` e `authenticated`.
  - Bucket privado `media-images` com URLs assinadas temporárias geradas apenas no servidor.
  - Middlewares globais `csrfMiddleware` e `attachSupabaseAuth` registrados em `src/start.ts`.

## Configuração com Lovable Cloud (Supabase Integrado)

Este projeto já está preparado para o **Lovable Cloud** (Supabase nativo do Lovable) rodando em **TanStack Start + Cloudflare Workers**:

1. No editor do **Lovable**, ative o **Lovable Cloud** — as variáveis `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` são provisionadas e injetadas automaticamente.
2. Solicite ao Lovable que aplique o schema descrito em [`docs/database-schema.sql`](docs/database-schema.sql) (6 tabelas com RLS fechado, trigger `pg_advisory_xact_lock`, RPC `book_appointment` restrita a `service_role` e bucket privado `media-images`).
3. Em **Secrets** no Lovable, adicione `MANAGER_EMAILS` com o(s) e-mail(s) do(s) gestor(es) autorizado(s) para o `/painel`.

### Execução Local (opcional)

1. Copie `.env.example` para `.env` com as variáveis do ambiente de desenvolvimento.
2. Instale as dependências e inicie o servidor:

```bash
bun install
bun run dev
```

## Validação e Build

```bash
npm run typecheck
npm run lint
npm test
npm run build
```
