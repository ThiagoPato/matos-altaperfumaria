import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Camera, Check, Eye, ImagePlus, ShoppingBag, X } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import type { Product, ProductMedia } from '../lib/catalog'
import { validateAndPrepareMedia, type ValidatedMedia } from '../lib/media'
import { fetchUsdQuote, type UsdRateQuote } from '../lib/usdRate'
import MediaCapture from './MediaCapture'

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const categoryFilters = ['Todos', 'Nicho', 'Importados', 'Árabes']
const availabilityFilters = ['Todos', 'Pronta entrega', 'Encomenda']

export type CartLine = { product: Product; quantity: number }

export default function Catalog({ products, loading, onAdd, canManageMedia, onMediaUpload, storedUsdRate, storedUsdSync }: { products: Product[]; loading: boolean; onAdd: (product: Product) => void; canManageMedia: boolean; onMediaUpload: (product: Product, media: ValidatedMedia) => Promise<void>; storedUsdRate: number; storedUsdSync: string | null }) {
  const navigate = useNavigate()
  const [selectedCategory, setSelectedCategory] = useState('Todos')
  const [selectedAvailability, setSelectedAvailability] = useState('Todos')
  const [selectedFamily, setSelectedFamily] = useState('Todos')
  const [showAllFamilies, setShowAllFamilies] = useState(false)
  const [justAdded, setJustAdded] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('featured')
  const [preview, setPreview] = useState<{ product: Product; media: ProductMedia[]; index: number } | null>(null)
  const [liveUsdQuote, setLiveUsdQuote] = useState<UsdRateQuote | null>(null)
  useEffect(() => {
    let active = true
    const refreshQuote = async () => {
      try {
        const quote = await fetchUsdQuote()
        if (active) setLiveUsdQuote(quote)
      } catch { /* mantém a cotação salva no banco como contingência visual */ }
    }
    void refreshQuote()
    const timer = window.setInterval(() => { void refreshQuote() }, 5 * 60 * 1000)
    return () => { active = false; window.clearInterval(timer) }
  }, [])
  const reduced = useReducedMotion()
  const families = [...new Set(products.flatMap((product) => product.olfactive_families))].filter(Boolean).sort((a, b) => a.localeCompare(b, 'pt-BR'))
  const shownFamilies = showAllFamilies ? families : families.slice(0, 6)
  const visible = useMemo(() => {
    const matching = products.filter((product) => {
      const categoryMatches = selectedCategory === 'Todos' || product.category.toLocaleLowerCase('pt-BR').includes(selectedCategory.toLocaleLowerCase('pt-BR'))
      const availabilityMatches = selectedAvailability === 'Todos' || (selectedAvailability === 'Pronta entrega' ? product.availability === 'ready_to_ship' : product.availability === 'preorder')
      const familyMatches = selectedFamily === 'Todos' || product.olfactive_families.some((family) => family === selectedFamily)
      const text = (product.name + ' ' + product.category + ' ' + product.description + ' ' + product.olfactive_families.join(' ')).toLocaleLowerCase('pt-BR')
      return categoryMatches && availabilityMatches && familyMatches && text.includes(search.toLocaleLowerCase('pt-BR'))
    })
    return matching.sort((a, b) => sort === 'price-asc' ? a.price - b.price : sort === 'price-desc' ? b.price - a.price : sort === 'name' ? a.name.localeCompare(b.name, 'pt-BR') : Number(b.is_featured) - Number(a.is_featured))
  }, [products, selectedCategory, selectedAvailability, selectedFamily, search, sort])

  return <section className="catalog-section section-pad" id="catalogo"><div className="section-heading catalog-heading"><div><p className="eyebrow"><span className="eyebrow-line" /> A SELEÇÃO MATOS</p><h2>Fragrâncias para<br /><em>ficar na memória.</em></h2></div><label className="catalog-search"><span>BUSCAR NA CURADORIA</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nome, nota ou família" /></label><aside className="catalog-exchange-rate" aria-label="Cotação atual do dólar"><span className="catalog-exchange-label">COTAÇÃO DO DÓLAR</span><strong>{(liveUsdQuote?.rate ?? storedUsdRate) > 0 ? currency.format(liveUsdQuote?.rate ?? storedUsdRate) : 'Indisponível'}</strong><small>{liveUsdQuote ? 'Atualizada ' + new Date(liveUsdQuote.observed_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + ' · ' + liveUsdQuote.source : storedUsdSync ? 'Última salva: ' + new Date(storedUsdSync).toLocaleString('pt-BR') : 'Consultando cotação…'}</small></aside></div>
    <div className="catalog-toolbar"><div className="catalog-filter-groups">
      <div className="filter-group" role="group" aria-label="Filtrar por categoria"><span>Categoria</span><div>{categoryFilters.map((item) => <button key={item} className={selectedCategory === item ? 'selected' : ''} onClick={() => setSelectedCategory(item)}>{item}</button>)}</div></div>
      <div className="filter-group" role="group" aria-label="Filtrar por disponibilidade"><span>Disponibilidade</span><div>{availabilityFilters.map((item) => <button key={item} className={selectedAvailability === item ? 'selected' : ''} onClick={() => setSelectedAvailability(item)}>{item}</button>)}</div></div>
      {families.length > 0 && <div className="filter-group" role="group" aria-label="Filtrar por família olfativa"><span>Família olfativa</span><div>{['Todos', ...shownFamilies].map((item) => <button key={item} className={selectedFamily === item ? 'selected' : ''} onClick={() => setSelectedFamily(item)}>{item}</button>)}{families.length > 6 && <button className="filter-more" onClick={() => setShowAllFamilies((value) => !value)}>{showAllFamilies ? 'Ver menos' : 'Ver mais'}</button>}</div></div>}
    </div><label className="catalog-sort">Ordenar por<select value={sort} onChange={(event) => setSort(event.target.value)}><option value="featured">Destaques</option><option value="name">Nome</option><option value="price-asc">Menor preço</option><option value="price-desc">Maior preço</option></select></label></div>
    {loading ? <div className="product-grid catalog-skeletons" aria-label="Carregando perfumes" aria-busy="true">{Array.from({ length: 6 }, (_, index) => <div className="skeleton-card" key={index}><div className="skeleton-media" /><div className="skeleton-line" /><div className="skeleton-line short" /><div className="skeleton-button" /></div>)}</div> : visible.length ? <div className="product-grid">{visible.map((product, index) => {
      const cover = product.product_media[0]
      return <motion.article className="product-card product-card-clickable" key={product.id} role="group" tabIndex={0} aria-label={"Abrir detalhes de " + product.name} onClick={(event) => { const target = event.target as HTMLElement; if (target.closest('a,button,input,select,textarea,[role="button"]')) return; navigate("/produto/" + encodeURIComponent(product.slug)) }} onKeyDown={(event) => { if (event.target !== event.currentTarget) return; if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); navigate("/produto/" + encodeURIComponent(product.slug)) } }} initial={reduced ? false : { opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: reduced ? 0 : .45, delay: Math.min(index % 4, 3) * .07 }}>
        <div className="product-media" onClick={() => cover && setPreview({ product, media: product.product_media, index: 0 })} role={cover ? 'button' : undefined} tabIndex={cover ? 0 : undefined} onKeyDown={(event) => { if (cover && (event.key === 'Enter' || event.key === ' ')) setPreview({ product, media: product.product_media, index: 0 }) }}>
          {cover ? cover.media_type === 'video' ? <video src={cover.url} muted playsInline preload="none" /> : <img src={cover.url} alt={cover.alt_text || product.name} loading="lazy" decoding="async" /> : <div className="product-placeholder"><span>M</span><small>{product.category}</small></div>}
          {product.product_media.length > 0 && <span className="media-count"><Eye size={12} /> {product.product_media.length} mídia{product.product_media.length > 1 ? 's' : ''}</span>}
        </div>
        <div className="product-info"><div className="product-card-summary"><span className="product-category">{product.category}{product.olfactive_families[0] ? ` · ${product.olfactive_families[0]}` : ''}</span><h3>{product.name}</h3><span className="product-stock-tag">{product.availability === 'ready_to_ship' ? 'Pronta entrega' : 'Sob encomenda'}</span>{product.base_currency === 'USD' && <small className="price-base">Valor em dólar: {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(product.base_price))}</small>}<div className="product-price-row"><span className="product-price-label">Valor em real</span><span className="product-price">{currency.format(product.price)}</span>{product.compare_at_price && product.compare_at_price > product.price && <del>{currency.format(product.compare_at_price)}</del>}</div></div><p className="product-description">{product.description || 'Uma composição selecionada pela curadoria Matos.'}</p><Link className="product-details-link" to={"/produto/" + encodeURIComponent(product.slug)} aria-label={"Ver detalhes de " + product.name}>Ver detalhes do perfume <ArrowRight size={13} /></Link><button className={justAdded === product.id ? 'product-add just-added' : 'product-add'} disabled={product.availability === 'ready_to_ship' && product.stock < 1} onClick={() => { onAdd(product); setJustAdded(product.id); window.setTimeout(() => setJustAdded((current) => current === product.id ? null : current), 1200) }}>{justAdded === product.id ? <Check size={15} /> : <ShoppingBag size={15} />}{product.availability === 'ready_to_ship' && product.stock < 1 ? 'Indisponível' : justAdded === product.id ? 'Adicionado ao carrinho' : 'Adicionar ao carrinho'}<ArrowRight size={14} /></button>{canManageMedia && <MediaControls product={product} onUpload={onMediaUpload} />}</div>
      </motion.article>
    })}</div> : <div className="catalog-message"><span>{products.length ? 'Nenhuma fragrância encontrada com esse filtro.' : 'A curadoria está sendo preparada.'}</span><small>{products.length ? 'Experimente outra busca ou categoria.' : 'Fale conosco para consultar pronta entrega e encomendas.'}</small></div>}
    {preview && <div className="preview-scrim" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setPreview(null) }}><div className="preview-dialog" role="dialog" aria-modal="true" aria-label={`Mídia de ${preview.product.name}`}><button className="preview-close" onClick={() => setPreview(null)} aria-label="Fechar prévia"><X /></button>{preview.media[preview.index]?.media_type === 'video' ? <video className="preview-content" src={preview.media[preview.index].url} controls autoPlay playsInline /> : <img className="preview-content" src={preview.media[preview.index]?.url} alt={preview.media[preview.index]?.alt_text || preview.product.name} decoding="async" />}{preview.media.length > 1 && <div className="preview-controls"><button onClick={() => setPreview({ ...preview, index: (preview.index + preview.media.length - 1) % preview.media.length })} aria-label="Mídia anterior"><ArrowLeft /></button><span>{preview.index + 1} / {preview.media.length}</span><button onClick={() => setPreview({ ...preview, index: (preview.index + 1) % preview.media.length })} aria-label="Próxima mídia"><ArrowRight /></button></div>}<p>{preview.product.name}</p></div></div>}
  </section>
}

export function MediaControls({ product, onUpload, onFeedback }: { product: Product; onUpload: (product: Product, media: ValidatedMedia) => Promise<void>; onFeedback?: (message: string, isError: boolean) => void }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [capture, setCapture] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(file: File) {
    setBusy(true); setMessage('')
    let prepared: ValidatedMedia | undefined
    try { prepared = await validateAndPrepareMedia(file); await onUpload(product, prepared); setMessage('Mídia adicionada.') }
    catch (error) { const message = error instanceof Error ? error.message : 'Não foi possível enviar a mídia.'; setMessage(message); onFeedback?.(message, true) }
    finally { if (prepared) URL.revokeObjectURL(prepared.previewUrl); setBusy(false) }
  }
  return <div className="media-controls"><button onClick={() => inputRef.current?.click()} disabled={busy}><ImagePlus size={13} /> {busy ? 'Enviando…' : 'Enviar mídia'}</button><button onClick={() => setCapture(true)} disabled={busy}><Camera size={13} /> Câmera</button><input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" hidden onChange={(event) => { const file = event.target.files?.[0]; if (file) void submit(file); event.target.value = '' }} />{message && <small role="status">{message}</small>}{capture && <MediaCapture onClose={() => setCapture(false)} onConfirm={(media) => { void submit(media.file) }} />}</div>
}

