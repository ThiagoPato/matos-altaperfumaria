export type UsdRateQuote = { rate: number; observed_at: string; source: string }

async function fetchJson(url: string): Promise<unknown> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 6000)
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } })
    if (!response.ok) throw new Error(`A fonte de cotação respondeu com HTTP ${response.status}.`)
    return await response.json()
  } finally {
    window.clearTimeout(timeout)
  }
}

function validDate(value: string | undefined, fallback = new Date()): string {
  if (!value) return fallback.toISOString()
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? fallback.toISOString() : parsed.toISOString()
}

export async function fetchUsdQuote(): Promise<UsdRateQuote> {
  // Fonte principal: AwesomeAPI. O campo ask representa a cotação de venda do dólar.
  try {
    const data = await fetchJson('https://economia.awesomeapi.com.br/json/last/USD-BRL') as {
      USDBRL?: { ask?: string; bid?: string; timestamp?: string; create_date?: string }
    }
    const quote = data.USDBRL
    const rate = Number(quote?.ask || quote?.bid)
    if (Number.isFinite(rate) && rate > 0) {
      const timestamp = quote?.timestamp ? Number(quote.timestamp) * 1000 : NaN
      const observed = Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : validDate(quote?.create_date)
      return { rate, observed_at: observed, source: 'AwesomeAPI' }
    }
  } catch { /* tenta a primeira fonte de contingência */ }

  try {
    const data = await fetchJson('https://api.frankfurter.dev/v2/rate/usd/brl') as { date?: string; rate?: number }
    if (typeof data.rate === 'number' && Number.isFinite(data.rate) && data.rate > 0) {
      return { rate: data.rate, observed_at: validDate(data.date), source: 'Frankfurter' }
    }
  } catch { /* tenta a segunda fonte de contingência */ }

  try {
    const data = await fetchJson('https://open.er-api.com/v6/latest/USD') as { result?: string; time_last_update_utc?: string; rates?: { BRL?: number } }
    const rate = data.rates?.BRL
    if (data.result === 'success' && typeof rate === 'number' && Number.isFinite(rate) && rate > 0) {
      const observed = data.time_last_update_utc ? new Date(data.time_last_update_utc) : new Date()
      return { rate, observed_at: Number.isNaN(observed.getTime()) ? new Date().toISOString() : observed.toISOString(), source: 'ExchangeRate-API' }
    }
  } catch { /* erro amigável abaixo */ }

  throw new Error('Nenhuma fonte de cotação respondeu. A última cotação salva será mantida.')
}
