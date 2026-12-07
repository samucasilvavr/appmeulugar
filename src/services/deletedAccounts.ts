// Serviço do histórico de contas excluídas (deleted_accounts_log).
//
// Leitura/limpeza SOMENTE pelas rotas customizadas do admin
// (pocketbase/hooks/deleted_accounts.pb.js) — criadas porque a regra de API
// list da coleção não é visível pelo app-admin (não é superusuário).
import pb from '@/lib/pocketbase/client'
import { getErrorMessage } from '@/lib/pocketbase/errors'

export interface DeletedAccountEntry {
  id: string
  profile: 'interessado' | 'corretor'
  state: string
  city: string
  reason: string
  display_name: string
  excluded_at: string
  created: string
}

export interface DeletedAccountsResponse {
  items: DeletedAccountEntry[]
  page: number
  perPage: number
  total: number
}

function adminHeaders(): { [key: string]: string } {
  const token = pb.authStore.token
  const headers: { [key: string]: string } = {}
  if (token) headers.Authorization = token
  return headers
}

/** Lista os registros de contas excluídas, do mais recente para o mais antigo. */
export async function getDeletedAccounts(page = 1, perPage = 50): Promise<DeletedAccountsResponse> {
  try {
    const res = await pb.send<DeletedAccountsResponse>(
      '/backend/v1/appmeulugar/admin/deleted-accounts',
      {
        method: 'GET',
        query: { page: String(page), perPage: String(perPage) },
        headers: adminHeaders(),
      },
    )
    return {
      items: Array.isArray(res?.items) ? res.items : [],
      page: res?.page ?? page,
      perPage: res?.perPage ?? perPage,
      total: res?.total ?? 0,
    }
  } catch (err) {
    throw new Error(getErrorMessage(err) || 'Não foi possível carregar o histórico.')
  }
}

/** Apaga um registro individual do histórico. */
export async function deleteDeletedAccount(id: string): Promise<void> {
  try {
    await pb.send(`/backend/v1/appmeulugar/admin/deleted-accounts/${id}`, {
      method: 'DELETE',
      headers: adminHeaders(),
    })
  } catch (err) {
    throw new Error(getErrorMessage(err) || 'Não foi possível apagar o registro.')
  }
}

/** Limpa TODO o histórico de contas excluídas. */
export async function clearDeletedAccounts(): Promise<{ deleted: number }> {
  try {
    const res = await pb.send<{ deleted: number }>(
      '/backend/v1/appmeulugar/admin/deleted-accounts',
      {
        method: 'DELETE',
        headers: adminHeaders(),
      },
    )
    return { deleted: res?.deleted ?? 0 }
  } catch (err) {
    throw new Error(getErrorMessage(err) || 'Não foi possível limpar o histórico.')
  }
}
