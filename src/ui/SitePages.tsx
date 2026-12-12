import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronLeft, ChevronRight, Instagram, MessageCircle, PackageCheck, Sparkles } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import type { StoreSettings } from '../data/defaults'
import type { Product } from '../lib/catalog'
import { brl, usd } from '../lib/pricing'
import { whatsappLink } from '../lib/settings'

function Reveal({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduced = useReducedMotion()
  return <motion.div className={className} initial={reduced ? false : { opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.12 }} transition={{ duration: reduced ? 0 : 0.55, delay, ease: [0.22, 1, 0.36, 1] }}>{children}</motion.div>
}


function OrbitalRings() {
  const reduced = useReducedMotion()
  return <motion.div className="hero-orbit-stage" aria-hidden="true">
    <svg className="hero-orbit-svg" viewBox="0 0 520 520" fill="none" xmlns="http://www.w3.org/2000/svg" focusable="false">
      <defs>
        <linearGradient id="orbit-gold" x1="0" y1="0" x2="520" y2="520" gradientUnits="userSpaceOnUse"><stop stopColor="#E5C158" stopOpacity=".12"/><stop offset=".48" stopColor="#F0D99A" stopOpacity=".88"/><stop offset="1" stopColor="#D4AF37" stopOpacity=".16"/></linearGradient>
        <linearGradient id="orbit-glint" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#FFF1C6" stopOpacity="0"/><stop offset=".52" stopColor="#F7D987" stopOpacity=".95"/><stop offset="1" stopColor="#D4AF37" stopOpacity="0"/></linearGradient>
      </defs>
      <g className="orbit-back orbit-drift-one">
        <motion.ellipse cx="260" cy="258" rx="220" ry="93" transform="rotate(-27 260 258)" stroke="url(#orbit-gold)" strokeWidth="1.05" initial={reduced ? false : { pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: .42 }} transition={{ duration: reduced ? 0 : 1.45, ease: [0.22, 1, 0.36, 1] }}/>
        <motion.ellipse cx="260" cy="258" rx="238" ry="122" transform="rotate(58 260 258)" stroke="#D4AF37" strokeOpacity=".22" strokeWidth=".9" initial={reduced ? false : { pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: .28 }} transition={{ duration: reduced ? 0 : 1.7, delay: .12 }}/>
      </g>
      <g className="orbit-mid orbit-drift-two">
        <motion.ellipse cx="260" cy="258" rx="184" ry="151" transform="rotate(-12 260 258)" stroke="url(#orbit-gold)" strokeWidth=".9" initial={reduced ? false : { pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: .34 }} transition={{ duration: reduced ? 0 : 1.55, delay: .2 }}/>
        <motion.path d="M64 300C112 112 356 57 454 196" stroke="url(#orbit-glint)" strokeWidth="1.1" strokeLinecap="round" initial={reduced ? false : { pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: .52 }} transition={{ duration: reduced ? 0 : 1.8, delay: .28 }}/>
      </g>
      <g className="orbit-front orbit-drift-three">
        <motion.ellipse cx="260" cy="258" rx="211" ry="75" transform="rotate(18 260 258)" stroke="#E5C158" strokeOpacity=".26" strokeWidth=".85" initial={reduced ? false : { pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: .38 }} transition={{ duration: reduced ? 0 : 1.6, delay: .34 }}/>
        <motion.path d="M102 355C181 421 351 423 430 318" stroke="url(#orbit-gold)" strokeWidth="1" strokeLinecap="round" initial={reduced ? false : { pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: .42 }} transition={{ duration: reduced ? 0 : 1.65, delay: .4 }}/>
      </g>
    </svg>
    <svg className="hero-orbit-foreground" viewBox="0 0 520 520" fill="none" xmlns="http://www.w3.org/2000/svg" focusable="false">
      <motion.path d="M112 346C166 401 351 424 414 345" stroke="url(#orbit-gold)" strokeWidth="1.05" strokeLinecap="round" initial={reduced ? false : { pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: .3 }} transition={{ duration: reduced ? 0 : 1.5, delay: .48 }}/>
    </svg>
  </motion.div>
}

export function HomePage({ settings, products }: { settings: StoreSettings; products: Product[] }) {
  const featured = (products.filter((product) => product.is_featured).length ? products.filter((product) => product.is_featured) : products).slice(0, 3)
  return <main className="home-page">
    <section className="hero">
      <div className="hero-grain" />
      <div className="hero-copy"><Reveal><p className="eyebrow"><span className="eyebrow-line" /> {settings.editorial_content.hero_eyebrow}</p></Reveal>
        <Reveal delay={0.08}><h1>{settings.tagline.split(' ').slice(0, 2).join(' ')}<br /><em>{settings.tagline.split(' ').slice(2).join(' ')}</em></h1></Reveal>
        <Reveal delay={0.15}><p className="hero-subtitle">{settings.subtitle}</p><div className="hero-buttons"><Link className="button button-gold" to="/produtos">{settings.cta_text}<ArrowRight size={16} /></Link><Link className="text-link" to="/sobre">Conheça a Matos <ArrowUpRight size={15} /></Link></div></Reveal>
      </div>
      <div
        className="hero-art"
        aria-label="Frasco de perfume envolvido por linhas orbitais douradas"
        role="img"
        onPointerMove={(event) => {
          if (event.pointerType !== 'mouse') return
          const bounds = event.currentTarget.getBoundingClientRect()
          const x = (event.clientX - bounds.left) / bounds.width - 0.5
          const y = (event.clientY - bounds.top) / bounds.height - 0.5
          event.currentTarget.style.setProperty('--orbit-pointer-x', String(x * 10) + 'px')
          event.currentTarget.style.setProperty('--orbit-pointer-y', String(y * 10) + 'px')
        }}
        onPointerLeave={(event) => {
          event.currentTarget.style.setProperty('--orbit-pointer-x', '0px')
          event.currentTarget.style.setProperty('--orbit-pointer-y', '0px')
        }}
      >
        <div className="hero-halo" />
        <OrbitalRings />
        <div className="bottle">
          <div className="bottle-cap" />
          <div className="bottle-neck" />
          <div className="bottle-body">
            <span className="bottle-insignia">M</span>
            <span className="bottle-rule" />
            <span className="bottle-label">{settings.editorial_content.bottle_label}</span>
          </div>
        </div>
        <div className="hero-stem stem-one" />
        <div className="hero-stem stem-two" />
        <span className="hero-art-caption">EAU DE PARFUM · 100 ML</span>
        <div className="hero-seal"><Sparkles size={16} /><span>UMA ESCOLHA<br />SÓ SUA</span></div>
      </div>
      <div className="hero-bottom"><span>01 — 03</span><span>DESCUBRA O QUE TE DEFINE</span><Link to="/produtos" aria-label="Ir ao catálogo"><ArrowDownIcon /></Link></div>
    </section>

    <section className="intro section-pad"><Reveal><p className="eyebrow dark-eyebrow"><span className="eyebrow-line" /> UMA EXPERIÊNCIA PESSOAL</p><h2>{settings.editorial_line}</h2><p className="intro-copy">{settings.editorial_content.manifesto_body}</p><Link className="text-link dark-link" to="/sobre">Nossa história <ArrowRight size={15} /></Link></Reveal><div className="intro-note"><span>NOTA DE CURADORIA</span><p>“{settings.editorial_content.curator_note}”</p><small>— {settings.store_name.toLocaleUpperCase('pt-BR')}</small></div></section>

    <section className="featured-preview section-pad"><div className="section-heading"><div><p className="eyebrow"><span className="eyebrow-line" /> DESTAQUES DA CURADORIA</p><h2>Descobertas para<br /><em>ficar na memória.</em></h2></div><Link className="text-link" to="/produtos">Ver catálogo completo <ArrowRight size={15} /></Link></div>
      {featured.length ? <div className="featured-grid">{featured.map((product, index) => <Reveal key={product.id} delay={index * 0.08}><Link className="featured-card" to={"/produto/" + encodeURIComponent(product.slug)}><div className="featured-card-image">{product.product_media[0]?.media_type === 'image' ? <img src={product.product_media[0].url} alt={product.product_media[0].alt_text || product.name} loading="lazy" decoding="async" /> : product.product_media[0]?.media_type === 'video' ? <video src={product.product_media[0].url} muted playsInline preload="none" /> : <span>M</span>}<span className="featured-card-arrow"><ArrowUpRight size={18} /></span></div><span className="product-category">{product.category}</span><h3>{product.name}</h3>{product.base_currency === 'USD' && <small className="price-base">Valor em dólar: {usd.format(Number(product.base_price))}</small>}<strong className="product-price">Valor em real: {brl.format(product.price)}</strong></Link></Reveal>)}</div> : <div className="catalog-message">A curadoria está sendo preparada.</div>}
      <div className="featured-cta"><Link className="button button-gold" to="/produtos">Explorar todos os perfumes <ArrowRight size={15} /></Link></div>
    </section>

    <section className="curation section-pad"><div className="section-heading"><div><p className="eyebrow"><span className="eyebrow-line" /> {settings.editorial_content.curation_eyebrow}</p><h2>{settings.editorial_content.curation_title}</h2></div><p className="heading-aside">{settings.editorial_content.curation_intro}</p></div><div className="category-grid">{settings.editorial_content.curation_cards.map((item, index) => <Reveal key={item.name + index} delay={index * 0.08}><Link className="category-card" to="/produtos"><div className="category-image" style={{ backgroundImage: "linear-gradient(180deg, transparent 25%, rgba(20,16,14,.75)), url('" + item.image_url + "')" }}><span className="category-number">0{index + 1} / 0{settings.editorial_content.curation_cards.length}</span><span className="category-arrow"><ArrowUpRight size={18} /></span></div><h3>{item.name}</h3><p>{item.subtitle}</p></Link></Reveal>)}</div></section>

    <section className="notes-section section-pad"><div className="section-heading notes-heading"><div><p className="eyebrow dark-eyebrow"><span className="eyebrow-line" /> {settings.editorial_content.notes_eyebrow}</p><h2>{settings.editorial_content.notes_title}</h2></div><p className="heading-aside">{settings.editorial_content.notes_intro}</p></div><div className="notes-grid">{settings.editorial_content.notes.map((note, index) => <Reveal key={note.name + index}><article className={"note-card note-" + note.tone}><span className="note-number">0{index + 1} — FAMÍLIA</span><div className="note-symbol">{note.tone === 'amber' ? '◒' : note.tone === 'wood' ? '⌁' : '✳'}</div><h3>{note.name}</h3><p>{note.description}</p></article></Reveal>)}</div></section>

    <section className="quote-band"><div className="quote-ornament">✳</div><Reveal><p className="eyebrow">{settings.editorial_content.quote_eyebrow}</p><blockquote>“{settings.editorial_content.quote_text}”</blockquote><Link className="button button-outline" to="/produtos">{settings.cta_text} <ArrowRight size={16} /></Link></Reveal></section>
    <section className="trust">{settings.editorial_content.trust_items.map((item, index) => { const Icon = [Check, PackageCheck, MessageCircle][index % 3]; return <div className="trust-item" key={item.title + index}><Icon /><span><strong>{item.title}</strong><small>{item.description}</small></span></div> })}</section>
  </main>
}

function ArrowDownIcon() {
  return <span aria-hidden="true" className="arrow-down-glyph">↓</span>
}

export function ProductPage({ products, settings, onAdd }: { products: Product[]; settings: StoreSettings; onAdd: (product: Product, quantity: number) => void }) {
  const { slug } = useParams()
  const navigate = useNavigate()
  const product = products.find((item) => item.slug === slug)
  const [mediaIndex, setMediaIndex] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const addButtonRef = useRef<HTMLButtonElement>(null)
  const [showStickyBuy, setShowStickyBuy] = useState(false)
  const [footerVisible, setFooterVisible] = useState(false)
  useEffect(() => {
    const button = addButtonRef.current, footer = document.querySelector('.footer')
    const observers: IntersectionObserver[] = []
    if (button) { const observer = new IntersectionObserver(([entry]) => setShowStickyBuy(!entry.isIntersecting), { threshold: 0.2 }); observer.observe(button); observers.push(observer) }
    if (footer) { const observer = new IntersectionObserver(([entry]) => setFooterVisible(entry.isIntersecting), { rootMargin: '0px 0px 72px 0px' }); observer.observe(footer); observers.push(observer) }
    return () => observers.forEach((observer) => observer.disconnect())
  }, [product?.id])
  if (!product) return <section className="route-message"><h1>Perfume não encontrado</h1><Link className="button button-gold" to="/produtos">Voltar ao catálogo</Link></section>
  const currentMedia = product.product_media[mediaIndex]
  const related = products.filter((item) => item.id !== product.id && (item.category === product.category || item.olfactive_families.some((family) => product.olfactive_families.includes(family)))).slice(0, 4)
  const maximum = product.availability === 'ready_to_ship' ? product.stock : 99
  const ask = whatsappLink(settings, "Olá! Tenho uma dúvida sobre " + product.name + ".")
  function add() { if (!product) return; onAdd(product, quantity); navigate('/carrinho') }
  return <main className="product-page section-pad">
    <Link className="back-link" to="/produtos"><ArrowLeft size={15} /> Voltar ao catálogo</Link>
    <div className="product-detail-grid">
      <div className="product-gallery"><div className="product-gallery-main">{currentMedia ? currentMedia.media_type === 'video' ? <video src={currentMedia.url} controls playsInline preload="metadata" /> : <img src={currentMedia.url} alt={currentMedia.alt_text || product.name} decoding="async" /> : <div className="product-placeholder"><span>M</span><small>{product.category}</small></div>}{product.product_media.length > 1 && <><button className="gallery-arrow previous" aria-label="Mídia anterior" onClick={() => setMediaIndex((mediaIndex + product.product_media.length - 1) % product.product_media.length)}><ChevronLeft /></button><button className="gallery-arrow next" aria-label="Próxima mídia" onClick={() => setMediaIndex((mediaIndex + 1) % product.product_media.length)}><ChevronRight /></button></>}</div>
        {product.product_media.length > 1 && <div className="product-thumbnails">{product.product_media.map((media, index) => <button className={index === mediaIndex ? 'selected' : ''} key={media.id} onClick={() => setMediaIndex(index)} aria-label={"Abrir mídia " + (index + 1)}>{media.media_type === 'video' ? <video src={media.url} muted playsInline preload="none" /> : <img src={media.url} alt="" loading="lazy" decoding="async" />}</button>)}</div>}</div>
      <section className="product-detail-copy"><div className="product-purchase-summary"><span className="eyebrow dark-eyebrow">{product.category}</span><h1>{product.name}</h1><span className="product-stock-tag">{product.availability === 'ready_to_ship' ? 'Pronta entrega' : 'Sob encomenda'}</span>
        {product.base_currency === 'USD' && <p className="price-base">Valor em dólar: {usd.format(Number(product.base_price))}</p>}
        <p className="product-detail-price">Valor em real: {brl.format(Number(product.price))}</p>
        {product.base_currency === 'USD' && <small className="rate-disclaimer">Conversão indicativa pela cotação salva no momento da atualização.</small>}</div><p className="product-detail-description">{product.description}</p>
        <div className="product-detail-stock">{product.availability === 'ready_to_ship' ? product.stock > 0 ? product.stock + ' disponível(is) para pronta entrega' : 'Sem estoque no momento' : 'Disponível sob encomenda'}</div>
        <section className="product-notes-detail"><h2>Perfil olfativo</h2><p>{product.olfactive_families.join(' · ') || 'Consulte nossa curadoria.'}</p><div><span><strong>Saída</strong>{product.top_notes.join(', ') || '—'}</span><span><strong>Coração</strong>{product.heart_notes.join(', ') || '—'}</span><span><strong>Fundo</strong>{product.base_notes.join(', ') || '—'}</span></div></section>
        {product.availability === 'ready_to_ship' && maximum > 0 && <label className="quantity-picker">Quantidade<select value={quantity} onChange={(event) => setQuantity(Math.min(maximum, Number(event.target.value)))}>{Array.from({ length: Math.min(maximum, 10) }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>)}</select></label>}
        <button ref={addButtonRef} className="button button-gold detail-add" disabled={maximum < 1} onClick={add}>Adicionar ao carrinho <ArrowRight size={16} /></button>
        <a className="text-link dark-link" href={ask} target="_blank" rel="noopener noreferrer">Tirar dúvida pelo WhatsApp <ArrowUpRight size={15} /></a>
      </section>
    </div>
    {showStickyBuy && !footerVisible && maximum > 0 && <div className="mobile-buy-bar"><span><small>VALOR EM REAL</small><strong>{brl.format(Number(product.price))}</strong></span><button className="button button-gold" onClick={add}>Adicionar ao carrinho <ArrowRight size={16} /></button></div>}
    {related.length > 0 && <section className="related-products"><div className="section-heading"><h2>Também pode combinar com</h2><Link to="/produtos">Ver todos <ArrowRight size={15} /></Link></div><div className="featured-grid">{related.map((item) => <Link className="featured-card" key={item.id} to={"/produto/" + encodeURIComponent(item.slug)}><div className="featured-card-image">{item.product_media[0]?.media_type === 'image' ? <img src={item.product_media[0].url} alt="" /> : <span>M</span>}</div><span className="product-category">{item.category}</span><h3>{item.name}</h3>{item.base_currency === 'USD' && <small className="price-base">Valor em dólar: {usd.format(Number(item.base_price))}</small>}<strong className="product-price">Valor em real: {brl.format(Number(item.price))}</strong></Link>)}</div></section>}
  </main>
}

export function AboutPage({ settings }: { settings: StoreSettings }) {
  const help = whatsappLink(settings)
  return <main className="about-page section-pad"><p className="eyebrow dark-eyebrow"><span className="eyebrow-line" /> SOBRE A {settings.store_name.toLocaleUpperCase('pt-BR')}</p><h1>{settings.editorial_line}</h1><p className="about-lead">{settings.editorial_content.about_story}</p><div className="about-grid"><article><Sparkles /><h2>Curadoria com intenção</h2><p>{settings.editorial_content.curator_note}</p><p>{settings.editorial_content.curation_intro}</p></article><article><PackageCheck /><h2>Encomenda e envio</h2><p>{settings.shipping_text}</p><p>{settings.editorial_content.order_policy}</p><p>{settings.editorial_content.shipping_policy}</p></article><article><MessageCircle /><h2>Atendimento</h2><p>{settings.editorial_content.support_copy}</p><a className="button button-gold" href={help} target="_blank" rel="noopener noreferrer">Falar no WhatsApp <ArrowUpRight size={15} /></a><a className="about-instagram" href={settings.instagram_url} target="_blank" rel="noopener noreferrer"><Instagram size={16} /> {settings.instagram_handle}</a>{settings.support_email && <a href={"mailto:" + settings.support_email}>{settings.support_email}</a>}</article></div></main>
}

export function NotFoundPage() {
  return <main className="route-message"><h1>Esta página não foi encontrada</h1><Link className="button button-gold" to="/">Ir para a página inicial</Link></main>
}

