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

## Configuração Local

1. Copie `.env.example` para `.env` e preencha suas credenciais reais do Supabase e `MANAGER_EMAILS`:

```bash
cp .env.example .env
```

2. Aplique o schema SQL em `docs/database-schema.sql` no seu projeto Supabase (SQL Editor ou Lovable Cloud).

3. Instale as dependências e inicie o servidor de desenvolvimento:

```bash
npm install
npm run dev
```

## Validação e Build

```bash
npm run typecheck
npm run lint
npm test
npm run build
```
