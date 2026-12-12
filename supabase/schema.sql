-- Schema inicial da Matos Alta Perfumaria.
-- Execute uma vez no SQL Editor do Supabase. Crie os buckets de Storage no
-- Dashboard e aplique as policies em part2-cart-coupons.sql depois.

create extension if not exists pgcrypto;

create or replace function public.is_store_admin()
returns boolean
language sql
stable
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

create table if not exists public.store_settings (
  id boolean primary key default true check (id = true),
  store_name text not null default 'Matos Alta Perfumaria',
  instagram_handle text not null default '@matosaltaperfumaria',
  instagram_url text not null default 'https://instagram.com/matosaltaperfumaria',
  whatsapp_number text not null default '+55 99 8124-3085',
  support_email text not null default '',
  tagline text not null default 'Sua assinatura olfativa exclusiva',
  subtitle text not null default 'Perfumes importados & nicho • Pronta entrega & encomendas • Enviamos para todo o Brasil',
  editorial_line text not null default 'O luxo que você sente. A exclusividade que te define.',
  cta_text text not null default 'Encontre sua fragrância',
  shipping_text text not null default 'Uma curadoria especial, entregue em todo o Brasil.',
  whatsapp_message text not null default 'Olá! Gostaria de conhecer a curadoria da Matos Alta Perfumaria.',
  accent_color text not null default '#c8a66a',
  updated_at timestamptz not null default now()
);

insert into public.store_settings (id) values (true) on conflict (id) do nothing;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  category text not null default 'Importados',
  price numeric(12,2) not null check (price >= 0),
  compare_at_price numeric(12,2) check (compare_at_price is null or compare_at_price >= 0),
  availability text not null default 'ready_to_ship' check (availability in ('ready_to_ship', 'preorder')),
  olfactive_families text[] not null default '{}',
  top_notes text[] not null default '{}',
  heart_notes text[] not null default '{}',
  base_notes text[] not null default '{}',
  stock integer not null default 0 check (stock >= 0),
  is_active boolean not null default true,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_active_featured_idx on public.products (is_active, is_featured);
create index if not exists products_category_idx on public.products (category);

create table if not exists public.product_media (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  media_type text not null check (media_type in ('image', 'video')),
  storage_bucket text not null,
  storage_path text not null,
  alt_text text not null default '',
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (storage_bucket, storage_path)
);

create index if not exists product_media_product_position_idx on public.product_media (product_id, position);

create table if not exists public.discounts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text,
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  value numeric(12,2) not null check (value > 0),
  applies_to text not null default 'cart' check (applies_to in ('cart', 'product', 'category')),
  product_id uuid references public.products(id) on delete cascade,
  category text,
  minimum_purchase numeric(12,2) not null default 0 check (minimum_purchase >= 0),
  starts_at timestamptz,
  ends_at timestamptz,
  max_redemptions integer check (max_redemptions is null or max_redemptions > 0),
  redemption_count integer not null default 0 check (redemption_count >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (discount_type <> 'percent' or value <= 100),
  check (ends_at is null or starts_at is null or ends_at > starts_at),
  check (
    (applies_to = 'product' and product_id is not null)
    or (applies_to = 'category' and category is not null)
    or applies_to = 'cart'
  )
);

create unique index if not exists discounts_code_unique on public.discounts (lower(code)) where code is not null;

create sequence if not exists public.order_number_seq start 1;
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('MAT-' || to_char(now(), 'YYMMDD') || '-' || lpad(nextval('public.order_number_seq')::text, 5, '0')),
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  customer_notes text not null default '',
  items jsonb not null check (jsonb_typeof(items) = 'array'),
  coupon_code text,
  subtotal numeric(12,2) not null check (subtotal >= 0),
  discount_amount numeric(12,2) not null default 0 check (discount_amount >= 0),
  total numeric(12,2) not null check (total >= 0),
  status text not null default 'new' check (status in ('new', 'preparing', 'shipped', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (status);

create table if not exists public.sync_logs (
  id uuid primary key default gen_random_uuid(),
  status text not null check (status in ('pending', 'synced', 'error')),
  message text not null default '',
  commit_sha text,
  created_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists store_settings_updated_at on public.store_settings;
create trigger store_settings_updated_at before update on public.store_settings for each row execute function public.set_updated_at();
drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at before update on public.products for each row execute function public.set_updated_at();
drop trigger if exists discounts_updated_at on public.discounts;
create trigger discounts_updated_at before update on public.discounts for each row execute function public.set_updated_at();
drop trigger if exists orders_updated_at on public.orders;
create trigger orders_updated_at before update on public.orders for each row execute function public.set_updated_at();

alter table public.store_settings enable row level security;
alter table public.products enable row level security;
alter table public.product_media enable row level security;
alter table public.discounts enable row level security;
alter table public.orders enable row level security;
alter table public.sync_logs enable row level security;

revoke all on public.store_settings, public.products, public.product_media, public.discounts, public.orders, public.sync_logs from anon, authenticated;
grant select on public.store_settings, public.products, public.product_media, public.discounts to anon, authenticated;
grant update, insert, delete on public.store_settings, public.products, public.product_media, public.discounts to authenticated;
grant select, insert, update, delete on public.orders, public.sync_logs to authenticated;

drop policy if exists "Public can read store settings" on public.store_settings;
create policy "Public can read store settings" on public.store_settings for select to anon, authenticated using (true);
drop policy if exists "Admins update store settings" on public.store_settings;
create policy "Admins update store settings" on public.store_settings for update to authenticated using (public.is_store_admin()) with check (public.is_store_admin());

drop policy if exists "Public can read active products" on public.products;
create policy "Public can read active products" on public.products for select to anon using (is_active = true);
drop policy if exists "Signed-in users read products" on public.products;
create policy "Signed-in users read products" on public.products for select to authenticated using (is_active = true or public.is_store_admin());
drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products" on public.products for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());

drop policy if exists "Public can read media for active products" on public.product_media;
create policy "Public can read media for active products" on public.product_media for select to anon using (exists (select 1 from public.products p where p.id = product_id and p.is_active = true));
drop policy if exists "Signed-in users read product media" on public.product_media;
create policy "Signed-in users read product media" on public.product_media for select to authenticated using (public.is_store_admin() or exists (select 1 from public.products p where p.id = product_id and p.is_active = true));
drop policy if exists "Admins manage product media" on public.product_media;
create policy "Admins manage product media" on public.product_media for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());

drop policy if exists "Public can read active public discounts" on public.discounts;
create policy "Public can read active public discounts" on public.discounts for select to anon, authenticated using (code is null and is_active = true and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()));
drop policy if exists "Admins manage discounts" on public.discounts;
create policy "Admins manage discounts" on public.discounts for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());

drop policy if exists "Admins manage orders" on public.orders;
create policy "Admins manage orders" on public.orders for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());
drop policy if exists "Admins manage sync logs" on public.sync_logs;
create policy "Admins manage sync logs" on public.sync_logs for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());
