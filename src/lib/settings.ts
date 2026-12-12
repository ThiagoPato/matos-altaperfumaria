import { defaultSettings, type StoreSettings } from '../data/defaults'
import { supabase } from './supabase'

// Contract da vitrine: uma linha em store_settings com as colunas de StoreSettings.
// Valores ausentes ou conexão indisponível mantêm a identidade inicial da loja.
export async function loadStoreSettings(): Promise<StoreSettings> {
  if (!supabase) return defaultSettings
  const { data, error } = await supabase.from('store_settings').select('*').limit(1).maybeSingle()
  if (error || !data) return defaultSettings
  const row = data as Partial<StoreSettings>
  const values = Object.fromEntries(Object.entries(row).filter(([, value]) => value !== null))
  return {
    ...defaultSettings,
    ...values,
    editorial_content: { ...defaultSettings.editorial_content, ...(row.editorial_content || {}) },
  }
}

export function whatsappLink(settings: StoreSettings, message = settings.whatsapp_message) {
  const phone = settings.whatsapp_number.replace(/\D/g, '')
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
}
