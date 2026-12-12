import { supabase } from './supabase'

export type UsdRateResult = { rate: number; last_usd_sync: string; source: string; cached: boolean }

export async function refreshUsdRate(): Promise<UsdRateResult | null> {
  if (!supabase) return null
  const { data, error } = await supabase.functions.invoke('usd-rate', { body: {} })
  if (error) throw error
  if (!data || typeof data.rate !== 'number' || data.rate <= 0) throw new Error('A cotação recebida é inválida.')
  return data as UsdRateResult
}
