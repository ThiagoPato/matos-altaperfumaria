-- Parte 3: grava pedidos públicos com preço/estoque validados no banco.
-- Execute depois do schema inicial e de supabase/part2-cart-coupons.sql.

create or replace function public.create_store_order(
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_customer_notes text,
  p_coupon_code text,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := trim(coalesce(p_customer_name, ''));
  v_phone text := trim(coalesce(p_customer_phone, ''));
  v_email text := nullif(trim(coalesce(p_customer_email, '')), '');
  v_notes text := trim(coalesce(p_customer_notes, ''));
  v_subtotal numeric(12,2);
  v_discount numeric(12,2) := 0;
  v_coupon text;
  v_quote jsonb;
  v_items_snapshot jsonb;
  v_usd_rate numeric(12,6) := 0;
  v_order public.orders%rowtype;
begin
  if length(v_name) < 2 or length(v_name) > 120 then
    return jsonb_build_object('success', false, 'message', 'Informe seu nome para continuar.');
  end if;
  if length(regexp_replace(v_phone, '[^0-9]', '', 'g')) < 10
    or length(regexp_replace(v_phone, '[^0-9]', '', 'g')) > 15 then
    return jsonb_build_object('success', false, 'message', 'Confira o número de WhatsApp informado.');
  end if;
  if v_email is not null and (length(v_email) > 254 or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$') then
    return jsonb_build_object('success', false, 'message', 'Confira o e-mail informado.');
  end if;
  if length(v_notes) > 500 then
    return jsonb_build_object('success', false, 'message', 'As observações podem ter até 500 caracteres.');
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array'
    or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 50 then
    return jsonb_build_object('success', false, 'message', 'O carrinho está vazio ou inválido.');
  end if;

  -- Serializa a leitura dos produtos até a inserção do pedido para evitar validar
  -- preço/estoque contra alterações concorrentes durante esta transação.
  perform p.id
  from public.products p
  where p.id in (
    select (value ->> 'product_id')::uuid
    from jsonb_array_elements(p_items) as item(value)
  )
  order by p.id
  for update;

  if exists (
    select 1
    from jsonb_array_elements(p_items) as item(value)
    where coalesce((value ->> 'quantity')::integer, 0) < 1
      or coalesce((value ->> 'quantity')::integer, 0) > 99
  ) then
    return jsonb_build_object('success', false, 'message', 'Uma quantidade no carrinho é inválida.');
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
    where not p.is_active
       or (p.availability = 'ready_to_ship' and p.stock < requested.quantity)
  ) or (
    select count(*)
    from jsonb_array_elements(p_items) as item(value)
    join public.products p on p.id = (value ->> 'product_id')::uuid
  ) <> jsonb_array_length(p_items) then
    return jsonb_build_object('success', false, 'message', 'Um produto do carrinho não está disponível na quantidade escolhida.');
  end if;

  select coalesce(sum(p.price * (value ->> 'quantity')::integer), 0)::numeric(12,2)
    into v_subtotal
  from jsonb_array_elements(p_items) as item(value)
  join public.products p on p.id = (value ->> 'product_id')::uuid;

  v_quote := public.quote_cart_discount(nullif(trim(coalesce(p_coupon_code, '')), ''), p_items);
  if coalesce((v_quote ->> 'valid')::boolean, false) then
    v_discount := least(v_subtotal, coalesce((v_quote ->> 'discount_amount')::numeric, 0));
    v_coupon := nullif(v_quote ->> 'coupon_code', '');
  elsif nullif(trim(coalesce(p_coupon_code, '')), '') is not null then
    return jsonb_build_object('success', false, 'message', coalesce(v_quote ->> 'message', 'Cupom inválido.'));
  end if;

  select coalesce(s.usd_rate, 0) into v_usd_rate from public.store_settings s where s.id = true;

  select jsonb_agg(jsonb_build_object(
    'product_id', p.id,
    'name', p.name,
    'slug', p.slug,
    'category', p.category,
    'base_currency', p.base_currency,
    'base_price', p.base_price,
    'usd_rate', case when p.base_currency = 'USD' then v_usd_rate else null end,
    'quantity', (value ->> 'quantity')::integer,
    'unit_price', p.price,
    'line_total', p.price * (value ->> 'quantity')::integer
  ) order by p.name)
    into v_items_snapshot
  from jsonb_array_elements(p_items) as item(value)
  join public.products p on p.id = (value ->> 'product_id')::uuid;

  insert into public.orders (
    customer_name, customer_phone, customer_email, customer_notes, items,
    coupon_code, subtotal, discount_amount, total, status
  ) values (
    v_name,
    regexp_replace(v_phone, '[^0-9+]', '', 'g'),
    v_email,
    v_notes,
    v_items_snapshot,
    v_coupon,
    v_subtotal,
    v_discount,
    greatest(0, v_subtotal - v_discount),
    'new'
  ) returning * into v_order;

  return jsonb_build_object(
    'success', true,
    'order_id', v_order.id,
    'order_number', v_order.order_number,
    'items', v_order.items,
    'coupon_code', v_order.coupon_code,
    'subtotal', v_order.subtotal,
    'discount_amount', v_order.discount_amount,
    'total', v_order.total,
    'status', v_order.status
  );
end;
$$;

revoke all on function public.create_store_order(text, text, text, text, text, jsonb) from public;
grant execute on function public.create_store_order(text, text, text, text, text, jsonb) to anon, authenticated;
