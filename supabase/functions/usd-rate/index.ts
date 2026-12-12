import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
}

type Quote = { rate: number; source: string }

async function fetchWithTimeout(url: string, timeoutMs = 5000) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { accept: "application/json" } })
    if (!response.ok) throw new Error("Provider returned HTTP " + response.status)
    return await response.json()
  } finally {
    clearTimeout(timeout)
  }
}

async function getQuote(): Promise<Quote> {
  try {
    const payload = await fetchWithTimeout("https://economia.awesomeapi.com.br/json/last/USD-BRL")
    const quote = payload?.USDBRL
    const bid = Number(quote?.bid)
    const ask = Number(quote?.ask)
    const rate = bid > 0 && ask > 0 ? (bid + ask) / 2 : Number(quote?.bid)
    if (Number.isFinite(rate) && rate >= 0.01 && rate <= 100) return { rate, source: "AwesomeAPI" }
  } catch { /* tenta a fonte de referência */ }

  const fallback = await fetchWithTimeout("https://api.frankfurter.dev/v2/rate/usd/brl")
  const rate = Number(fallback?.rate)
  if (!Number.isFinite(rate) || rate < 0.01 || rate > 100) throw new Error("Cotação de fallback inválida.")
  return { rate, source: "Frankfurter" }
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders })
  if (request.method !== "POST") return new Response(JSON.stringify({ error: "Método não permitido." }), { status: 405, headers: corsHeaders })

  const url = Deno.env.get("SUPABASE_URL")
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")
  if (!url || !serviceKey) return new Response(JSON.stringify({ error: "Configuração Supabase ausente." }), { status: 500, headers: corsHeaders })

  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data: settings, error: readError } = await db.from("store_settings").select("usd_rate,last_usd_sync").eq("id", true).maybeSingle()
  if (readError) return new Response(JSON.stringify({ error: readError.message }), { status: 500, headers: corsHeaders })

  const cachedRate = Number(settings?.usd_rate || 0)
  const cachedAt = settings?.last_usd_sync ? new Date(settings.last_usd_sync) : null
  if (cachedRate > 0 && cachedAt && Date.now() - cachedAt.getTime() < 5 * 60 * 1000) {
    return new Response(JSON.stringify({ rate: cachedRate, last_usd_sync: settings.last_usd_sync, source: "cache", cached: true }), { headers: corsHeaders })
  }

  try {
    const quote = await getQuote()
    const syncedAt = new Date().toISOString()
    const { data, error } = await db.rpc("apply_usd_rate", { p_rate: quote.rate, p_synced_at: syncedAt })
    if (error) throw error
    return new Response(JSON.stringify({ rate: quote.rate, last_usd_sync: syncedAt, source: quote.source, cached: false, updated_products: data?.updated_products ?? 0 }), { headers: corsHeaders })
  } catch (error) {
    if (cachedRate > 0 && cachedAt) return new Response(JSON.stringify({ rate: cachedRate, last_usd_sync: settings.last_usd_sync, source: "cache-fallback", cached: true, stale: true }), { headers: corsHeaders })
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Não foi possível consultar a cotação." }), { status: 503, headers: corsHeaders })
  }
})
