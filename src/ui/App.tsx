import { useCallback, useEffect, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, Check, Instagram, LockKeyhole, Menu, Search, ShoppingBag, Sparkles, X } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { defaultSettings, type StoreSettings } from '../data/defaults'
import { loadStoreSettings, whatsappLink } from '../lib/settings'
import { loadProducts, type Product } from '../lib/catalog'
import { supabase } from '../lib/supabase'
import { type ValidatedMedia } from '../lib/media'
import Catalog, { type CartLine } from './Catalog'
import CartDrawer from './CartDrawer'
import AdminPanel from './AdminPanel'
import { syncStoreToGitHub } from '../lib/githubSync'

const categories = ['Nicho', 'Importados', 'Árabes', 'Pronta entrega', 'Encomendas']

function Reveal({ children, delay = 0, className = '' }: { children: React.ReactNode, delay?: number, className?: string }) {
  const reduced = useReducedMotion()
  return <motion.div className={className} initial={reduced ? false : { opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: reduced ? 0 : 0.75, delay, ease: [0.22, 1, 0.36, 1] }}>{children}</motion.div>
}

export default function App() {
  const [settings, setSettings] = useState<StoreSettings>(defaultSettings)
  const [query, setQuery] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [products, setProducts] = useState<Product[]>([])
  const [productsLoading, setProductsLoading] = useState(true)
  const [canManageMedia, setCanManageMedia] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [cartLines, setCartLines] = useState<CartLine[]>(() => {
    try { return JSON.parse(localStorage.getItem('matos-cart-v1') || '[]') as CartLine[] } catch { return [] }
  })

  const refreshProducts = useCallback(async () => {
    setProductsLoading(true)
    const freshProducts = await loadProducts()
    setProducts(freshProducts)
    setCartLines((current) => current.map((line) => {
      const fresh = freshProducts.find((product) => product.id === line.product.id)
      return fresh ? { product: fresh, quantity: fresh.availability === 'ready_to_ship' ? Math.min(line.quantity, fresh.stock) : line.quantity } : line
    }).filter((line) => line.quantity > 0))
    setProductsLoading(false)
  }, [])
  const closeCart = useCallback(() => setCartOpen(false), [])

  useEffect(() => {
    void loadStoreSettings().then(setSettings)
    void refreshProducts()
    if (!supabase) return
    void supabase.auth.getSession().then(({ data }) => setCanManageMedia(data.session?.user.app_metadata?.role === 'admin'))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setCanManageMedia(session?.user.app_metadata?.role === 'admin'))
    return () => listener.subscription.unsubscribe()
  }, [refreshProducts])
  useEffect(() => { try { localStorage.setItem('matos-cart-v1', JSON.stringify(cartLines)) } catch { /* armazenamento local pode estar desativado no navegador */ } }, [cartLines])

  function addProduct(product: Product) {
    const limit = product.availability === 'ready_to_ship' ? product.stock : 99
    if (limit < 1) return
    setCartLines((current) => {
      const found = current.find((line) => line.product.id === product.id)
      return found ? current.map((line) => line.product.id === product.id ? { ...line, product, quantity: Math.min(limit, line.quantity + 1) } : line) : [...current, { product, quantity: 1 }]
    })
    setCartOpen(true)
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
    const path = `${product.id}/${crypto.randomUUID()}-${safeName}`
    const uploaded = await supabase.storage.from(bucket).upload(path, media.file, { contentType: media.file.type, cacheControl: '3600', upsert: false })
    if (uploaded.error) throw new Error(`Falha ao enviar mídia: ${uploaded.error.message}`)
    const inserted = await supabase.from('product_media').insert({ product_id: product.id, media_type: media.kind, storage_bucket: bucket, storage_path: path, alt_text: product.name, position: product.product_media.length }).select('id').single()
    if (inserted.error) {
      await supabase.storage.from(bucket).remove([path])
      throw new Error(`Arquivo enviado, mas não foi possível salvar sua referência: ${inserted.error.message}`)
    }
    await refreshProducts()
    void syncStoreToGitHub()
  }
  const filtered = categories.filter((item) => item.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR')))
  const wa = whatsappLink(settings)
  const cartCount = cartLines.reduce((sum, line) => sum + line.quantity, 0)

  if (window.location.pathname.replace(/\/+$/, '') === '/admin') return <AdminPanel />

  return <><div className="site" style={{ '--gold': settings.accent_color } as React.CSSProperties}>
    <div className="announcement"><span>{settings.editorial_content.announcement}</span><i />{settings.shipping_text}</div>
    <header className="header">
      <button className="menu-toggle icon-button" aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
      <a className="wordmark" href="#inicio" aria-label={settings.store_name}><span className="wordmark-mark">M</span><span>{settings.store_name}<small>ALTA PERFUMARIA</small></span></a>
      <nav className={menuOpen ? 'nav nav-open' : 'nav'} aria-label="Navegação principal">
        <a href="#catalogo" onClick={() => setMenuOpen(false)}>Catálogo</a><a href="#notas" onClick={() => setMenuOpen(false)}>Notas olfativas</a><a href="#manifesto" onClick={() => setMenuOpen(false)}>Nossa essência</a>
      </nav>
      <div className="header-actions"><label className="search"><Search size={16} /><input aria-label="Buscar categoria" placeholder="Buscar" value={query} onChange={(e) => setQuery(e.target.value)} /></label><a className="header-cta" href={wa} target="_blank" rel="noreferrer">Atendimento <ArrowUpRight size={14} /></a><button className="cart-trigger" onClick={() => setCartOpen(true)} aria-label={`Abrir carrinho, ${cartCount} itens`}><ShoppingBag size={18} /><span>{cartCount}</span></button></div>
    </header>
    {query && <div className="search-results">{filtered.length ? filtered.map((item) => <a key={item} href="#curadoria" onClick={() => setQuery('')}>{item}<ArrowRight size={14} /></a>) : <span>Nenhuma categoria encontrada.</span>}</div>}

    <main id="inicio">
      <section className="hero">
        <div className="hero-grain" />
        <div className="hero-copy"><Reveal><p className="eyebrow"><span className="eyebrow-line" /> {settings.editorial_content.hero_eyebrow}</p></Reveal>
          <Reveal delay={0.1}><h1>{settings.tagline.split(' ').slice(0, 2).join(' ')}<br /><em>{settings.tagline.split(' ').slice(2).join(' ')}</em></h1></Reveal>
          <Reveal delay={0.2}><p className="hero-subtitle">{settings.subtitle}</p><div className="hero-buttons"><a className="button button-gold" href="#catalogo">{settings.cta_text}<ArrowRight size={16} /></a><a className="text-link" href={wa} target="_blank" rel="noreferrer">Fale com uma especialista <ArrowUpRight size={15} /></a></div></Reveal>
        </div>
        <div className="hero-art" aria-label="Composição editorial de perfumaria" role="img"><div className="hero-halo" /><div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" /><div className="bottle"><div className="bottle-cap" /><div className="bottle-neck" /><div className="bottle-body"><span className="bottle-insignia">M</span><span className="bottle-rule" /><span className="bottle-label">{settings.editorial_content.bottle_label}</span></div></div><div className="hero-stem stem-one" /><div className="hero-stem stem-two" /><span className="hero-art-caption">EAU DE PARFUM · 100 ML</span><div className="hero-seal"><Sparkles size={16} /><span>UMA ESCOLHA<br />SÓ SUA</span></div></div>
        <div className="hero-bottom"><span>01 — 03</span><span>DESCUBRA O QUE TE DEFINE</span><a href="#curadoria" aria-label="Rolar para a curadoria"><ArrowDown size={17} /></a></div>
      </section>

      <section className="intro section-pad" id="manifesto"><Reveal><p className="eyebrow dark-eyebrow"><span className="eyebrow-line" /> UMA EXPERIÊNCIA PESSOAL</p><h2>{settings.editorial_line.split('. ').map((line, i) => <span key={line}>{line}{i === 0 && <><br /></>}</span>)}</h2><p className="intro-copy">{settings.editorial_content.manifesto_body}</p><a className="text-link dark-link" href={wa} target="_blank" rel="noreferrer">{settings.cta_text} <ArrowRight size={15} /></a></Reveal><div className="intro-note"><span>NOTA DE CURADORIA</span><p>“{settings.editorial_content.curator_note}”</p><small>— MATOS ALTA PERFUMARIA</small></div></section>

      <section className="curation section-pad" id="curadoria"><div className="section-heading"><Reveal><p className="eyebrow"><span className="eyebrow-line" /> {settings.editorial_content.curation_eyebrow}</p><h2>{settings.editorial_content.curation_title}</h2></Reveal><Reveal delay={0.1}><p className="heading-aside">{settings.editorial_content.curation_intro}</p></Reveal></div>
        <div className="category-grid">{settings.editorial_content.curation_cards.map((item, i) => <Reveal key={`${item.name}-${i}`} delay={i * 0.12}><a className="category-card" href={wa} target="_blank" rel="noreferrer"><div className="category-image" style={{ backgroundImage: `linear-gradient(180deg, transparent 25%, rgba(20,16,14,.75)), url('${item.image_url}')` }}><span className="category-number">{String(i + 1).padStart(2, '0')} / {String(settings.editorial_content.curation_cards.length).padStart(2, '0')}</span><span className="category-arrow"><ArrowUpRight size={18} /></span></div><h3>{item.name}</h3><p>{item.subtitle}</p></a></Reveal>)}</div>
      </section>

      <Catalog products={products} loading={productsLoading} onAdd={addProduct} canManageMedia={canManageMedia} onMediaUpload={uploadProductMedia} />

      <section className="quote-band"><div className="quote-ornament">✳</div><Reveal><p className="eyebrow">{settings.editorial_content.quote_eyebrow}</p><blockquote>“{settings.editorial_content.quote_text}”</blockquote><a className="button button-outline" href={wa} target="_blank" rel="noreferrer">{settings.cta_text} <ArrowRight size={16} /></a></Reveal></section>

      <section className="notes-section section-pad" id="notas"><div className="section-heading notes-heading"><Reveal><p className="eyebrow dark-eyebrow"><span className="eyebrow-line" /> {settings.editorial_content.notes_eyebrow}</p><h2>{settings.editorial_content.notes_title}</h2></Reveal><Reveal delay={0.1}><p className="heading-aside">{settings.editorial_content.notes_intro}</p></Reveal></div><div className="notes-grid">{settings.editorial_content.notes.map((note, i) => <Reveal key={`${note.name}-${i}`} delay={i * 0.1}><article className={`note-card note-${note.tone}`}><span className="note-number">{String(i + 1).padStart(2, '0')} — FAMÍLIA</span><div className="note-symbol">{note.tone === 'amber' ? '◒' : note.tone === 'wood' ? '⌁' : '✳'}</div><h3>{note.name}</h3><p>{note.description}</p><a href={wa} target="_blank" rel="noreferrer" aria-label={`Explorar fragrâncias ${note.name}`}><ArrowUpRight size={16} /></a></article></Reveal>)}</div></section>

      <section className="trust">{settings.editorial_content.trust_items.map((item, i) => { const Icon = [Check, Sparkles, ArrowUpRight][i % 3]; return <div className="trust-item" key={`${item.title}-${i}`}><Icon /><span><strong>{item.title}</strong><small>{item.description}</small></span></div> })}</section>
    </main>

    <footer className="footer"><div className="footer-main"><div className="footer-brand"><a className="wordmark footer-wordmark" href="#inicio"><span className="wordmark-mark">M</span><span>{settings.store_name}<small>ALTA PERFUMARIA</small></span></a><p>{settings.tagline}<br />{settings.shipping_text}</p></div><div className="footer-col"><span className="footer-label">EXPLORE</span><a href="#catalogo">Catálogo completo</a><a href="#notas">Notas olfativas</a><a href="#manifesto">A nossa essência</a></div><div className="footer-col"><span className="footer-label">FALE CONOSCO</span><a href={wa} target="_blank" rel="noreferrer">WhatsApp <ArrowUpRight size={13} /></a><a href={settings.instagram_url} target="_blank" rel="noreferrer"><Instagram size={13} /> {settings.instagram_handle}</a>{settings.support_email && <a href={`mailto:${settings.support_email}`}>{settings.support_email}</a>}</div><div className="footer-signoff"><span>{settings.editorial_content.footer_signoff}</span><a href={wa} target="_blank" rel="noreferrer"><ArrowUpRight /></a></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} {settings.store_name}. Todos os direitos reservados.</span><span>{settings.editorial_content.footer_motto}</span><a className="admin-link" href="/admin" aria-label="Acessar Área ADM"><LockKeyhole size={13} /> Área ADM</a></div></footer>
  </div><CartDrawer open={cartOpen} onClose={closeCart} lines={cartLines} onQuantity={changeQuantity} onRemove={(id) => setCartLines((current) => current.filter((line) => line.product.id !== id))} onClear={() => setCartLines([])} settings={settings} /></>
}
