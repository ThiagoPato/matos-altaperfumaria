import { supabase } from './supabase'

export type ProductMedia = {
  id: string
  media_type: 'image' | 'video'
  storage_bucket: string
  storage_path: string
  alt_text: string
  position: number
  url: string
}

export type Product = {
  id: string
  name: string
  slug: string
  description: string
  category: string
  price: number
  base_currency: 'USD' | 'BRL'
  base_price: number
  base_compare_at_price: number | null
  compare_at_price: number | null
  availability: 'ready_to_ship' | 'preorder'
  olfactive_families: string[]
  top_notes: string[]
  heart_notes: string[]
  base_notes: string[]
  stock: number
  is_active: boolean
  is_featured: boolean
  product_media: ProductMedia[]
}

export async function loadProducts(includeInactive = false): Promise<Product[]> {
  if (!supabase) return []
  const client = supabase
  let request = client
    .from('products')
    .select('*, product_media(*)')
    .order('is_featured', { ascending: false })
    .order('name')
  if (!includeInactive) request = request.eq('is_active', true)
  const { data, error } = await request
  if (error || !data) return []

  return data.map((item) => ({
    ...item,
    product_media: (item.product_media ?? []).map((media: Omit<ProductMedia, 'url'>) => {
      const { data: publicUrl } = client.storage.from(media.storage_bucket).getPublicUrl(media.storage_path)
      return { ...media, url: publicUrl.publicUrl }
    }).sort((a: ProductMedia, b: ProductMedia) => a.position - b.position),
  })) as Product[]
}
