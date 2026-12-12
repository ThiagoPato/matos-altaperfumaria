-- Parte 5: preços em moeda base, cotação USD/BRL e snapshot histórico dos pedidos.
-- Execute depois de schema.sql, Partes 2 e 4; em seguida execute a Parte 3 atualizada.

alter table public.products
  add column if not exists slug text,
  add column if not exists base_currency text not null default 'BRL',
  add column if not exists base_price numeric(12,2),
  add column if not exists base_compare_at_price numeric(12,2);

update public.products
set base_price = price
where base_price is null;

update public.products
set base_compare_at_price = compare_at_price
where base_compare_at_price is null and compare_at_price is not null;

update public.products
set slug = lower(trim(both '-' from regexp_replace(regexp_replace(name, '[^a-zA-Z0-9]+', '-', 'g'), '(^-|-$)', '', 'g')))
where slug is null or trim(slug) = '';

alter table public.products
  alter column base_price set not null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'products_base_currency_check') then
    alter table public.products add constraint products_base_currency_check
      check (base_currency in ('USD', 'BRL'));
  end if;
end
$$;

alter table public.store_settings
  add column if not exists usd_rate numeric(12,6) not null default 0,
  add column if not exists last_usd_sync timestamptz;

create or replace function public.apply_usd_rate(p_rate numeric, p_synced_at timestamptz default now())
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Not allowed to update the exchange rate';
  end if;
  if p_rate is null or p_rate < 0.01 or p_rate > 100 then
    raise exception 'Exchange rate is outside the accepted range';
  end if;

  update public.products
  set price = round(base_price * p_rate, 2),
      compare_at_price = case when base_compare_at_price is null then null else round(base_compare_at_price * p_rate, 2) end,
      updated_at = now()
  where base_currency = 'USD';
  get diagnostics v_count = row_count;

  update public.store_settings
  set usd_rate = p_rate,
      last_usd_sync = p_synced_at
  where id = true;

  return jsonb_build_object('rate', p_rate, 'last_usd_sync', p_synced_at, 'updated_products', v_count);
end;
$$;

revoke all on function public.apply_usd_rate(numeric, timestamptz) from public, anon, authenticated;
grant execute on function public.apply_usd_rate(numeric, timestamptz) to service_role;
