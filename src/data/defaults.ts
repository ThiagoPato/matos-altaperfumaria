export type StoreSettings = {
  store_name: string
  instagram_handle: string
  instagram_url: string
  whatsapp_number: string
  support_email: string
  tagline: string
  subtitle: string
  editorial_line: string
  cta_text: string
  shipping_text: string
  whatsapp_message: string
  accent_color: string
  usd_rate: number
  last_usd_sync: string | null
  editorial_content: EditorialContent
}

export type EditorialContent = {
  announcement: string
  hero_eyebrow: string
  bottle_label: string
  manifesto_body: string
  about_story: string
  order_policy: string
  shipping_policy: string
  support_copy: string
  curator_note: string
  curation_eyebrow: string
  curation_title: string
  curation_intro: string
  curation_cards: Array<{ name: string; subtitle: string; image_url: string }>
  quote_eyebrow: string
  quote_text: string
  notes_eyebrow: string
  notes_title: string
  notes_intro: string
  notes: Array<{ name: string; description: string; tone: string }>
  trust_items: Array<{ title: string; description: string }>
  footer_signoff: string
  footer_motto: string
}

export const defaultSettings: StoreSettings = {
  store_name: 'Matos Alta Perfumaria',
  instagram_handle: '@matosaltaperfumaria',
  instagram_url: 'https://instagram.com/matosaltaperfumaria',
  whatsapp_number: '+55 99 8124-3085',
  support_email: '',
  tagline: 'Sua assinatura olfativa exclusiva',
  subtitle: 'Perfumes importados & nicho • Pronta entrega & encomendas • Enviamos para todo o Brasil',
  editorial_line: 'O luxo que você sente. A exclusividade que te define.',
  cta_text: 'Encontre sua fragrância',
  shipping_text: 'Uma curadoria especial, entregue em todo o Brasil.',
  whatsapp_message: 'Olá! Gostaria de conhecer a curadoria da Matos Alta Perfumaria.',
  accent_color: '#c8a66a',
  usd_rate: 0,
  last_usd_sync: null,
  editorial_content: {
    announcement: 'Curadoria exclusiva',
    hero_eyebrow: 'A arte de ser inesquecível',
    bottle_label: "Maison d'essence",
    manifesto_body: 'A fragrância certa não apenas acompanha você. Ela revela algo que sempre esteve aí. Nossa seleção reúne casas extraordinárias e composições feitas para permanecer na memória.',
    about_story: 'Uma curadoria independente dedicada a fragrâncias que traduzem presença, identidade e memória.',
    order_policy: 'Após o pedido, nossa equipe confirma disponibilidade, valor do frete e prazo pelo WhatsApp.',
    shipping_policy: 'Enviamos para todo o Brasil. O frete e o prazo são informados antes da confirmação final.',
    support_copy: 'Nossa equipe ajuda você a encontrar a fragrância certa e acompanha seu pedido.',
    curator_note: 'O perfume é a forma mais intensa da lembrança.',
    curation_eyebrow: 'Escolhidos com intenção',
    curation_title: 'Um mundo de descobertas.',
    curation_intro: 'Grandes casas, criações autorais e tesouros do Oriente. Uma curadoria que começa onde o comum termina.',
    curation_cards: [
      { name: 'Alta perfumaria', subtitle: 'Nomes que atravessam gerações', image_url: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=900&q=85' },
      { name: 'Universo árabe', subtitle: 'Riqueza em cada detalhe', image_url: 'https://images.unsplash.com/photo-1615634260167-c8cdede054de?auto=format&fit=crop&w=900&q=85' },
      { name: 'Nicho & autorais', subtitle: 'Para quem segue o próprio caminho', image_url: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=900&q=85' },
    ],
    quote_eyebrow: 'A sua presença, em outra dimensão',
    quote_text: 'O luxo que você sente. A exclusividade que te define.',
    notes_eyebrow: 'Famílias olfativas',
    notes_title: 'Notas que contam histórias.',
    notes_intro: 'Da primeira impressão ao último rastro, cada acorde revela um capítulo diferente de você.',
    notes: [
      { name: 'Âmbar', description: 'Quente, envolvente, impossível de esquecer.', tone: 'amber' },
      { name: 'Madeiras', description: 'Profundidade e presença em cada acorde.', tone: 'wood' },
      { name: 'Florais', description: 'Elegância que floresce na pele.', tone: 'flower' },
    ],
    trust_items: [
      { title: 'Curadoria autêntica', description: 'Seleção com procedência' },
      { title: 'Atendimento pessoal', description: 'Escolhas feitas com você' },
      { title: 'Brasil inteiro', description: 'Enviamos para todo o país' },
    ],
    footer_signoff: 'O seu próximo capítulo',
    footer_motto: 'Feito para permanecer na memória',
  },
}

