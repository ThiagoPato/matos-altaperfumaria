export type UsdRateQuote = { rate: number; observed_at: string; source: string }

async function fetchJson(url: string): Promise<unknown> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 8000)
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } })
    if (!response.ok) throw new Error('A fonte de cotação respondeu com erro.')
    return await response.json()
  } finally {
    window.clearTimeout(timeout)
  }
}

export async function fetchUsdQuote(): Promise<UsdRateQuote> {
  try {
    const data = await fetchJson('https://api.frankfurter.dev/v2/rate/usd/brl') as { date?: string; rate?: number }
    if (typeof data.rate === 'number' && data.rate > 0) {
      return { rate: data.rate, observed_at: data.date ? new Date(data.date).toISOString() : new Date().toISOString(), source: 'Frankfurter' }
    }
  } catch { /* tenta a fonte de contingência */ }

  try {
    const data = await fetchJson('https://open.er-api.com/v6/latest/USD') as { result?: string; time_last_update_utc?: string; rates?: { BRL?: number } }
    const rate = data.rates?.BRL
    if (data.result === 'success' && typeof rate === 'number' && rate > 0) {
      const observed = data.time_last_update_utc ? new Date(data.time_last_update_utc) : new Date()
      return { rate, observed_at: Number.isNaN(observed.getTime()) ? new Date().toISOString() : observed.toISOString(), source: 'ExchangeRate-API' }
    }
  } catch { /* erro amigável abaixo */ }
  throw new Error('As fontes de cotação não responderam. Tente novamente mais tarde.')
}
