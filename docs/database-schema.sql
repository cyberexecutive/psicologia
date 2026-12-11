-- =============================================================================
-- Psicologia Moderna — Schema Inicial, Locks Anti-Sobreposição, RPC e RLS Estrito
-- Zero dados fictícios: apenas a linha singleton de configurações com marca base.
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Tabelas
-- -----------------------------------------------------------------------------

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) > 0),
  description text not null default '',
  duration integer not null default 50 check (duration >= 15 and duration <= 480),
  price numeric(10, 2) not null default 0 check (price >= 0),
  active boolean not null default true,
  audience text not null default '',
  available_days text not null default '1,2,3,4,5',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) > 0),
  phone text not null default '',
  email text not null default '',
  birth_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_clients_email_lower on public.clients (lower(email));

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients(id) on delete set null,
  service_id uuid references public.services(id) on delete set null,
  date date not null,
  time time not null,
  duration integer not null default 50 check (duration >= 15 and duration <= 480),
  status text not null default 'Pendente'
    check (status in ('Pendente', 'Confirmado', 'Concluído', 'Cancelado', 'Não compareceu', 'Bloqueado')),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_appointments_date on public.appointments (date, time);
create index if not exists idx_appointments_client on public.appointments (client_id);
create index if not exists idx_appointments_service on public.appointments (service_id);

create table if not exists public.finances (
  id uuid primary key default gen_random_uuid(),
  description text not null check (char_length(trim(description)) > 0),
  category text not null default '',
  type text not null check (type in ('Receita', 'Despesa')),
  amount numeric(10, 2) not null check (amount >= 0),
  date date not null,
  status text not null default 'Pago' check (status in ('Pago', 'Pendente')),
  method text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_finances_date on public.finances (date);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) > 0),
  slug text not null unique check (char_length(trim(slug)) > 0),
  summary text not null default '',
  content text not null default '',
  category text not null default '',
  cover_url text not null default '',
  status text not null default 'Rascunho' check (status in ('Rascunho', 'Publicado')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_posts_status_published on public.posts (status, published_at desc);

create table if not exists public.settings (
  id integer primary key default 1 check (id = 1),
  name text not null default 'Psicologia Moderna',
  whatsapp text not null default '',
  phone text not null default '',
  address text not null default '',
  instagram text not null default '',
  hours text not null default '',
  bio text not null default '',
  start_hour integer not null default 8 check (start_hour >= 0 and start_hour <= 22),
  end_hour integer not null default 19 check (end_hour >= 1 and end_hour <= 23 and end_hour > start_hour),
  available_days text not null default '1,2,3,4,5',
  updated_at timestamptz not null default now()
);

-- Registro singleton inicial sem dados fictícios de contato
insert into public.settings (id, name, whatsapp, phone, address, instagram, hours, bio, start_hour, end_hour, available_days)
values (1, 'Psicologia Moderna', '', '', '', '', '', '', 8, 19, '1,2,3,4,5')
on conflict (id) do nothing;

-- -----------------------------------------------------------------------------
-- 2. Trigger de timestamp e proteção transacional anti-sobreposição
-- -----------------------------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_services_updated_at on public.services;
create trigger trg_services_updated_at before update on public.services
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_clients_updated_at on public.clients;
create trigger trg_clients_updated_at before update on public.clients
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_appointments_updated_at on public.appointments;
create trigger trg_appointments_updated_at before update on public.appointments
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_finances_updated_at on public.finances;
create trigger trg_finances_updated_at before update on public.finances
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_posts_updated_at on public.posts;
create trigger trg_posts_updated_at before update on public.posts
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_settings_updated_at on public.settings;
create trigger trg_settings_updated_at before update on public.settings
  for each row execute function public.touch_updated_at();

create or replace function public.prevent_appointment_overlap()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_new_start integer;
  v_new_end integer;
  v_conflict boolean;
begin
  if new.status in ('Cancelado', 'Não compareceu') then
    return new;
  end if;

  -- Lock transacional por data para evitar corrida de agendamentos simultâneos
  perform pg_advisory_xact_lock(hashtext('psicologia_moderna_appointments:' || new.date::text));

  v_new_start := extract(hour from new.time)::integer * 60 + extract(minute from new.time)::integer;
  v_new_end := v_new_start + new.duration;

  select exists (
    select 1
    from public.appointments a
    where a.date = new.date
      and a.id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid)
      and a.status not in ('Cancelado', 'Não compareceu')
      and (
        (extract(hour from a.time)::integer * 60 + extract(minute from a.time)::integer) < v_new_end
        and ((extract(hour from a.time)::integer * 60 + extract(minute from a.time)::integer) + a.duration) > v_new_start
      )
  ) into v_conflict;

  if v_conflict then
    raise exception 'Horário indisponível: já existe outro atendimento ou bloqueio neste intervalo.'
      using errcode = '23P01';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_prevent_appointment_overlap on public.appointments;
create trigger trg_prevent_appointment_overlap
  before insert or update of date, time, duration, status on public.appointments
  for each row execute function public.prevent_appointment_overlap();

-- -----------------------------------------------------------------------------
-- 3. Função RPC transacional de agendamento (somente service_role)
-- -----------------------------------------------------------------------------

create or replace function public.book_appointment(
  p_service uuid,
  p_date date,
  p_time time,
  p_name text,
  p_phone text,
  p_email text
)
returns table (
  appointment_id uuid,
  client_id uuid,
  service_id uuid,
  service_name text,
  date date,
  "time" time,
  duration integer,
  status text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_service public.services%rowtype;
  v_settings public.settings%rowtype;
  v_client_id uuid;
  v_appointment_id uuid;
  v_clean_name text := trim(coalesce(p_name, ''));
  v_clean_phone text := trim(coalesce(p_phone, ''));
  v_clean_email text := lower(trim(coalesce(p_email, '')));
  v_dow integer := extract(dow from p_date)::integer;
  v_days text[];
  v_start_min integer;
  v_end_min integer;
begin
  if v_clean_name = '' or v_clean_email = '' then
    raise exception 'Nome e e-mail são obrigatórios para confirmar o agendamento.';
  end if;

  if p_date < current_date then
    raise exception 'Não é possível agendar em uma data anterior à data atual.';
  end if;

  select * into v_service
  from public.services s
  where s.id = p_service and s.active = true;

  if not found then
    raise exception 'Especialidade selecionada não encontrada ou inativa.';
  end if;

  select * into v_settings
  from public.settings st
  where st.id = 1;

  v_days := string_to_array(
    coalesce(nullif(trim(v_service.available_days), ''), nullif(trim(v_settings.available_days), ''), '1,2,3,4,5'),
    ','
  );

  if not (v_dow::text = any(v_days)) then
    raise exception 'A especialidade selecionada não possui atendimento neste dia da semana.';
  end if;

  v_start_min := extract(hour from p_time)::integer * 60 + extract(minute from p_time)::integer;
  v_end_min := v_start_min + v_service.duration;

  if v_settings.id is not null then
    if v_start_min < (v_settings.start_hour * 60) or v_end_min > (v_settings.end_hour * 60) then
      raise exception 'Horário fora do expediente de atendimento configurado.';
    end if;
  end if;

  -- Reaproveita cliente pelo e-mail normalizado ou cria novo registro
  select c.id into v_client_id
  from public.clients c
  where lower(trim(c.email)) = v_clean_email
  limit 1;

  if v_client_id is null then
    insert into public.clients (name, phone, email)
    values (v_clean_name, v_clean_phone, v_clean_email)
    returning id into v_client_id;
  else
    update public.clients
    set
      name = v_clean_name,
      phone = case when v_clean_phone <> '' then v_clean_phone else phone end
    where id = v_client_id;
  end if;

  insert into public.appointments (client_id, service_id, date, time, duration, status)
  values (v_client_id, v_service.id, p_date, p_time, v_service.duration, 'Pendente')
  returning id into v_appointment_id;

  return query
  select
    v_appointment_id,
    v_client_id,
    v_service.id,
    v_service.name,
    p_date,
    p_time,
    v_service.duration,
    'Pendente'::text;
end;
$$;

-- Revoga acesso público/anon/authenticated à RPC e às triggers/funções internas
revoke all on function public.book_appointment(uuid, date, time, text, text, text) from public, anon, authenticated;
grant execute on function public.book_appointment(uuid, date, time, text, text, text) to service_role;

revoke all on function public.prevent_appointment_overlap() from public, anon, authenticated;
revoke all on function public.touch_updated_at() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 4. RLS estritamente fechado (zero políticas públicas ou anônimas)
-- -----------------------------------------------------------------------------

alter table public.services enable row level security;
alter table public.clients enable row level security;
alter table public.appointments enable row level security;
alter table public.finances enable row level security;
alter table public.posts enable row level security;
alter table public.settings enable row level security;

revoke all on table public.services from anon, authenticated;
revoke all on table public.clients from anon, authenticated;
revoke all on table public.appointments from anon, authenticated;
revoke all on table public.finances from anon, authenticated;
revoke all on table public.posts from anon, authenticated;
revoke all on table public.settings from anon, authenticated;

grant all on table public.services to service_role;
grant all on table public.clients to service_role;
grant all on table public.appointments to service_role;
grant all on table public.finances to service_role;
grant all on table public.posts to service_role;
grant all on table public.settings to service_role;

-- -----------------------------------------------------------------------------
-- 5. Bucket privado de imagens (sem políticas públicas no Storage)
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media-images',
  'media-images',
  false,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
