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
}
