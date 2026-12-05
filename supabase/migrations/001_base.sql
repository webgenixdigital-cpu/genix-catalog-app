-- Genix Catalog: base (contas, catálogos, itens, pedidos de PDF do Atacado)
-- Rodar no SQL Editor do Supabase do projeto genix-catalog.

create extension if not exists pgcrypto;

-- Linhas de produto
do $$ begin
  create type catalog_line as enum ('beauty', 'vitrine', 'atacado', 'pro');
exception when duplicate_object then null; end $$;

do $$ begin
  create type subscription_status as enum ('trial', 'active', 'overdue', 'canceled');
exception when duplicate_object then null; end $$;

-- Slugs que nunca viram catálogo (subdomínios do sistema)
create table if not exists reserved_slugs (slug text primary key);
insert into reserved_slugs (slug) values
  ('www'),('app'),('api'),('painel'),('admin'),('genix'),('mail'),('email'),('blog'),
  ('ajuda'),('suporte'),('status'),('cdn'),('docs'),('static'),('c'),('entrar'),('cadastro'),('auth')
on conflict do nothing;

create table if not exists catalogs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  line catalog_line not null,
  profile text not null default 'servicos' check (profile in ('servicos', 'corretor')),
  slug text not null unique check (slug ~ '^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$' and slug not like '%--%'),
  name text not null check (char_length(name) between 2 and 80),
  tagline text not null default '' check (char_length(tagline) <= 140),
  color text not null default '#334539' check (color ~ '^#[0-9a-fA-F]{6}$'),
  cover_path text,
  avatar_path text,
  links jsonb not null default '{}'::jsonb,         -- wa, tel, ig, rota, mail, site
  creci text not null default '' check (char_length(creci) <= 40),
  view_mode text not null default 'lista' check (view_mode in ('lista', 'cards', 'semfoto')),
  -- 7 dias de acesso grátis ao painel para montar o catálogo
  trial_ends_at timestamptz not null default (now() + interval '7 days'),
  subscription subscription_status not null default 'trial',
  plan_period text check (plan_period in ('mensal', 'anual')),
  paid_until timestamptz,
  asaas_customer_id text,
  asaas_subscription_id text,
  agenda_linked boolean not null default false,
  custom_domain text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- 1 catálogo por conta (evita recomeçar os 7 dias grátis criando outro catálogo)
create unique index if not exists catalogs_owner_idx on catalogs(owner_id);

create table if not exists catalog_items (
  id uuid primary key default gen_random_uuid(),
  catalog_id uuid not null references catalogs(id) on delete cascade,
  position int not null default 0,
  name text not null check (char_length(name) between 1 and 120),
  price text not null default '' check (char_length(price) <= 40),
  detail text not null default '' check (char_length(detail) <= 160),
  photos text[] not null default '{}' check (cardinality(photos) <= 5),
  created_at timestamptz not null default now()
);
create index if not exists catalog_items_catalog_idx on catalog_items(catalog_id, position);

-- Atacado: catálogo montado pela equipe a partir do PDF (até 3 ajustes)
create table if not exists pdf_requests (
  id uuid primary key default gen_random_uuid(),
  catalog_id uuid not null unique references catalogs(id) on delete cascade,
  file_path text not null,
  status text not null default 'producao' check (status in ('producao', 'aprovacao', 'ajuste', 'proprio', 'aprovado')),
  adjustments_used int not null default 0 check (adjustments_used between 0 and 3),
  last_note text not null default '',
  due_at timestamptz not null default (now() + interval '1 day'),
  updated_at timestamptz not null default now()
);

-- Regras de acesso ----------------------------------------------------------

-- Pode editar: dono, e (assinatura ativa ou ainda dentro dos 7 dias)
create or replace function can_edit_catalog(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from catalogs c
    where c.id = cid and c.owner_id = auth.uid()
      and (c.subscription = 'active' or now() < c.trial_ends_at)
  );
$$;

-- Público: só catálogo com assinatura ativa
create or replace function is_catalog_public(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from catalogs c where c.id = cid and c.subscription = 'active');
$$;

-- Itens: no máximo 1 foto, exceto perfil corretor (até 5); Vitrine até 30 itens
create or replace function check_item_rules() returns trigger
language plpgsql security definer set search_path = public as $$
declare c catalogs; n int;
begin
  select * into c from catalogs where id = new.catalog_id;
  if cardinality(new.photos) > (case when c.line = 'pro' and c.profile = 'corretor' then 5 else 1 end) then
    raise exception 'Limite de fotos por item excedido';
  end if;
  if tg_op = 'INSERT' and c.line = 'vitrine' then
    select count(*) into n from catalog_items where catalog_id = new.catalog_id;
    if n >= 30 then raise exception 'A Vitrine aceita até 30 produtos'; end if;
  end if;
  return new;
end $$;
drop trigger if exists catalog_items_rules on catalog_items;
create trigger catalog_items_rules before insert or update on catalog_items
  for each row execute function check_item_rules();

-- O dono não altera campos de cobrança nem o prazo grátis pelo navegador
create or replace function protect_billing_fields() returns trigger
language plpgsql as $$
begin
  if auth.role() = 'authenticated' then
    if tg_op = 'INSERT' then
      new.trial_ends_at := now() + interval '7 days';
      new.subscription := 'trial';
      new.plan_period := null;
      new.paid_until := null;
      new.asaas_customer_id := null;
      new.asaas_subscription_id := null;
      new.agenda_linked := false;
      new.custom_domain := null;
    else
      new.trial_ends_at := old.trial_ends_at;
      new.subscription := old.subscription;
      new.plan_period := old.plan_period;
      new.paid_until := old.paid_until;
      new.asaas_customer_id := old.asaas_customer_id;
      new.asaas_subscription_id := old.asaas_subscription_id;
      new.owner_id := old.owner_id;
      new.line := old.line;
      new.slug := old.slug;
      new.agenda_linked := old.agenda_linked;
      new.custom_domain := old.custom_domain;
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists catalogs_protect on catalogs;
create trigger catalogs_protect before insert or update on catalogs
  for each row execute function protect_billing_fields();

alter table reserved_slugs enable row level security;
alter table catalogs enable row level security;
alter table catalog_items enable row level security;
alter table pdf_requests enable row level security;

drop policy if exists "reserved read" on reserved_slugs;
create policy "reserved read" on reserved_slugs for select using (true);

drop policy if exists "dono lê" on catalogs;
create policy "dono lê" on catalogs for select using (owner_id = auth.uid());
drop policy if exists "dono cria" on catalogs;
create policy "dono cria" on catalogs for insert with check (
  owner_id = auth.uid() and subscription = 'trial'
  and not exists (select 1 from reserved_slugs r where r.slug = catalogs.slug)
);
drop policy if exists "dono edita no prazo" on catalogs;
create policy "dono edita no prazo" on catalogs for update using (can_edit_catalog(id)) with check (owner_id = auth.uid());

drop policy if exists "itens: dono lê" on catalog_items;
create policy "itens: dono lê" on catalog_items for select using (
  exists (select 1 from catalogs c where c.id = catalog_id and c.owner_id = auth.uid())
);
drop policy if exists "itens: dono escreve no prazo" on catalog_items;
create policy "itens: dono escreve no prazo" on catalog_items for all
  using (can_edit_catalog(catalog_id)) with check (can_edit_catalog(catalog_id));

drop policy if exists "pdf: dono lê" on pdf_requests;
create policy "pdf: dono lê" on pdf_requests for select using (
  exists (select 1 from catalogs c where c.id = catalog_id and c.owner_id = auth.uid())
);
-- escrita do pdf_requests só pelo servidor (service role), com as regras de ajuste

-- Leitura pública: só campos de exibição, só com assinatura ativa (nunca dados de cobrança)
create or replace function public_catalog(p_slug text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'line', c.line, 'profile', c.profile, 'slug', c.slug, 'name', c.name, 'tagline', c.tagline,
    'color', c.color, 'cover_path', c.cover_path, 'avatar_path', c.avatar_path, 'links', c.links,
    'creci', c.creci, 'view_mode', c.view_mode, 'agenda_linked', c.agenda_linked,
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'name', i.name, 'price', i.price,
        'detail', i.detail, 'photos', i.photos) order by i.position, i.created_at)
      from catalog_items i where i.catalog_id = c.id), '[]'::jsonb)
  )
  from catalogs c where c.slug = lower(p_slug) and c.subscription = 'active';
$$;
grant execute on function public_catalog(text) to anon, authenticated;

-- Cadastro: confere se o endereço está livre (sem expor os catálogos)
create or replace function slug_taken(p_slug text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from catalogs where slug = lower(p_slug))
      or exists (select 1 from reserved_slugs where slug = lower(p_slug));
$$;
grant execute on function slug_taken(text) to anon, authenticated;

-- Storage -------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('catalog-photos', 'catalog-photos', true, 1048576, array['image/webp','image/jpeg','image/png'])
on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('catalog-pdfs', 'catalog-pdfs', false, 31457280, array['application/pdf'])
on conflict (id) do nothing;

-- fotos: pasta = id do catálogo; só o dono, dentro do prazo, envia ou apaga
drop policy if exists "fotos: dono envia" on storage.objects;
create policy "fotos: dono envia" on storage.objects for insert to authenticated with check (
  bucket_id = 'catalog-photos' and can_edit_catalog(((storage.foldername(name))[1])::uuid)
);
drop policy if exists "fotos: dono apaga" on storage.objects;
create policy "fotos: dono apaga" on storage.objects for delete to authenticated using (
  bucket_id = 'catalog-photos' and can_edit_catalog(((storage.foldername(name))[1])::uuid)
);
drop policy if exists "pdf: dono envia" on storage.objects;
create policy "pdf: dono envia" on storage.objects for insert to authenticated with check (
  bucket_id = 'catalog-pdfs' and can_edit_catalog(((storage.foldername(name))[1])::uuid)
);
