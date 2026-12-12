-- Parte 2: cotação segura de promoção/cupom para o carrinho.
-- Execute depois do schema inicial no SQL Editor do Supabase.
-- O navegador envia somente IDs e quantidades; preços e valor do desconto são
-- calculados novamente no banco a partir dos dados atuais.

create or replace function public.quote_cart_discount(
  p_code text,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_subtotal numeric(12,2);
  v_discount public.discounts%rowtype;
  v_eligible numeric(12,2);
  v_amount numeric(12,2);
  v_cart_count integer;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    return jsonb_build_object('valid', false, 'message', 'Adicione um perfume ao carrinho.');
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_items) as item(value)
    where coalesce((value ->> 'quantity')::integer, 0) < 1
       or coalesce((value ->> 'quantity')::integer, 0) > 99
  ) then
    return jsonb_build_object('valid', false, 'message', 'Quantidade inválida no carrinho.');
  end if;

  select count(*) into v_cart_count
  from jsonb_array_elements(p_items) as item(value)
  join public.products p on p.id = (value ->> 'product_id')::uuid
  where p.is_active;

  if v_cart_count <> jsonb_array_length(p_items) then
    return jsonb_build_object('valid', false, 'message', 'Um produto do carrinho não está mais disponível.');
  end if;

  if exists (
    select 1
    from (
      select (value ->> 'product_id')::uuid as product_id,
        sum((value ->> 'quantity')::integer) as quantity
      from jsonb_array_elements(p_items) as item(value)
      group by 1
    ) requested
    join public.products p on p.id = requested.product_id
    where p.availability = 'ready_to_ship' and p.stock < requested.quantity
  ) then
    return jsonb_build_object('valid', false, 'message', 'Estoque insuficiente para um produto do carrinho.');
  end if;

  select coalesce(sum(p.price * (value ->> 'quantity')::integer), 0)::numeric(12,2)
    into v_subtotal
  from jsonb_array_elements(p_items) as item(value)
  join public.products p on p.id = (value ->> 'product_id')::uuid;

  select d.* into v_discount
  from public.discounts d
  where d.is_active
    and (
      (nullif(trim(p_code), '') is null and d.code is null)
      or (nullif(trim(p_code), '') is not null and lower(d.code) = lower(trim(p_code)))
    )
    and (d.starts_at is null or d.starts_at <= now())
    and (d.ends_at is null or d.ends_at > now())
    and (d.max_redemptions is null or d.redemption_count < d.max_redemptions)
    and d.minimum_purchase <= v_subtotal
  order by d.value desc
  limit 1;

  if not found then
    return jsonb_build_object('valid', false, 'message', 'Cupom inválido, expirado ou indisponível.');
  end if;

  select coalesce(sum(p.price * (value ->> 'quantity')::integer), 0)::numeric(12,2)
    into v_eligible
  from jsonb_array_elements(p_items) as item(value)
  join public.products p on p.id = (value ->> 'product_id')::uuid
  where v_discount.applies_to = 'cart'
     or (v_discount.applies_to = 'product' and p.id = v_discount.product_id)
     or (v_discount.applies_to = 'category' and p.category = v_discount.category);

  if v_eligible <= 0 then
    return jsonb_build_object('valid', false, 'message', 'Este cupom não se aplica aos produtos do carrinho.');
  end if;

  v_amount := case
    when v_discount.discount_type = 'percent'
      then round(v_eligible * v_discount.value / 100, 2)
    else least(v_discount.value, v_eligible)
  end;

  return jsonb_build_object(
    'valid', true,
    'discount_name', v_discount.name,
    'discount_type', v_discount.discount_type,
    'discount_value', v_discount.value,
    'discount_amount', least(v_subtotal, v_amount),
    'coupon_code', v_discount.code,
    'subtotal', v_subtotal,
    'total', greatest(0, v_subtotal - least(v_subtotal, v_amount))
  );
end;
$$;

revoke all on function public.quote_cart_discount(text, jsonb) from public;
grant execute on function public.quote_cart_discount(text, jsonb) to anon, authenticated;

-- Execute este trecho depois de criar os buckets product-images e product-videos
-- no Dashboard. Os buckets são públicos para servir mídia do catálogo, mas só
-- uma sessão admin pode listar, enviar, alterar ou apagar arquivos.
drop policy if exists "Store admins read product media objects" on storage.objects;
create policy "Store admins read product media objects"
on storage.objects for select to authenticated
using (
  bucket_id in ('product-images', 'product-videos')
  and public.is_store_admin()
);

drop policy if exists "Store admins upload product media objects" on storage.objects;
create policy "Store admins upload product media objects"
on storage.objects for insert to authenticated
with check (
  bucket_id in ('product-images', 'product-videos')
  and public.is_store_admin()
);

drop policy if exists "Store admins update product media objects" on storage.objects;
create policy "Store admins update product media objects"
on storage.objects for update to authenticated
using (
  bucket_id in ('product-images', 'product-videos')
  and public.is_store_admin()
)
with check (
  bucket_id in ('product-images', 'product-videos')
  and public.is_store_admin()
);

drop policy if exists "Store admins delete product media objects" on storage.objects;
create policy "Store admins delete product media objects"
on storage.objects for delete to authenticated
using (
  bucket_id in ('product-images', 'product-videos')
  and public.is_store_admin()
);
