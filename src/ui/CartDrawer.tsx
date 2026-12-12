import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react'
import type { StoreSettings } from '../data/defaults'
import { whatsappLink } from '../lib/settings'
import { supabase } from '../lib/supabase'
import type { CartLine } from './Catalog'

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
type Quote = { discount_name: string; discount_amount: number; coupon_code: string | null } | null

export default function CartDrawer({ open, onClose, lines, onQuantity, onRemove, onClear, settings }: { open: boolean; onClose: () => void; lines: CartLine[]; onQuantity: (id: string, quantity: number) => void; onRemove: (id: string) => void; onClear: () => void; settings: StoreSettings }) {
  const [code, setCode] = useState('')
  const [quote, setQuote] = useState<Quote>(null)
  const [couponMessage, setCouponMessage] = useState('')
  const [couponBusy, setCouponBusy] = useState(false)
  const subtotal = useMemo(() => lines.reduce((sum, line) => sum + Number(line.product.price) * line.quantity, 0), [lines])
  const discount = Math.min(subtotal, quote?.discount_amount ?? 0)
  const total = Math.max(0, subtotal - discount)
  const count = lines.reduce((sum, line) => sum + line.quantity, 0)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey); document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [open, onClose])
  useEffect(() => { setQuote(null); setCouponMessage('') }, [lines])
  useEffect(() => {
    if (!open || code.trim() || lines.length === 0 || !supabase) return
    let current = true
    const cart = lines.map(({ product, quantity }) => ({ product_id: product.id, quantity }))
    void supabase.rpc('quote_cart_discount', { p_code: null, p_items: cart }).then(({ data }) => {
      if (current && data?.valid) {
        setQuote({ discount_name: data.discount_name, discount_amount: Number(data.discount_amount), coupon_code: data.coupon_code })
        setCouponMessage(`Promoção aplicada: ${data.discount_name}`)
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
    if (error || !data?.valid) { setQuote(null); setCouponMessage(data?.message || 'Cupom inválido, expirado ou indisponível.'); return }
    setQuote({ discount_name: data.discount_name, discount_amount: Number(data.discount_amount), coupon_code: data.coupon_code })
    setCouponMessage(`Cupom aplicado: ${data.discount_name}`)
  }

  const orderMessage = useMemo(() => {
    const itemText = lines.map((line) => `• ${line.quantity}x ${line.product.name} — ${currency.format(Number(line.product.price) * line.quantity)}`).join('\n')
    return `Olá! Gostaria de fazer este pedido:\n\n${itemText}\n\nSubtotal: ${currency.format(subtotal)}${discount ? `\nDesconto${quote?.coupon_code ? ` (${quote.coupon_code})` : ''}: −${currency.format(discount)}` : ''}\nTotal: ${currency.format(total)}`
  }, [lines, subtotal, discount, total, quote])

  return <><button className={`cart-backdrop ${open ? 'is-open' : ''}`} aria-label="Fechar carrinho" tabIndex={open ? 0 : -1} onClick={onClose} /><aside className={`cart-drawer ${open ? 'is-open' : ''}`} aria-hidden={!open} inert={!open} aria-label="Carrinho de compras"><header className="cart-header"><div><span className="eyebrow dark-eyebrow">SUA SELEÇÃO</span><h2>Carrinho <small>({count})</small></h2></div><button className="icon-button cart-close" onClick={onClose} aria-label="Fechar carrinho"><X /></button></header>
    <div className="cart-body">{lines.length ? <>{lines.map(({ product, quantity }) => <article className="cart-line" key={product.id}><div className="cart-thumb">{product.product_media[0]?.media_type === 'image' ? <img src={product.product_media[0].url} alt="" /> : <span>M</span>}</div><div className="cart-line-info"><span className="cart-line-category">{product.category}</span><h3>{product.name}</h3><strong>{currency.format(Number(product.price))}</strong><div className="quantity-control"><button aria-label={`Diminuir ${product.name}`} onClick={() => onQuantity(product.id, quantity - 1)}><Minus size={12} /></button><span>{quantity}</span><button aria-label={`Aumentar ${product.name}`} onClick={() => onQuantity(product.id, quantity + 1)}><Plus size={12} /></button><button className="remove-item" aria-label={`Remover ${product.name}`} onClick={() => onRemove(product.id)}><Trash2 size={13} /></button></div></div></article>)}<button className="clear-cart" onClick={() => { onClear(); setQuote(null); setCode('') }}>Limpar carrinho</button></> : <div className="cart-empty"><ShoppingBag size={26} /><h3>Seu carrinho está vazio</h3><p>Quando uma fragrância chamar sua atenção, ela estará aqui.</p><button className="button button-gold" onClick={onClose}>Explorar curadoria <ArrowRight size={15} /></button></div>}</div>
    {lines.length > 0 && <div className="cart-summary"><div className="coupon-form"><label htmlFor="coupon-code">CUPOM DE DESCONTO</label><div><input id="coupon-code" value={code} onChange={(event) => { setCode(event.target.value.toUpperCase()); setQuote(null); setCouponMessage('') }} placeholder="Digite o código" /><button onClick={() => void applyCoupon()} disabled={couponBusy || !code.trim()}>{couponBusy ? '…' : 'Aplicar'}</button></div>{couponMessage && <p role="status" className={quote ? 'coupon-success' : 'coupon-error'}>{couponMessage}</p>}</div><div className="summary-row"><span>Subtotal</span><strong>{currency.format(subtotal)}</strong></div>{discount > 0 && <div className="summary-row discount-row"><span>Desconto {quote?.coupon_code && `(${quote.coupon_code})`}</span><strong>−{currency.format(discount)}</strong></div>}<div className="summary-row total-row"><span>Total do pedido</span><strong>{currency.format(total)}</strong></div><a className="button button-gold checkout-button" href={whatsappLink(settings, orderMessage)} target="_blank" rel="noreferrer">Continuar pelo WhatsApp <ArrowRight size={16} /></a><small className="checkout-note">O pedido será confirmado no atendimento. Frete combinado à parte.</small></div>}
  </aside></>
}
