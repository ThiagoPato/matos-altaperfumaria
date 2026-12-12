import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { ArrowUpRight, Ellipsis, Instagram, LockKeyhole, ShoppingBag, X } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { defaultSettings, type StoreSettings } from '../data/defaults'
import { loadStoreSettings, whatsappLink } from '../lib/settings'
import { loadProducts, type Product } from '../lib/catalog'
import { supabase } from '../lib/supabase'
import { type ValidatedMedia } from '../lib/media'
import Catalog, { type CartLine } from './Catalog'
import CartDrawer from './CartDrawer'
import AdminPanel from './AdminPanel'
import { AboutPage, ContactPage, HomePage, NotFoundPage, ProductPage } from './SitePages'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'auto' }) }, [pathname])
  return null
}

function StoreLayout({ settings, cartCount, menuOpen, setMenuOpen }: { settings: StoreSettings; cartCount: number; menuOpen: boolean; setMenuOpen: (value: boolean) => void }) {
  const wa = whatsappLink(settings)
  const reduced = useReducedMotion()
  const location = useLocation()
  const menuRoot = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!menuOpen) return
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !menuRoot.current?.contains(event.target)) setMenuOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen, setMenuOpen])
  return <div className="site" style={{ '--gold': settings.accent_color } as CSSProperties}>
    <div className="announcement"><span>{settings.editorial_content.announcement}</span><i />{settings.shipping_text}</div>
    <header className="header" ref={menuRoot}>
      <div className="header-brand-menu">
        <Link className="header-logo" to="/" aria-label={`${settings.store_name} — página inicial`}><img src="/matos-logo.svg" alt="Matos Alta Perfumaria" width="390" height="88" /></Link>
        <button className={menuOpen ? 'nav-trigger nav-trigger-open' : 'nav-trigger'} type="button" aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'} aria-expanded={menuOpen} aria-controls="main-navigation" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X size={19} strokeWidth={1.7} /> : <Ellipsis size={22} strokeWidth={1.8} />}
        </button>
        <nav id="main-navigation" className={menuOpen ? 'nav nav-open' : 'nav'} aria-label="Navegação principal" aria-hidden={!menuOpen}>
          <Link to="/produtos" tabIndex={menuOpen ? 0 : -1} onClick={() => setMenuOpen(false)}>Catálogo</Link>
          <Link to="/sobre" tabIndex={menuOpen ? 0 : -1} onClick={() => setMenuOpen(false)}>Sobre</Link>
          <Link to="/atendimento" tabIndex={menuOpen ? 0 : -1} onClick={() => setMenuOpen(false)}>Atendimento</Link>
        </nav>
      </div>
      <div className="header-actions"><a className="header-cta" href={wa} target="_blank" rel="noopener noreferrer">WhatsApp <ArrowUpRight size={14} /></a><Link className="cart-trigger" to="/carrinho" aria-label={"Abrir carrinho, " + cartCount + " itens"}><ShoppingBag size={18} /><span>{cartCount}</span></Link></div>
    </header>
    <motion.div key={location.pathname} className="route-transition" initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : 0.24 }}>
      <Outlet />
    </motion.div>
    <footer className="footer"><div className="footer-main"><div className="footer-brand"><Link className="wordmark footer-wordmark" to="/"><span className="wordmark-mark">M</span><span>{settings.store_name}<small>ALTA PERFUMARIA</small></span></Link><p>{settings.tagline}<br />{settings.shipping_text}</p></div><div className="footer-col"><span className="footer-label">EXPLORE</span><Link to="/produtos">Catálogo completo</Link><Link to="/sobre">Nossa essência</Link><Link to="/atendimento">Atendimento</Link><Link to="/carrinho">Meu carrinho</Link></div><div className="footer-col"><span className="footer-label">FALE CONOSCO</span><a href={wa} target="_blank" rel="noopener noreferrer">WhatsApp <ArrowUpRight size={13} /></a><a href={settings.instagram_url} target="_blank" rel="noopener noreferrer"><Instagram size={13} /> {settings.instagram_handle}</a>{settings.support_email && <a href={"mailto:" + settings.support_email}>{settings.support_email}</a>}</div><div className="footer-signoff"><span>{settings.editorial_content.footer_signoff}</span><Link to="/produtos" aria-label="Descobrir perfumes"><ArrowUpRight /></Link></div></div>
      <div className="creator-credit"><span>Desenvolvido por</span><a className="creator-site" href="https://maluzajr.pages.dev" target="_blank" rel="noopener noreferrer">Thiago Jr <ArrowUpRight size={14} /></a><a className="creator-instagram" href="https://instagram.com/thmlz.dev" target="_blank" rel="noopener noreferrer"><Instagram size={15} /> @thmlz.dev</a></div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} {settings.store_name}. Todos os direitos reservados.</span><span>{settings.editorial_content.footer_motto}</span><Link className="admin-link" to="/admin" aria-label="Acessar Área ADM"><LockKeyhole size={13} /> Área ADM</Link></div>
    </footer>
  </div>
}

export default function App() {
  const [settings, setSettings] = useState<StoreSettings>(defaultSettings)
  const [products, setProducts] = useState<Product[]>([])
  const [productsLoading, setProductsLoading] = useState(true)
  const [canManageMedia, setCanManageMedia] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate = useNavigate()
  const [cartLines, setCartLines] = useState<CartLine[]>(() => {
    try { return JSON.parse(localStorage.getItem('matos-cart-v1') || '[]') as CartLine[] } catch { return [] }
  })

  const refreshCatalog = useCallback(async () => {
    setProductsLoading(true)
    const [loadedSettings, loadedProducts] = await Promise.all([loadStoreSettings(), loadProducts()])
    setSettings(loadedSettings)
    setProducts(loadedProducts)
    setCartLines((current) => current.map((line) => {
      const fresh = loadedProducts.find((product) => product.id === line.product.id)
      return fresh ? { product: fresh, quantity: fresh.availability === 'ready_to_ship' ? Math.min(line.quantity, fresh.stock) : line.quantity } : line
    }).filter((line) => line.quantity > 0))
    setProductsLoading(false)
  }, [])

  useEffect(() => { void refreshCatalog() }, [refreshCatalog])

  useEffect(() => {
    try { localStorage.setItem('matos-cart-v1', JSON.stringify(cartLines)) } catch { /* armazenamento local pode estar desativado */ }
  }, [cartLines])

  useEffect(() => {
    if (!supabase) return
    void supabase.auth.getSession().then(({ data }) => setCanManageMedia(data.session?.user.app_metadata?.role === 'admin'))
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setCanManageMedia(session?.user.app_metadata?.role === 'admin'))
    return () => data.subscription.unsubscribe()
  }, [])

  function addProduct(product: Product, quantity = 1) {
    const limit = product.availability === 'ready_to_ship' ? product.stock : 99
    if (limit < 1) return
    setCartLines((current) => {
      const found = current.find((line) => line.product.id === product.id)
      return found ? current.map((line) => line.product.id === product.id ? { ...line, product, quantity: Math.min(limit, line.quantity + quantity) } : line) : [...current, { product, quantity: Math.min(limit, quantity) }]
    })
  }

  function changeQuantity(id: string, quantity: number) {
    setCartLines((current) => quantity <= 0 ? current.filter((line) => line.product.id !== id) : current.map((line) => {
      if (line.product.id !== id) return line
      const limit = line.product.availability === 'ready_to_ship' ? line.product.stock : 99
      return { ...line, quantity: Math.min(limit, quantity) }
    }))
  }

  async function uploadProductMedia(product: Product, media: ValidatedMedia) {
    if (!supabase || !canManageMedia) throw new Error('Entre com a conta administradora para enviar mídia.')
    const bucket = media.kind === 'image' ? 'product-images' : 'product-videos'
    const safeName = media.file.name.replace(/[^a-zA-Z0-9._-]/g, '-')
    const path = product.id + "/" + crypto.randomUUID() + "-" + safeName
    const uploaded = await supabase.storage.from(bucket).upload(path, media.file, { contentType: media.file.type, cacheControl: '3600', upsert: false })
    if (uploaded.error) throw new Error("Falha ao enviar mídia: " + uploaded.error.message)
    const inserted = await supabase.from('product_media').insert({ product_id: product.id, media_type: media.kind, storage_bucket: bucket, storage_path: path, alt_text: product.name, position: product.product_media.length }).select('id').single()
    if (inserted.error) {
      await supabase.storage.from(bucket).remove([path])
      throw new Error("Arquivo enviado, mas não foi possível salvar sua referência: " + inserted.error.message)
    }
    await refreshCatalog()
  }

  return <>
    <ScrollToTop />
    <Routes>
      <Route path="/admin" element={<AdminPanel />} />
      <Route path="/" element={<StoreLayout settings={settings} cartCount={cartLines.reduce((sum, line) => sum + line.quantity, 0)} menuOpen={menuOpen} setMenuOpen={setMenuOpen} />}>
        <Route index element={<HomePage settings={settings} products={products} />} />
        <Route path="produtos" element={<Catalog products={products} loading={productsLoading} onAdd={addProduct} canManageMedia={canManageMedia} onMediaUpload={uploadProductMedia} storedUsdRate={settings.usd_rate} storedUsdSync={settings.last_usd_sync} />} />
        <Route path="produto/:slug" element={<ProductPage products={products} settings={settings} onAdd={addProduct} />} />
        <Route path="carrinho" element={<CartDrawer mode="page" open onClose={() => navigate('/produtos')} lines={cartLines} onQuantity={changeQuantity} onRemove={(id) => setCartLines((current) => current.filter((line) => line.product.id !== id))} onClear={() => setCartLines([])} settings={settings} />} />
        <Route path="sobre" element={<AboutPage settings={settings} />} />
        <Route path="atendimento" element={<ContactPage settings={settings} />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  </>
}
