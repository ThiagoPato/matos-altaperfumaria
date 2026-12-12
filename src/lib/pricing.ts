import type { Product } from './catalog'

export const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

export function priceDetails(product: Product) {
  return {
    brl: Number(product.price),
    base: Number(product.base_price ?? product.price),
    currency: product.base_currency || 'BRL',
  }
}
