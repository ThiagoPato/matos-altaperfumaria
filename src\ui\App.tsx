import { useEffect, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, Check, Instagram, LockKeyhole, Menu, Search, Sparkles, X } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { defaultSettings, type StoreSettings } from '../data/defaults'
import { loadStoreSettings, whatsappLink } from '../lib/settings'

const categories = ['Nicho', 'Importados', 'Árabes', 'Pronta entrega', 'Encomendas']
const notes = [
  { number: '01', name: 'Âmbar', description: 'Quente, envolvente, impossível de esquecer.', tone: 'amber' },
  { number: '02', name: 'Madeiras', description: 'Profundidade e presença em cada acorde.', tone: 'wood' },
  { number: '03', name: 'Florais', description: 'Elegância que floresce na pele.', tone: 'flower' },
]

function Reveal({ children, delay = 0, className = '' }: { children: React.ReactNode, delay?: number, className?: string }) {
  const reduced = useReducedMotion()
  return <motion.div className={className} initial={reduced ? false : { opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: reduced ? 0 : 0.75, delay, ease: [0.22, 1, 0.36, 1] }}>{children}</motion.div>
}

export default function App() {
  const [settings, setSettings] = useState<StoreSettings>(defaultSettings)
  const [query, setQuery] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => { loadStoreSettings().then(setSettings) }, [])
  const filtered = categories.filter((item) => item.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR')))
  const wa = whatsappLink(settings)

  return <div className="site" style={{ '--gold': settings.accent_color } as React.CSSProperties}>
    <div className="announcement"><span>Curadoria exclusiva</span><i />{settings.shipping_text}</div>
    <header className="header">
      <button className="menu-toggle icon-button" aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
      <a className="wordmark" href="#inicio" aria-label={settings.store_name}><span className="wordmark-mark">M</span><span>{settings.store_name}<small>ALTA PERFUMARIA</small></span></a>
      <nav className={menuOpen ? 'nav nav-open' : 'nav'} aria-label="Navegação principal">
        <a href="#curadoria" onClick={() => setMenuOpen(false)}>A curadoria</a><a href="#notas" onClick={() => setMenuOpen(false)}>Notas olfativas</a><a href="#manifesto" onClick={() => setMenuOpen(false)}>Nossa essência</a>
      </nav>
      <div className="header-actions"><label className="search"><Search size={16} /><input aria-label="Buscar categoria" placeholder="Buscar" value={query} onChange={(e) => setQuery(e.target.value)} /></label><a className="header-cta" href={wa} target="_blank" rel="noreferrer">Atendimento <ArrowUpRight size={14} /></a></div>
    </header>
    {query && <div className="search-results">{filtered.length ? filtered.map((item) => <a key={item} href="#curadoria" onClick={() => setQuery('')}>{item}<ArrowRight size={14} /></a>) : <span>Nenhuma categoria encontrada.</span>}</div>}

    <main id="inicio">
      <section className="hero">
        <div className="hero-grain" />
        <div className="hero-copy"><Reveal><p className="eyebrow"><span className="eyebrow-line" /> A ARTE DE SER INESQUECÍVEL</p></Reveal>
          <Reveal delay={0.1}><h1>{settings.tagline.split(' ').slice(0, 2).join(' ')}<br /><em>{settings.tagline.split(' ').slice(2).join(' ')}</em></h1></Reveal>
          <Reveal delay={0.2}><p className="hero-subtitle">{settings.subtitle}</p><div className="hero-buttons"><a className="button button-gold" href="#curadoria">{settings.cta_text}<ArrowRight size={16} /></a><a className="text-link" href={wa} target="_blank" rel="noreferrer">Fale com uma especialista <ArrowUpRight size={15} /></a></div></Reveal>
        </div>
        <div className="hero-art" aria-label="Composição editorial de perfumaria" role="img"><div className="hero-halo" /><div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" /><div className="bottle"><div className="bottle-cap" /><div className="bottle-neck" /><div className="bottle-body"><span className="bottle-insignia">M</span><span className="bottle-rule" /><span className="bottle-label">MAISON<br />D'ESSENCE</span></div></div><div className="hero-stem stem-one" /><div className="hero-stem stem-two" /><span className="hero-art-caption">EAU DE PARFUM · 100 ML</span><div className="hero-seal"><Sparkles size={16} /><span>UMA ESCOLHA<br />SÓ SUA</span></div></div>
        <div className="hero-bottom"><span>01 — 03</span><span>DESCUBRA O QUE TE DEFINE</span><a href="#curadoria" aria-label="Rolar para a curadoria"><ArrowDown size={17} /></a></div>
      </section>

      <section className="intro section-pad" id="manifesto"><Reveal><p className="eyebrow dark-eyebrow"><span className="eyebrow-line" /> UMA EXPERIÊNCIA PESSOAL</p><h2>{settings.editorial_line.split('. ').map((line, i) => <span key={line}>{line}{i === 0 && <><br /></>}</span>)}</h2><p className="intro-copy">A fragrância certa não apenas acompanha você. Ela revela algo que sempre esteve aí. Nossa seleção reúne casas extraordinárias e composições feitas para permanecer na memória.</p><a className="text-link dark-link" href={wa} target="_blank" rel="noreferrer">Descubra sua assinatura <ArrowRight size={15} /></a></Reveal><div className="intro-note"><span>NOTA DE CURADORIA</span><p>“O perfume é a forma mais intensa da lembrança.”</p><small>— J. B. S. · 1923</small></div></section>

      <section className="curation section-pad" id="curadoria"><div className="section-heading"><Reveal><p className="eyebrow"><span className="eyebrow-line" /> ESCOLHIDOS COM INTENÇÃO</p><h2>Um mundo de<br /><em>descobertas.</em></h2></Reveal><Reveal delay={0.1}><p className="heading-aside">Grandes casas, criações autorais e tesouros do Oriente. Uma curadoria que começa onde o comum termina.</p></Reveal></div>
        <div className="category-grid">{[
          { name: 'Alta perfumaria', sub: 'Nomes que atravessam gerações', img: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=900&q=85', number: '01' },
          { name: 'Universo árabe', sub: 'Riqueza em cada detalhe', img: 'https://images.unsplash.com/photo-1615634260167-c8cdede054de?auto=format&fit=crop&w=900&q=85', number: '02' },
          { name: 'Nicho & autorais', sub: 'Para quem segue o próprio caminho', img: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=900&q=85', number: '03' },
        ].map((item, i) => <Reveal key={item.name} delay={i * 0.12}><a className="category-card" href={wa} target="_blank" rel="noreferrer"><div className="category-image" style={{ backgroundImage: `linear-gradient(180deg, transparent 25%, rgba(20,16,14,.75)), url('${item.img}')` }}><span className="category-number">{item.number} / 03</span><span className="category-arrow"><ArrowUpRight size={18} /></span></div><h3>{item.name}</h3><p>{item.sub}</p></a></Reveal>)}</div>
      </section>

      <section className="quote-band"><div className="quote-ornament">✳</div><Reveal><p className="eyebrow">A SUA PRESENÇA, EM OUTRA DIMENSÃO</p><blockquote>“O luxo que você sente.<br /><em>A exclusividade que te define.</em>”</blockquote><a className="button button-outline" href={wa} target="_blank" rel="noreferrer">Encontre a sua fragrância <ArrowRight size={16} /></a></Reveal></section>

      <section className="notes-section section-pad" id="notas"><div className="section-heading notes-heading"><Reveal><p className="eyebrow dark-eyebrow"><span className="eyebrow-line" /> FAMÍLIAS OLFATIVAS</p><h2>Notas que contam<br /><em>histórias.</em></h2></Reveal><Reveal delay={0.1}><p className="heading-aside">Da primeira impressão ao último rastro, cada acorde revela um capítulo diferente de você.</p></Reveal></div><div className="notes-grid">{notes.map((note, i) => <Reveal key={note.name} delay={i * 0.1}><article className={`note-card note-${note.tone}`}><span className="note-number">{note.number} — FAMÍLIA</span><div className="note-symbol">{note.tone === 'amber' ? '◒' : note.tone === 'wood' ? '⌁' : '✳'}</div><h3>{note.name}</h3><p>{note.description}</p><a href={wa} target="_blank" rel="noreferrer" aria-label={`Explorar fragrâncias ${note.name}`}><ArrowUpRight size={16} /></a></article></Reveal>)}</div></section>

      <section className="trust"><div className="trust-item"><Check /><span><strong>Curadoria autêntica</strong><small>Seleção com procedência</small></span></div><div className="trust-item"><Sparkles /><span><strong>Atendimento pessoal</strong><small>Escolhas feitas com você</small></span></div><div className="trust-item"><ArrowUpRight /><span><strong>Brasil inteiro</strong><small>Enviamos para todo o país</small></span></div></section>
    </main>

    <footer className="footer"><div className="footer-main"><div className="footer-brand"><a className="wordmark footer-wordmark" href="#inicio"><span className="wordmark-mark">M</span><span>{settings.store_name}<small>ALTA PERFUMARIA</small></span></a><p>{settings.tagline}<br />{settings.shipping_text}</p></div><div className="footer-col"><span className="footer-label">EXPLORE</span><a href="#curadoria">Nossa curadoria</a><a href="#notas">Notas olfativas</a><a href="#manifesto">A nossa essência</a></div><div className="footer-col"><span className="footer-label">FALE CONOSCO</span><a href={wa} target="_blank" rel="noreferrer">WhatsApp <ArrowUpRight size={13} /></a><a href={settings.instagram_url} target="_blank" rel="noreferrer"><Instagram size={13} /> {settings.instagram_handle}</a>{settings.support_email && <a href={`mailto:${settings.support_email}`}>{settings.support_email}</a>}</div><div className="footer-signoff"><span>O SEU PRÓXIMO CAPÍTULO</span><a href={wa} target="_blank" rel="noreferrer"><ArrowUpRight /></a></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} {settings.store_name}. Todos os direitos reservados.</span><span>FEITO PARA PERMANECER NA MEMÓRIA</span><a className="admin-link" href="/admin" aria-label="Acessar Área ADM"><LockKeyhole size={13} /> Área ADM</a></div></footer>
  </div>
}
