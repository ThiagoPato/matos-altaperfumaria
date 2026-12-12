import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react'
import type { StoreSettings } from '../data/defaults'
import { whatsappLink } from '../lib/settings'
import { supabase } from '../lib/supabase'
import type { CartLine } from './Catalog'

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const currencyUsd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
type Quote = { discount_name: string; discount_amount: number; coupon_code: string | null } | null
type OrderResultData = { order_number: string; items: Array<{ name: string; quantity: number; line_total: number }>; coupon_code: string | null; subtotal: number; discount_amount: number; total: number }
type OrderResult = OrderResultData | null

export default function CartDrawer({ open, onClose, lines, onQuantity, onRemove, onClear, settings, mode = 'drawer' }: { open: boolean; onClose: () => void; lines: CartLine[]; onQuantity: (id: string, quantity: number) => void; onRemove: (id: string) => void; onClear: () => void; settings: StoreSettings; mode?: 'drawer' | 'page' }) {
  const [code, setCode] = useState('')
  const [quote, setQuote] = useState<Quote>(null)
  const [couponMessage, setCouponMessage] = useState('')
  const [couponBusy, setCouponBusy] = useState(false)
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [customerNotes, setCustomerNotes] = useState('')
  const [orderBusy, setOrderBusy] = useState(false)
  const [orderError, setOrderError] = useState('')
  const [orderResult, setOrderResult] = useState<OrderResult>(null)
  const subtotal = useMemo(() => lines.reduce((sum, line) => sum + Number(line.product.price) * line.quantity, 0), [lines])
  const discount = Math.min(subtotal, quote?.discount_amount ?? 0)
  const total = Math.max(0, subtotal - discount)
  const count = lines.reduce((sum, line) => sum + line.quantity, 0)
  const checkoutStep = orderResult ? 3 : (customerName.trim() || customerPhone.trim() || customerEmail.trim() || customerNotes.trim()) ? 2 : 1

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    const previousOverflow = document.body.style.overflow
    document.addEventListener('keydown', onKey)
    if (mode === 'drawer') document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      if (mode === 'drawer') document.body.style.overflow = previousOverflow
    }
  }, [open, onClose, mode])
  useEffect(() => { setQuote(null); setCouponMessage('') }, [lines])
  useEffect(() => {
    if (!open || code.trim() || lines.length === 0 || !supabase) return
    let current = true
    const cart = lines.map(({ product, quantity }) => ({ product_id: product.id, quantity }))
    void supabase.rpc('quote_cart_discount', { p_code: null, p_items: cart }).then(({ data }) => {
      const result = data as { valid?: boolean; discount_name?: string; discount_amount?: number; coupon_code?: string | null } | null
      if (current && result?.valid) {
        setQuote({ discount_name: result.discount_name || 'Promoção', discount_amount: Number(result.discount_amount), coupon_code: result.coupon_code || null })
        setCouponMessage(`Promoção aplicada: ${result.discount_name}`)
      }
    })
    return () => { current = false }
  }, [open, lines, code])

  async function applyCoupon() {
    if (!code.trim() || lines.length === 0) return
    if (!supabase) { setCouponMessage('Conecte o Supabase para validar cupons.'); return }
    setCouponBusy(true); setCouponMessage('')
    const cart = lines.map(({ product, quantity }) => ({ product_id: product.id, quantity }))
    const { data, error } = await supabase.rpc('quote_cart_discount', { p_code: code.trim(), p_items: cart })
    setCouponBusy(false)
    const result = data as { valid?: boolean; message?: string; discount_name?: string; discount_amount?: number; coupon_code?: string | null } | null
    if (error || !result?.valid) { setQuote(null); setCouponMessage(result?.message || 'Cupom inválido, expirado ou indisponível.'); return }
    setQuote({ discount_name: result.discount_name || 'Desconto', discount_amount: Number(result.discount_amount), coupon_code: result.coupon_code || null })
    setCouponMessage(`Cupom aplicado: ${result.discount_name}`)
  }

  async function submitOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) { setOrderError('O Supabase ainda não está conectado. Você pode enviar a cotação diretamente pelo WhatsApp.'); return }
    setOrderBusy(true); setOrderError('')
    const items = lines.map(({ product, quantity }) => ({ product_id: product.id, quantity }))
    const { data, error } = await supabase.rpc('create_store_order', {
      p_customer_name: customerName,
      p_customer_phone: customerPhone,
      p_customer_email: customerEmail || null,
      p_customer_notes: customerNotes,
      p_coupon_code: code.trim() || null,
      p_items: items,
    })
    setOrderBusy(false)
    const result = data as (OrderResultData & { success?: boolean; message?: string }) | null
    if (error) {
      const errorCode = error.code ? ` (${error.code})` : ''
      console.error('create_store_order failed', { code: error.code, message: error.message, details: error.details, hint: error.hint })
      setOrderError(`O Supabase recusou o pedido${errorCode}: ${error.message}`)
      return
    }
    if (!result?.success) { setOrderError(result?.message || 'Não foi possível registrar o pedido.'); return }
    setOrderResult(result)
    onClear()
  }

  const orderMessage = useMemo(() => {
    if (orderResult) {
      const itemText = orderResult.items.map((item) => `• ${item.quantity}x ${item.name} — ${currency.format(Number(item.line_total))}`).join('\n')
      return `Olá! Acabei de registrar o pedido ${orderResult.order_number}.\n\n${itemText}\n\nSubtotal: ${currency.format(Number(orderResult.subtotal))}${Number(orderResult.discount_amount) ? `\nDesconto${orderResult.coupon_code ? ` (${orderResult.coupon_code})` : ''}: −${currency.format(Number(orderResult.discount_amount))}` : ''}\nTotal: ${currency.format(Number(orderResult.total))}\n\nNome: ${customerName}\nWhatsApp: ${customerPhone}${customerEmail ? `\nE-mail: ${customerEmail}` : ''}${customerNotes ? `\nObservações: ${customerNotes}` : ''}`
    }
    const itemText = lines.map((line) => `• ${line.quantity}x ${line.product.name} — ${currency.format(Number(line.product.price) * line.quantity)}`).join('\n')
    return `Olá! Gostaria de fazer este pedido:\n\n${itemText}\n\nSubtotal: ${currency.format(subtotal)}${discount ? `\nDesconto${quote?.coupon_code ? ` (${quote.coupon_code})` : ''}: −${currency.format(discount)}` : ''}\nTotal: ${currency.format(total)}`
  }, [lines, subtotal, discount, total, quote, orderResult, customerName, customerPhone, customerEmail, customerNotes])

  return <>{mode === 'drawer' && <button className={`cart-backdrop ${open ? 'is-open' : ''}`} aria-label="Fechar carrinho" tabIndex={open ? 0 : -1} onClick={onClose} />}<aside className={`cart-drawer ${mode === 'page' ? 'cart-page-drawer is-open' : open ? 'is-open' : ''}`} aria-hidden={mode === 'page' ? false : !open} inert={mode === 'drawer' ? !open : false} aria-label="Carrinho de compras"><header className="cart-header"><div><span className="eyebrow dark-eyebrow">SUA SELEÇÃO</span><h2>Carrinho <small>({count})</small></h2></div><button className="icon-button cart-close" onClick={onClose} aria-label="Fechar carrinho"><X /></button></header>
    <nav className="checkout-progress" aria-label="Etapas do pedido" data-step={checkoutStep}><span className={checkoutStep >= 1 ? 'active' : ''}><i>1</i>Carrinho</span><b /><span className={checkoutStep >= 2 ? 'active' : ''}><i>2</i>Seus Dados</span><b /><span className={checkoutStep >= 3 ? 'active' : ''}><i>3</i>Pedido Enviado</span></nav><div className="cart-body">{orderResult ? <div className="order-success"><span className="order-success-mark">✓</span><p className="eyebrow dark-eyebrow">PEDIDO REGISTRADO</p><h3>{orderResult.order_number}</h3><p>Recebemos seu pedido e entraremos em contato para confirmar disponibilidade e frete.</p><div className="success-order-summary"><strong>Resumo do pedido</strong>{orderResult.items.map((item, index) => <span key={item.name + index}>{item.quantity} × {item.name}<b>{currency.format(Number(item.line_total))}</b></span>)}<span>Subtotal<b>{currency.format(Number(orderResult.subtotal))}</b></span>{Number(orderResult.discount_amount) > 0 && <span>Desconto<b>−{currency.format(Number(orderResult.discount_amount))}</b></span>}<span className="success-order-total">Total<b>{currency.format(Number(orderResult.total))}</b></span></div><a className="button button-gold" href={whatsappLink(settings, orderMessage)} target="_blank" rel="noreferrer">Enviar resumo no WhatsApp <ArrowRight size={15} /></a></div> : lines.length ? <>{lines.map(({ product, quantity }) => <article className="cart-line" key={product.id}><div className="cart-thumb">{product.product_media[0]?.media_type === 'image' ? <img src={product.product_media[0].url} alt="" loading="lazy" decoding="async" /> : <span>M</span>}</div><div className="cart-line-info"><span className="cart-line-category">{product.category}</span><h3>{product.name}</h3>{product.base_currency === 'USD' && <small className="price-base">Valor em dólar: {currencyUsd.format(Number(product.base_price))}</small>}<strong className="cart-line-price">Valor em real: {currency.format(Number(product.price))}</strong><div className="quantity-control"><button aria-label={`Diminuir ${product.name}`} onClick={() => onQuantity(product.id, quantity - 1)}><Minus size={12} /></button><span>{quantity}</span><button aria-label={`Aumentar ${product.name}`} onClick={() => onQuantity(product.id, quantity + 1)}><Plus size={12} /></button><button className="remove-item" aria-label={`Remover ${product.name}`} onClick={() => onRemove(product.id)}><Trash2 size={13} /></button></div></div></article>)}<button className="clear-cart" onClick={() => { onClear(); setQuote(null); setCode('') }}>Limpar carrinho</button></> : <div className="cart-empty"><ShoppingBag size={26} /><h3>Seu carrinho está vazio</h3><p>Quando uma fragrância chamar sua atenção, ela estará aqui.</p><button className="button button-gold" onClick={onClose}>Explorar curadoria <ArrowRight size={15} /></button></div>}</div>
    {lines.length > 0 && !orderResult && <div className="cart-summary"><div className="coupon-form"><label htmlFor="coupon-code">CUPOM DE DESCONTO</label><div><input id="coupon-code" value={code} onChange={(event) => { setCode(event.target.value.toUpperCase()); setQuote(null); setCouponMessage('') }} placeholder="Digite o código" /><button onClick={() => void applyCoupon()} disabled={couponBusy || !code.trim()}>{couponBusy ? '…' : 'Aplicar'}</button></div>{couponMessage && <p role="status" className={quote ? 'coupon-success' : 'coupon-error'}>{couponMessage}</p>}</div><div className="summary-row"><span>Subtotal</span><strong>{currency.format(subtotal)}</strong></div>{discount > 0 && <div className="summary-row discount-row"><span>Desconto {quote?.coupon_code && `(${quote.coupon_code})`}</span><strong>−{currency.format(discount)}</strong></div>}<div className="summary-row total-row"><span>Total do pedido</span><strong>{currency.format(total)}</strong></div><form className="order-form" onSubmit={(event) => void submitOrder(event)}><label>SEUS DADOS PARA O PEDIDO</label><input value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="Nome completo" autoComplete="name" required minLength={2} maxLength={120} /><input value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} placeholder="WhatsApp com DDD" type="tel" autoComplete="tel" required minLength={10} maxLength={20} /><input value={customerEmail} onChange={(event) => setCustomerEmail(event.target.value)} placeholder="E-mail (opcional)" type="email" autoComplete="email" maxLength={254} /><textarea value={customerNotes} onChange={(event) => setCustomerNotes(event.target.value)} placeholder="Observações (opcional)" maxLength={500} rows={2} />{orderError && <p className="order-error" role="alert">{orderError}</p>}{supabase ? <button className="button button-gold checkout-button" type="submit" disabled={orderBusy}>{orderBusy ? 'Registrando pedido…' : 'Registrar pedido'} <ArrowRight size={16} /></button> : <a className="button button-gold checkout-button" href={whatsappLink(settings, orderMessage)} target="_blank" rel="noreferrer">Continuar pelo WhatsApp <ArrowRight size={16} /></a>}</form><small className="checkout-note">Após registrar, você poderá enviar o resumo pelo WhatsApp. Frete combinado à parte.</small></div>}
  </aside></>
}

