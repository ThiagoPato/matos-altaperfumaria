import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
}

function base64Utf8(value: string) {
  const bytes = new TextEncoder().encode(value)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function defaultKey(legacyName: string, namedKeysName: string) {
  const legacy = Deno.env.get(legacyName)
  if (legacy) return legacy
  try { return JSON.parse(Deno.env.get(namedKeysName) || '{}').default as string | undefined } catch { return undefined }
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return response({ error: 'Use POST.' }, 405)

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const anonKey = defaultKey('SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEYS')
  const serviceKey = defaultKey('SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SECRET_KEYS')
  const githubToken = Deno.env.get('GITHUB_TOKEN')
  const repository = Deno.env.get('GITHUB_REPOSITORY')
  const branch = Deno.env.get('GITHUB_SYNC_BRANCH') || 'main'
  if (!supabaseUrl || !anonKey || !serviceKey || !githubToken || !repository) {
    return response({ error: 'A integração ainda não está configurada no ambiente seguro.' }, 503)
  }
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository)) {
    return response({ error: 'GITHUB_REPOSITORY deve estar no formato proprietário/repositório.' }, 500)
  }

  const bearer = request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  if (!bearer) return response({ error: 'Autenticação obrigatória.' }, 401)
  const authClient = createClient(supabaseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data: authData, error: authError } = await authClient.auth.getUser(bearer)
  if (authError || !authData.user || authData.user.app_metadata?.role !== 'admin') {
    return response({ error: 'Apenas a conta administradora pode sincronizar.' }, 403)
  }

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data: log, error: logError } = await admin.from('sync_logs')
    .insert({ status: 'pending', message: 'Sincronização solicitada pelo painel administrativo.' })
    .select('id').single()
  if (logError || !log) return response({ error: `Não foi possível registrar a sincronização: ${logError?.message || 'erro interno'}` }, 500)

  try {
    const [settingsResult, productsResult, promotionsResult] = await Promise.all([
      admin.from('store_settings').select('*').limit(1).maybeSingle(),
      admin.from('products').select('*, product_media(*)').eq('is_active', true).order('name'),
      admin.from('discounts').select('id,name,discount_type,value,applies_to,product_id,category,starts_at,ends_at').eq('is_active', true).is('code', null),
    ])
    if (settingsResult.error) throw new Error(settingsResult.error.message)
    if (productsResult.error) throw new Error(productsResult.error.message)
    if (promotionsResult.error) throw new Error(promotionsResult.error.message)

    const products = (productsResult.data || []).map((product) => ({
      ...product,
      product_media: (product.product_media || []).map((media) => {
        const { data } = admin.storage.from(media.storage_bucket).getPublicUrl(media.storage_path)
        return { ...media, public_url: data.publicUrl }
      }),
    }))
    const snapshot = {
      store_settings: settingsResult.data,
      products,
      public_promotions: promotionsResult.data || [],
    }
    const contents = JSON.stringify(snapshot, null, 2)
    const filePath = 'store-snapshot.json'
    const apiBase = `https://api.github.com/repos/${repository}`
    const headers = {
      Authorization: `Bearer ${githubToken}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
      'User-Agent': 'MatosAltaPerfumaria-Sync',
    }
    const currentResponse = await fetch(`${apiBase}/contents/${filePath}?ref=${encodeURIComponent(branch)}`, { headers })
    let fileSha: string | undefined
    if (currentResponse.ok) {
      const current = await currentResponse.json()
      fileSha = current.sha
      if (current.content && current.encoding === 'base64') {
        const existing = new TextDecoder().decode(Uint8Array.from(atob(current.content.replace(/\s/g, '')), (char) => char.charCodeAt(0)))
        if (existing === contents) {
          await admin.from('sync_logs').update({ status: 'synced', message: 'O snapshot já estava atualizado no GitHub.' }).eq('id', log.id)
          return response({ status: 'synced', message: 'O snapshot já estava atualizado.' })
        }
      }
    } else if (currentResponse.status !== 404) {
      throw new Error(`GitHub não conseguiu ler o snapshot (${currentResponse.status}).`)
    }

    const writeResponse = await fetch(`${apiBase}/contents/${filePath}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        message: 'Sync store catalog and settings from admin',
        branch,
        content: base64Utf8(contents),
        ...(fileSha ? { sha: fileSha } : {}),
      }),
    })
    const result = await writeResponse.json()
    if (!writeResponse.ok) throw new Error(`GitHub recusou a atualização (${writeResponse.status}): ${result.message || 'erro na API'}`)

    await admin.from('sync_logs').update({
      status: 'synced',
      message: 'Configurações, catálogo e promoções públicas atualizados no GitHub.',
      commit_sha: result.commit?.sha || null,
    }).eq('id', log.id)
    return response({ status: 'synced', commit_sha: result.commit?.sha || null })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Falha inesperada na sincronização.'
    await admin.from('sync_logs').update({ status: 'error', message }).eq('id', log.id)
    return response({ status: 'error', error: message }, 502)
  }
})
