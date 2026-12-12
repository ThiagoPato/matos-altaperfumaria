import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { AlertTriangle, ArrowLeft, Check, CircleAlert, Info, LogOut, Package, RefreshCw, Save, Settings, Tag, Truck, X } from 'lucide-react'
import { defaultSettings, type StoreSettings } from '../data/defaults'
import { loadProducts, type Product } from '../lib/catalog'
import { IMAGE_LIMIT, VIDEO_LIMIT, type ValidatedMedia } from '../lib/media'
import { supabase } from '../lib/supabase'
import { fetchUsdQuote } from '../lib/usdRate'
import { MediaControls } from './Catalog'

type Tab = 'settings' | 'products' | 'discounts' | 'orders' | 'media'
type Discount = { id: string; name: string; code: string | null; discount_type: 'percent' | 'fixed'; value: number; applies_to: 'cart' | 'product' | 'category'; product_id: string | null; category: string | null; minimum_purchase: number; starts_at: string | null; ends_at: string | null; is_active: boolean; redemption_count: number }
type Order = { id: string; order_number: string; customer_name: string; customer_phone: string; customer_email: string | null; customer_notes: string; items: Array<{ name: string; quantity: number; unit_price: number; line_total: number; base_currency?: 'USD' | 'BRL'; base_price?: number; usd_rate?: number | null }>; coupon_code: string | null; subtotal: number; discount_amount: number; total: number; status: 'new' | 'preparing' | 'shipped' | 'completed' | 'cancelled'; created_at: string }
type ToastKind = 'success' | 'info' | 'warning' | 'error'
type AdminToast = { id: string; message: string; kind: ToastKind }
type ProductForm = { id?: string; name: string; slug: string; description: string; category: string; price: string; base_currency: 'USD' | 'BRL'; compare_at_price: string; availability: 'ready_to_ship' | 'preorder'; olfactive_families: string; top_notes: string; heart_notes: string; base_notes: string; stock: string; is_active: boolean; is_featured: boolean }
type DiscountForm = { id?: string; name: string; code: string; discount_type: 'percent' | 'fixed'; value: string; applies_to: 'cart' | 'product' | 'category'; product_id: string; category: string; minimum_purchase: string; is_active: boolean }

const emptyProduct: ProductForm = { name: '', slug: '', description: '', category: 'Importados', price: '', base_currency: 'BRL', compare_at_price: '', availability: 'ready_to_ship', olfactive_families: '', top_notes: '', heart_notes: '', base_notes: '', stock: '1', is_active: true, is_featured: false }
const emptyDiscount: DiscountForm = { name: '', code: '', discount_type: 'percent', value: '', applies_to: 'cart', product_id: '', category: '', minimum_purchase: '0', is_active: true }
const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const splitCsv = (value: string) => value.split(',').map((part) => part.trim()).filter(Boolean)

function describeExchangeRateError(error: unknown): string {
  if (error instanceof Error) return error.message
  if (error && typeof error === 'object') {
    const value = error as { message?: unknown; details?: unknown; hint?: unknown; code?: unknown }
    const code = typeof value.code === 'string' ? value.code : ''
    if (code === 'PGRST202' || code === '42883') return 'A função de atualização da cotação não foi encontrada no banco. Verifique se a migração supabase/part5-multipage-currency.sql foi executada.'
    if (code === '42501') return 'O Supabase negou a atualização. Verifique se a conta está autenticada como administradora.'
    const details = [value.message, value.details, value.hint].filter((part): part is string => typeof part === 'string' && part.trim().length > 0)
    return [code ? `[${code}]` : '', ...details].filter(Boolean).join(' — ') || 'O serviço retornou um erro sem detalhes.'
  }
  return typeof error === 'string' && error.trim() ? error : 'Falha desconhecida ao atualizar a cotação.'
}

export default function AdminPanel() {
  const [sessionReady, setSessionReady] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [tab, setTab] = useState<Tab>('settings')
  const [settings, setSettings] = useState<StoreSettings>(defaultSettings)
  const [products, setProducts] = useState<Product[]>([])
  const [discounts, setDiscounts] = useState<Discount[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [productForm, setProductForm] = useState<ProductForm>(emptyProduct)
  const [discountForm, setDiscountForm] = useState<DiscountForm>(emptyDiscount)
  const [busy, setBusy] = useState(false)
  const [toasts, setToasts] = useState<AdminToast[]>([])
  const toastTimers = useRef(new Map<string, number>())

  const refresh = useCallback(async () => {
    if (!supabase) return
    const [settingResult, loadedProducts, discountResult, orderResult] = await Promise.all([
      supabase.from('store_settings').select('*').limit(1).maybeSingle(),
      loadProducts(true),
      supabase.from('discounts').select('*').order('created_at', { ascending: false }),
      supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(100),
    ])
    if (settingResult.data) {
      const merged = { ...defaultSettings, ...settingResult.data, editorial_content: { ...defaultSettings.editorial_content, ...(settingResult.data.editorial_content || {}) } }
      setSettings(merged)
    }
    setProducts(loadedProducts)
    if (discountResult.data) setDiscounts(discountResult.data as Discount[])
    if (orderResult.data) setOrders(orderResult.data as Order[])
  }, [])

  useEffect(() => {
    if (!supabase) { setSessionReady(true); return }
    void supabase.auth.getSession().then(({ data }) => {
      setIsAdmin(data.session?.user.app_metadata?.role === 'admin')
      setSessionReady(true)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setIsAdmin(session?.user.app_metadata?.role === 'admin'))
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => { if (isAdmin) void refresh() }, [isAdmin, refresh])
  useEffect(() => {
    const client = supabase
    if (!isAdmin || !client) return
    const updateRateAndPanel = async () => {
      try {
        const currentSettings = await client.from('store_settings').select('last_usd_sync').eq('id', true).maybeSingle()
        if (currentSettings.error) throw currentSettings.error
        const lastSync = currentSettings.data?.last_usd_sync ? new Date(currentSettings.data.last_usd_sync).getTime() : 0
        const oneDay = 24 * 60 * 60 * 1000
        if (Number.isFinite(lastSync) && Date.now() - lastSync < oneDay) return

        const quote = await fetchUsdQuote()
        const syncedAt = new Date().toISOString()
        const productsResult = await client.from('products').select('id,base_price,base_compare_at_price').eq('base_currency', 'USD')
        if (productsResult.error) throw productsResult.error
        const priceUpdates = await Promise.all((productsResult.data || []).map((product) => client.from('products').update({
          price: Number((Number(product.base_price) * quote.rate).toFixed(2)),
          compare_at_price: product.base_compare_at_price == null ? null : Number((Number(product.base_compare_at_price) * quote.rate).toFixed(2)),
        }).eq('id', product.id).select('id').maybeSingle()))
        const failedPriceUpdate = priceUpdates.find((result) => result.error)
        if (failedPriceUpdate?.error) throw failedPriceUpdate.error
        if (priceUpdates.some((result) => !result.data)) throw new Error('O Supabase não confirmou a atualização de um ou mais produtos. Confira a permissão de administrador.')
        const settingsResult = await client.from('store_settings').update({ usd_rate: quote.rate, last_usd_sync: syncedAt }).eq('id', true).select('id').maybeSingle()
        if (settingsResult.error) throw settingsResult.error
        if (!settingsResult.data) throw new Error('O Supabase não confirmou a gravação da cotação em store_settings. Confira a permissão de administrador e se a linha de configurações existe.')
        setSettings((current) => ({ ...current, usd_rate: quote.rate, last_usd_sync: syncedAt }))
        await refresh()
      } catch (error) {
        console.error('Falha na atualização automática da cotação:', error)
        showNotice('A atualização automática da cotação falhou: ' + describeExchangeRateError(error), true)
      }
    }
    void updateRateAndPanel()
    const timer = window.setInterval(() => { void updateRateAndPanel() }, 24 * 60 * 60 * 1000)
    return () => window.clearInterval(timer)
  }, [isAdmin, refresh])
  useEffect(() => () => { toastTimers.current.forEach((timer) => window.clearTimeout(timer)); toastTimers.current.clear() }, [])

  function dismissToast(id: string) {
    const timer = toastTimers.current.get(id)
    if (timer) window.clearTimeout(timer)
    toastTimers.current.delete(id)
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }
  function pauseToast(id: string) {
    const timer = toastTimers.current.get(id)
    if (timer) window.clearTimeout(timer)
    toastTimers.current.delete(id)
  }
  function resumeToast(id: string) {
    if (toastTimers.current.has(id)) return
    const timer = window.setTimeout(() => dismissToast(id), 5000)
    toastTimers.current.set(id, timer)
  }
  function showNotice(message: string, isError = false, kind?: ToastKind) {
    const id = crypto.randomUUID()
    const inferred: ToastKind = kind || (isError ? 'error' : /cotação|atualizando|consultando/i.test(message) ? 'info' : 'success')
    setToasts((current) => [...current.slice(-3), { id, message, kind: inferred }])
    toastTimers.current.set(id, window.setTimeout(() => dismissToast(id), 5000))
  }
  async function requireSupabase() { if (!supabase) throw new Error('Configure as variáveis VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.') }

  async function updateExchangeRate() {
    setBusy(true)
    try {
      if (!supabase) throw new Error('Supabase ainda não está configurado.')
      const quote = await fetchUsdQuote()
      const productsResult = await supabase.from('products').select('id,base_price,base_compare_at_price').eq('base_currency', 'USD')
      if (productsResult.error) throw productsResult.error
      const priceUpdates = await Promise.all((productsResult.data || []).map((product) => supabase!.from('products').update({
        price: Number((Number(product.base_price) * quote.rate).toFixed(2)),
        compare_at_price: product.base_compare_at_price == null ? null : Number((Number(product.base_compare_at_price) * quote.rate).toFixed(2)),
      }).eq('id', product.id).select('id').maybeSingle()))
      const failedPriceUpdate = priceUpdates.find((result) => result.error)
      if (failedPriceUpdate?.error) throw failedPriceUpdate.error
      if (priceUpdates.some((result) => !result.data)) throw new Error('O Supabase não confirmou a atualização de um ou mais produtos. Confira a permissão de administrador.')
      const settingsResult = await supabase.from('store_settings').update({ usd_rate: quote.rate, last_usd_sync: quote.observed_at }).eq('id', true).select('id').maybeSingle()
      if (settingsResult.error) throw settingsResult.error
      if (!settingsResult.data) throw new Error('O Supabase não confirmou a gravação da cotação em store_settings. Confira a permissão de administrador e se a linha de configurações existe.')
      setSettings((current) => ({ ...current, usd_rate: quote.rate, last_usd_sync: quote.observed_at }))
      await refresh()
      showNotice('Cotação atualizada: ' + money.format(quote.rate) + ' por USD · ' + quote.source + ' · ' + (productsResult.data?.length || 0) + ' produto(s) recalculado(s).', false, 'info')
    } catch (error) {
      showNotice('Não foi possível atualizar a cotação: ' + describeExchangeRateError(error), true)
    } finally { setBusy(false) }
  }

  async function signIn(event: FormEvent) {
    event.preventDefault(); setAuthError('')
    if (!supabase) { setAuthError('Supabase ainda não está configurado neste deploy.'); return }
    setBusy(true)
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (error || !data.user) { setAuthError(error?.message || 'Não foi possível entrar.'); return }
    if (data.user.app_metadata?.role !== 'admin') { await supabase.auth.signOut(); setAuthError('Esta conta não possui acesso administrativo.'); return }
    setIsAdmin(true); setPassword('')
  }

  async function afterCatalogChange(message: string) {
    showNotice(message)
    await refresh()
  }

  async function saveSettings(event: FormEvent) {
    event.preventDefault(); await requireSupabase()
    setBusy(true)
    // Preserve o conteúdo editorial configurado na implantação; este painel edita apenas campos simples da loja.
    const updatedSettings = { ...settings }
    const { usd_rate: currentRate, last_usd_sync: lastRateSync, ...settingsToSave } = updatedSettings
    void currentRate; void lastRateSync
    const { error } = await supabase!.from('store_settings').update(settingsToSave).eq('id', true)
    setBusy(false)
    if (error) { showNotice(`Não foi possível salvar: ${error.message}`, true); return }
    setSettings(updatedSettings)
    await afterCatalogChange('Identidade da loja salva. As alterações já aparecem na vitrine.')
  }

  function editProduct(product: Product) {
    setProductForm({ id: product.id, name: product.name, slug: product.slug, description: product.description, category: product.category, price: String(product.base_price ?? product.price), base_currency: product.base_currency || 'BRL', compare_at_price: product.base_compare_at_price == null ? '' : String(product.base_compare_at_price), availability: product.availability, olfactive_families: product.olfactive_families.join(', '), top_notes: product.top_notes.join(', '), heart_notes: product.heart_notes.join(', '), base_notes: product.base_notes.join(', '), stock: String(product.stock), is_active: product.is_active, is_featured: product.is_featured })
    setTab('products'); window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function saveProduct(event: FormEvent) {
    event.preventDefault(); await requireSupabase()
    const basePrice = Number(productForm.price)
    const baseCompare = productForm.compare_at_price ? Number(productForm.compare_at_price) : null
    if (!Number.isFinite(basePrice) || basePrice < 0) { showNotice('Informe um valor válido para o perfume.', true); return }
    if (productForm.base_currency === 'USD' && settings.usd_rate <= 0) { showNotice('A cotação USD/BRL ainda não está disponível. Atualize a cotação e tente novamente.', true); return }
    const rate = productForm.base_currency === 'USD' ? settings.usd_rate : 1
    const toBrl = (value: number) => Math.round((value * rate + Number.EPSILON) * 100) / 100
    const record = { name: productForm.name.trim(), slug: productForm.slug.trim().toLowerCase().replace(/\s+/g, '-'), description: productForm.description.trim(), category: productForm.category.trim(), price: toBrl(basePrice), base_currency: productForm.base_currency, base_price: basePrice, base_compare_at_price: baseCompare, compare_at_price: baseCompare == null ? null : toBrl(baseCompare), availability: productForm.availability, olfactive_families: splitCsv(productForm.olfactive_families), top_notes: splitCsv(productForm.top_notes), heart_notes: splitCsv(productForm.heart_notes), base_notes: splitCsv(productForm.base_notes), stock: Number(productForm.stock), is_active: productForm.is_active, is_featured: productForm.is_featured }
    setBusy(true)
    const result = productForm.id ? await supabase!.from('products').update(record).eq('id', productForm.id) : await supabase!.from('products').insert(record)
    setBusy(false)
    if (result.error) { showNotice('Não foi possível salvar o perfume: ' + result.error.message, true); return }
    setProductForm(emptyProduct); await afterCatalogChange(productForm.id ? 'Perfume atualizado; valor base e moeda salvos.' : 'Perfume cadastrado com sucesso.')
  }

  async function deleteProduct(product: Product) {
    if (!supabase || !window.confirm(`Excluir “${product.name}” e as referências de mídia?`)) return
    setBusy(true)
    for (const media of product.product_media) {
      const removal = await supabase.storage.from(media.storage_bucket).remove([media.storage_path])
      if (removal.error) { setBusy(false); showNotice(`Não foi possível remover a mídia: ${removal.error.message}`, true); return }
    }
    const { error } = await supabase.from('products').delete().eq('id', product.id)
    setBusy(false)
    if (error) { showNotice(`Não foi possível excluir: ${error.message}`, true); return }
    if (productForm.id === product.id) setProductForm(emptyProduct)
    await afterCatalogChange('Perfume excluído. As alterações já aparecem na vitrine.')
  }

  async function uploadMedia(product: Product, media: ValidatedMedia) {
    if (!supabase) throw new Error('Supabase não está conectado.')
    const bucket = media.kind === 'image' ? 'product-images' : 'product-videos'
    const path = `${product.id}/${crypto.randomUUID()}-${media.file.name.replace(/[^a-zA-Z0-9._-]/g, '-')}`
    const upload = await supabase.storage.from(bucket).upload(path, media.file, { contentType: media.file.type, cacheControl: '3600', upsert: false })
    if (upload.error) throw new Error(upload.error.message)
    const result = await supabase.from('product_media').insert({ product_id: product.id, media_type: media.kind, storage_bucket: bucket, storage_path: path, alt_text: product.name, position: product.product_media.length })
    if (result.error) { await supabase.storage.from(bucket).remove([path]); throw new Error(result.error.message) }
    await afterCatalogChange('Mídia enviada. As alterações já aparecem na vitrine.')
  }

  async function removeMedia(product: Product, media: Product['product_media'][number]) {
    if (!supabase || !window.confirm('Remover esta mídia do perfume?')) return
    const { error } = await supabase.from('product_media').delete().eq('id', media.id)
    if (error) { showNotice(`Não foi possível remover a referência: ${error.message}`, true); return }
    const removal = await supabase.storage.from(media.storage_bucket).remove([media.storage_path])
    if (removal.error) { showNotice(`Referência removida, mas o arquivo ficou no Storage: ${removal.error.message}`, true); await refresh(); return }
    await afterCatalogChange(`Mídia removida de ${product.name}.`)
  }

  function editDiscount(discount: Discount) {
    setDiscountForm({ id: discount.id, name: discount.name, code: discount.code || '', discount_type: discount.discount_type, value: String(discount.value), applies_to: discount.applies_to, product_id: discount.product_id || '', category: discount.category || '', minimum_purchase: String(discount.minimum_purchase || 0), is_active: discount.is_active })
  }

  async function saveDiscount(event: FormEvent) {
    event.preventDefault(); await requireSupabase()
    const record = { name: discountForm.name.trim(), code: discountForm.code.trim().toUpperCase() || null, discount_type: discountForm.discount_type, value: Number(discountForm.value), applies_to: discountForm.applies_to, product_id: discountForm.applies_to === 'product' ? discountForm.product_id || null : null, category: discountForm.applies_to === 'category' ? discountForm.category.trim() || null : null, minimum_purchase: Number(discountForm.minimum_purchase) || 0, is_active: discountForm.is_active }
    setBusy(true)
    const result = discountForm.id ? await supabase!.from('discounts').update(record).eq('id', discountForm.id) : await supabase!.from('discounts').insert(record)
    setBusy(false)
    if (result.error) { showNotice(`Não foi possível salvar o desconto: ${result.error.message}`, true); return }
    setDiscountForm(emptyDiscount); await afterCatalogChange(discountForm.id ? 'Desconto atualizado.' : 'Desconto criado com sucesso.')
  }

  async function toggleDiscount(discount: Discount) {
    if (!supabase) return
    const { error } = await supabase.from('discounts').update({ is_active: !discount.is_active }).eq('id', discount.id)
    if (error) { showNotice(error.message, true); return }
    await afterCatalogChange(discount.is_active ? 'Cupom pausado.' : 'Cupom ativado.')
  }
  async function deleteDiscount(discount: Discount) {
    if (!supabase || !window.confirm(`Excluir o desconto “${discount.name}”?`)) return
    const { error } = await supabase.from('discounts').delete().eq('id', discount.id)
    if (error) { showNotice(error.message, true); return }
    setDiscountForm(emptyDiscount); await afterCatalogChange('Desconto excluído.')
  }

  async function updateOrder(order: Order, status: Order['status']) {
    if (!supabase) return
    const { error } = await supabase.from('orders').update({ status }).eq('id', order.id)
    if (error) showNotice(`Não foi possível atualizar o pedido: ${error.message}`, true)
    else { const labels = { new: 'Novo', preparing: 'Em separação', shipped: 'Enviado', completed: 'Concluído', cancelled: 'Cancelado' }; showNotice('Pedido ' + order.order_number + ' atualizado para ' + labels[status] + '.'); await refresh() }
  }

  if (!sessionReady) return <main className="admin-screen"><p>Carregando área administrativa…</p></main>
  if (!isAdmin) return <main className="admin-login-page"><a className="admin-back" href="/"><ArrowLeft size={15} /> Voltar à loja</a><form className="admin-login-card" onSubmit={(event) => void signIn(event)}><span className="admin-monogram">M</span><p className="eyebrow dark-eyebrow">ACESSO RESTRITO</p><h1>Área administrativa</h1><p>Entre com a conta autorizada para gerenciar a loja.</p><label>E-mail<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="username" required /></label><label>Senha<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required /></label>{authError && <p className="admin-error" role="alert">{authError}</p>}<button className="button button-gold" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'} <ArrowLeft className="login-arrow" size={15} /></button><small>Acesso concedido somente a usuários marcados como admin no Supabase.</small></form></main>

  const nav: Array<{ id: Tab; label: string; icon: typeof Settings }> = [{ id: 'settings', label: 'Identidade da loja', icon: Settings }, { id: 'products', label: 'Produtos', icon: Package }, { id: 'discounts', label: 'Descontos', icon: Tag }, { id: 'orders', label: 'Pedidos', icon: Truck }, { id: 'media', label: 'Saúde de mídia', icon: RefreshCw }]
  return <main className="admin-shell"><aside className="admin-sidebar"><a className="wordmark" href="/"><span className="wordmark-mark">M</span><span>{settings.store_name}<small>ADMINISTRAÇÃO</small></span></a><nav>{nav.map(({ id, label, icon: Icon }) => <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}><Icon size={16} />{label}</button>)}</nav><button className="admin-signout" onClick={() => { void supabase?.auth.signOut().then(() => { setIsAdmin(false); window.location.assign('/admin') }) }}><LogOut size={15} /> Sair</button></aside>
    <section className="admin-content"><header className="admin-topbar"><div><span className="eyebrow dark-eyebrow">MATOS ALTA PERFUMARIA</span><h1>{nav.find((item) => item.id === tab)?.label}</h1></div><a href="/" className="admin-view-store">Ver vitrine <ArrowLeft size={14} /></a></header>
      {tab === 'settings' && <><section className="admin-card exchange-rate-card"><div><span className="eyebrow dark-eyebrow">COTAÇÃO DE REFERÊNCIA</span><h2>US$ 1 = {settings.usd_rate > 0 ? money.format(settings.usd_rate) : 'aguardando cotação'}</h2><p>{settings.last_usd_sync ? 'Atualizada em ' + new Date(settings.last_usd_sync).toLocaleString('pt-BR') : 'A cotação será consultada quando o site carregar.'} · Fonte: AwesomeAPI com contingência automática. Taxa indicativa.</p></div><button type="button" className="admin-secondary" onClick={() => void updateExchangeRate()} disabled={busy}><RefreshCw size={14} className={busy ? 'spin' : undefined} /> {busy ? 'Consultando cotação…' : 'Atualizar cotação'}</button></section><form className="admin-card admin-settings" onSubmit={(event) => void saveSettings(event)}><h2>Identidade & contatos</h2><p>Altere a apresentação da loja e os canais de atendimento.</p><div className="admin-form-grid">{([
        ['store_name', 'Nome da loja'], ['tagline', 'Slogan principal'], ['subtitle', 'Subtítulo / posicionamento'], ['editorial_line', 'Frase editorial'], ['cta_text', 'Texto do botão principal'], ['whatsapp_number', 'WhatsApp'], ['instagram_handle', 'Instagram (handle)'], ['instagram_url', 'Link do Instagram'], ['support_email', 'E-mail de atendimento (opcional)'], ['shipping_text', 'Texto de entrega/envio'], ['whatsapp_message', 'Mensagem inicial do WhatsApp'], ['accent_color', 'Cor de destaque (hex)'],
      ] as Array<[keyof Omit<StoreSettings, 'editorial_content' | 'usd_rate' | 'last_usd_sync'>, string]>).map(([key, label]) => <label key={key} className={['subtitle', 'editorial_line', 'shipping_text', 'whatsapp_message'].includes(key) ? 'wide' : ''}>{label}{['subtitle', 'editorial_line', 'shipping_text', 'whatsapp_message'].includes(key) ? <textarea rows={2} value={settings[key]} onChange={(event) => setSettings({ ...settings, [key]: event.target.value })} /> : <input value={settings[key]} onChange={(event) => setSettings({ ...settings, [key]: event.target.value })} type={key === 'support_email' ? 'email' : 'text'} />}</label>)}</div><button className="button button-gold" disabled={busy}><Save size={15} /> {busy ? 'Salvando…' : 'Salvar configurações'}</button></form></>}

      {tab === 'products' && <div className="admin-products-layout"><form className="admin-card admin-editor" onSubmit={(event) => void saveProduct(event)}><h2>{productForm.id ? 'Editar perfume' : 'Novo perfume'}</h2><label>Nome<input required value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value, slug: productForm.id ? productForm.slug : e.target.value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') })} /></label><label>Slug<input required value={productForm.slug} onChange={(e) => setProductForm({ ...productForm, slug: e.target.value })} /></label><label>Descrição<textarea rows={3} value={productForm.description} onChange={(e) => setProductForm({ ...productForm, description: e.target.value })} /></label><div className="admin-form-grid two"><label>Categoria<input value={productForm.category} onChange={(e) => setProductForm({ ...productForm, category: e.target.value })} /></label><label>Disponibilidade<select value={productForm.availability} onChange={(e) => setProductForm({ ...productForm, availability: e.target.value as ProductForm['availability'] })}><option value="ready_to_ship">Pronta entrega</option><option value="preorder">Encomenda</option></select></label><label>Moeda base<select value={productForm.base_currency} onChange={(e) => setProductForm({ ...productForm, base_currency: e.target.value as ProductForm['base_currency'] })}><option value="BRL">Real (BRL)</option><option value="USD">Dólar (USD)</option></select></label><label>Valor base ({productForm.base_currency})<input required type="number" min="0" step="0.01" value={productForm.price} onChange={(e) => setProductForm({ ...productForm, price: e.target.value })} /></label><small className="currency-help">{productForm.base_currency === 'USD' ? 'Valor em real pela cotação atual: ' + money.format(Number(productForm.price || 0) * settings.usd_rate) : 'O valor em real será usado no carrinho e no pedido.'}</small><label>Preço anterior ({productForm.base_currency})<input type="number" min="0" step="0.01" value={productForm.compare_at_price} onChange={(e) => setProductForm({ ...productForm, compare_at_price: e.target.value })} /></label><label>Estoque<input type="number" min="0" step="1" value={productForm.stock} onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })} /></label></div><label>Famílias olfativas (separe por vírgula)<input value={productForm.olfactive_families} onChange={(e) => setProductForm({ ...productForm, olfactive_families: e.target.value })} /></label><label>Notas de saída<input value={productForm.top_notes} onChange={(e) => setProductForm({ ...productForm, top_notes: e.target.value })} /></label><label>Notas de coração<input value={productForm.heart_notes} onChange={(e) => setProductForm({ ...productForm, heart_notes: e.target.value })} /></label><label>Notas de fundo<input value={productForm.base_notes} onChange={(e) => setProductForm({ ...productForm, base_notes: e.target.value })} /></label><div className="admin-checks"><label><input type="checkbox" checked={productForm.is_active} onChange={(e) => setProductForm({ ...productForm, is_active: e.target.checked })} /> Ativo na vitrine</label><label><input type="checkbox" checked={productForm.is_featured} onChange={(e) => setProductForm({ ...productForm, is_featured: e.target.checked })} /> Destaque</label></div><div className="admin-form-actions"><button className="button button-gold" disabled={busy}><Save size={14} /> {busy ? 'Salvando…' : productForm.id ? 'Salvar alterações' : 'Criar perfume'}</button>{productForm.id && <button type="button" className="admin-secondary" onClick={() => setProductForm(emptyProduct)}>Cancelar edição</button>}</div></form>
        <div className="admin-card"><h2>Catálogo <span className="admin-count">{products.length}</span></h2>{products.length === 0 ? <p className="admin-empty">Nenhum perfume cadastrado ainda.</p> : <div className="admin-product-list">{products.map((product) => <article key={product.id}><div className="admin-product-main"><div><span>{product.category} · {product.availability === 'ready_to_ship' ? 'Pronta entrega' : 'Encomenda'}</span><h3>{product.name}</h3><p>{money.format(product.price)}{product.base_currency === 'USD' ? ' · ' + new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(product.base_price)) : ''} · estoque {product.stock}</p><small>{product.product_media.length} arquivo(s) de mídia</small></div><div><button className="admin-secondary" onClick={() => editProduct(product)}>Editar</button><button className="admin-delete" onClick={() => void deleteProduct(product)}>Excluir</button></div></div><div className="admin-media-row">{product.product_media.map((media) => <div key={media.id} className="admin-media-thumb">{media.media_type === 'image' ? <img src={media.url} alt={media.alt_text || product.name} /> : <video src={media.url} muted /> }<button onClick={() => void removeMedia(product, media)} aria-label="Remover mídia"><X size={12} /></button></div>)}<MediaControls product={product} onUpload={uploadMedia} onFeedback={(message, isError) => showNotice(message, isError)} /></div></article>)}</div>}</div></div>}

      {tab === 'discounts' && <div className="admin-products-layout discount-layout"><form className="admin-card admin-editor" onSubmit={(event) => void saveDiscount(event)}><h2>{discountForm.id ? 'Editar desconto' : 'Novo desconto'}</h2><label>Nome da promoção<input required value={discountForm.name} onChange={(e) => setDiscountForm({ ...discountForm, name: e.target.value })} /></label><label>Código de cupom (deixe vazio para promoção automática)<input value={discountForm.code} onChange={(e) => setDiscountForm({ ...discountForm, code: e.target.value.toUpperCase() })} /></label><div className="admin-form-grid two"><label>Tipo<select value={discountForm.discount_type} onChange={(e) => setDiscountForm({ ...discountForm, discount_type: e.target.value as DiscountForm['discount_type'] })}><option value="percent">Percentual (%)</option><option value="fixed">Valor fixo (R$)</option></select></label><label>Valor<input required type="number" min="0.01" step="0.01" value={discountForm.value} onChange={(e) => setDiscountForm({ ...discountForm, value: e.target.value })} /></label><label>Aplicar a<select value={discountForm.applies_to} onChange={(e) => setDiscountForm({ ...discountForm, applies_to: e.target.value as DiscountForm['applies_to'] })}><option value="cart">Carrinho</option><option value="product">Produto</option><option value="category">Categoria</option></select></label><label>Compra mínima (R$)<input type="number" min="0" step="0.01" value={discountForm.minimum_purchase} onChange={(e) => setDiscountForm({ ...discountForm, minimum_purchase: e.target.value })} /></label>{discountForm.applies_to === 'product' && <label className="wide">Produto<select value={discountForm.product_id} onChange={(e) => setDiscountForm({ ...discountForm, product_id: e.target.value })}><option value="">Selecione</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}</select></label>}{discountForm.applies_to === 'category' && <label className="wide">Categoria<input value={discountForm.category} onChange={(e) => setDiscountForm({ ...discountForm, category: e.target.value })} /></label>}</div><label className="admin-check-label"><input type="checkbox" checked={discountForm.is_active} onChange={(e) => setDiscountForm({ ...discountForm, is_active: e.target.checked })} /> Ativo</label><div className="admin-form-actions"><button className="button button-gold" disabled={busy}><Save size={14} /> {busy ? 'Salvando…' : 'Salvar desconto'}</button>{discountForm.id && <button type="button" className="admin-secondary" onClick={() => setDiscountForm(emptyDiscount)}>Cancelar</button>}</div></form><div className="admin-card"><h2>Descontos cadastrados</h2><div className="admin-discount-list">{discounts.length === 0 ? <p className="admin-empty">Nenhum desconto cadastrado.</p> : discounts.map((discount) => <article key={discount.id}><div><span className={`status-pill ${discount.is_active ? 'status-active' : ''}`}>{discount.is_active ? 'Ativo' : 'Pausado'}</span><h3>{discount.name}</h3><p>{discount.code || 'Promoção automática'} · {discount.discount_type === 'percent' ? `${discount.value}%` : money.format(discount.value)}</p><small>Aplica em {discount.applies_to === 'cart' ? 'todo o carrinho' : discount.applies_to === 'product' ? products.find((product) => product.id === discount.product_id)?.name || 'produto' : discount.category}</small></div><div className="admin-discount-actions"><button className="admin-secondary" onClick={() => editDiscount(discount)}>Editar</button><button className="admin-secondary" onClick={() => void toggleDiscount(discount)}>{discount.is_active ? 'Pausar' : 'Ativar'}</button><button className="admin-delete" onClick={() => void deleteDiscount(discount)}>Excluir</button></div></article>)}</div></div></div>}

      {tab === 'orders' && <section className="admin-card"><div className="admin-card-heading"><div><h2>Pedidos recebidos</h2><p>Os dados pessoais dos clientes só aparecem nesta área autenticada.</p></div><button className="admin-secondary" onClick={() => void refresh()}><RefreshCw size={13} /> Atualizar</button></div>{orders.length === 0 ? <p className="admin-empty">Nenhum pedido registrado.</p> : <div className="admin-order-list">{orders.map((order) => <article key={order.id}><header><div><span className="order-number">{order.order_number}</span><h3>{order.customer_name}</h3><small>{new Date(order.created_at).toLocaleString('pt-BR')}</small></div><div><strong>{money.format(Number(order.total))}</strong><select value={order.status} onChange={(event) => void updateOrder(order, event.target.value as Order['status'])}><option value="new">Novo</option><option value="preparing">Em separação</option><option value="shipped">Enviado</option><option value="completed">Concluído</option><option value="cancelled">Cancelado</option></select></div></header><p className="order-contact">{order.customer_phone}{order.customer_email && ` · ${order.customer_email}`}</p><ul>{order.items.map((item, index) => <li key={item.name + index}>{item.quantity} × {item.name} — {money.format(Number(item.line_total))}{item.base_currency === 'USD' && <small className="order-currency-history">Base {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(item.base_price || 0))} · câmbio {money.format(Number(item.usd_rate || 0))}/USD</small>}</li>)}</ul>{order.discount_amount > 0 && <small className="order-discount">Cupom {order.coupon_code || 'promoção'}: −{money.format(Number(order.discount_amount))}</small>}{order.customer_notes && <p className="order-notes">Observação: {order.customer_notes}</p>}</article>)}</div>}</section>}

      {tab === 'media' && <section className="admin-card media-health"><h2>Saúde de mídia</h2><p>Os arquivos são guardados no Supabase Storage; o banco mantém referências e metadados.</p><div><span>Imagem</span><strong>Até {IMAGE_LIMIT / 1024 / 1024} MB · JPG, PNG, WebP</strong><i><b style={{ width: '25%' }} /></i></div><div><span>Vídeo</span><strong>Até {VIDEO_LIMIT / 1024 / 1024} MB · MP4, WebM</strong><i><b style={{ width: '45%' }} /></i></div><small>Confirme os limites e os tipos permitidos nas configurações dos buckets do Supabase Storage.</small></section>}
    </section><div className="toast-stack" aria-live="polite" aria-relevant="additions text"><AnimatePresence initial={false}>{toasts.map((toast) => { const Icon = toast.kind === 'error' ? CircleAlert : toast.kind === 'warning' ? AlertTriangle : toast.kind === 'info' ? Info : Check; return <motion.article key={toast.id} className={"admin-toast-card toast-" + toast.kind} role={toast.kind === 'error' ? 'alert' : 'status'} initial={{ opacity: 0, x: 36, y: 14, scale: 0.97 }} animate={{ opacity: 1, x: 0, y: 0, scale: 1 }} exit={{ opacity: 0, x: 22, y: 8, scale: 0.98 }} transition={{ type: 'spring', stiffness: 430, damping: 34 }} onMouseEnter={() => pauseToast(toast.id)} onMouseLeave={() => resumeToast(toast.id)}><span className="toast-icon"><Icon size={17} /></span><span className="toast-copy">{toast.message}</span><button className="toast-close" onClick={() => dismissToast(toast.id)} aria-label="Fechar notificação"><X size={15} /></button><i className="toast-progress" /></motion.article> })}</AnimatePresence></div></main>
}

