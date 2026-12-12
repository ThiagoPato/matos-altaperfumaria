import { supabase } from './supabase'

export type GithubSyncState = 'synced' | 'pending' | 'error'
export type GithubSyncResult = { status: GithubSyncState; message: string; commit_sha?: string | null }

export async function syncStoreToGitHub(): Promise<GithubSyncResult> {
  if (!supabase) return { status: 'error', message: 'Supabase não está conectado.' }
  const { data, error } = await supabase.functions.invoke('github-sync', { method: 'POST' })
  if (error) return { status: 'error', message: error.message || 'Não foi possível iniciar a sincronização.' }
  if (data?.status === 'synced') return { status: 'synced', message: data.message || 'Snapshot atualizado no GitHub.', commit_sha: data.commit_sha }
  return { status: 'error', message: data?.error || 'A sincronização terminou com erro.' }
}
