import pb from '@/lib/pocketbase/client'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import type {
  EmailTemplateRecord,
  ImportedContactRecord,
  NotificationLogRecord,
} from '@/types/database'

// ---------- Gestão de usuários (somente admin) ----------
// Passa pelas rotas /backend/v1/appmeulugar/admin/users (pb_hooks/admin_users.pb.js),
// pois o admin do app NÃO é superusuário do PocketBase: só essas rotas conseguem
// ler/alterar o e-mail de outros usuários e criar novas contas (inclusive admin).

export type AdminManagedProfile = 'interessado' | 'corretor' | 'admin'

export interface AdminUserRecord {
  id: string
  email: string
  name: string
  profile: AdminManagedProfile
  phone: string
  state: string
  city: string
  creci: string
  creci_uf: string
  real_estate: string
  regions: string
  creci_status: '' | 'pendente' | 'aprovado' | 'rejeitado'
  creci_review: boolean
  creci_photo: string
  blocked: boolean
  verified: boolean
  created: string
  updated: string
}

export interface AdminUserUpdatePayload {
  name?: string
  email?: string
  phone?: string
  state?: string
  city?: string
  creci?: string
  creci_uf?: string
  real_estate?: string
  regions?: string
  profile?: AdminManagedProfile
  creci_status?: '' | 'pendente' | 'aprovado' | 'rejeitado'
  creci_review?: boolean
  verified?: boolean
  password?: string
}

export async function getAllUsers(): Promise<AdminUserRecord[]> {
  try {
    const res = await pb.send<{ items: AdminUserRecord[] }>('/backend/v1/appmeulugar/admin/users', {
      method: 'GET',
    })
    return res.items || []
  } catch (err) {
    console.error('getAllUsers error:', err)
    throw new Error(getErrorMessage(err))
  }
}

export async function adminUpdateUser(
  id: string,
  payload: AdminUserUpdatePayload,
): Promise<AdminUserRecord> {
  try {
    const res = await pb.send<{ item: AdminUserRecord }>(
      `/backend/v1/appmeulugar/admin/users/${id}`,
      { method: 'PATCH', body: payload },
    )
    return res.item
  } catch (err) {
    console.error('adminUpdateUser error:', err)
    throw new Error(getErrorMessage(err))
  }
}

export interface AdminCreateUserPayload {
  name: string
  email: string
  password: string
  profile: AdminManagedProfile
  phone?: string
  state?: string
  city?: string
  creci?: string
  creci_uf?: string
  real_estate?: string
  regions?: string
}

export async function adminCreateUser(payload: AdminCreateUserPayload): Promise<AdminUserRecord> {
  try {
    const res = await pb.send<{ item: AdminUserRecord }>('/backend/v1/appmeulugar/admin/users', {
      method: 'POST',
      body: payload,
    })
    return res.item
  } catch (err) {
    console.error('adminCreateUser error:', err)
    throw new Error(getErrorMessage(err))
  }
}

export async function adminSetUserBlocked(id: string, blocked: boolean): Promise<AdminUserRecord> {
  try {
    const res = await pb.send<{ item: AdminUserRecord }>(
      `/backend/v1/appmeulugar/admin/users/${id}/block`,
      { method: 'PATCH', body: { blocked } },
    )
    return res.item
  } catch (err) {
    console.error('adminSetUserBlocked error:', err)
    throw new Error(getErrorMessage(err))
  }
}

export interface AdminDeleteResult {
  deleted: boolean
  removed: {
    interests: number
    properties: number
    presentations: number
    chats: number
    favorites: number
    messages: number
  }
}

export async function adminDeleteUser(id: string): Promise<AdminDeleteResult> {
  try {
    const res = await pb.send<{
      deleted: boolean
      removed?: Partial<AdminDeleteResult['removed']>
    }>(`/backend/v1/appmeulugar/admin/users/${id}`, { method: 'DELETE' })
    return {
      deleted: !!res.deleted,
      removed: {
        interests: 0,
        properties: 0,
        presentations: 0,
        chats: 0,
        favorites: 0,
        messages: 0,
        ...(res.removed || {}),
      },
    }
  } catch (err) {
    console.error('adminDeleteUser error:', err)
    throw new Error(getErrorMessage(err))
  }
}

// ---------- Reenvio do e-mail de confirmação (verificação de conta) ----------
// Rotas em pocketbase/hooks/resend_verification.pb.js (somente admin).

export interface ResendVerificationResult {
  total: number
  sent: number
  failed: number
}

export async function resendVerificationEmail(id: string): Promise<void> {
  try {
    await pb.send(`/backend/v1/appmeulugar/admin/users/${id}/resend-verification`, {
      method: 'POST',
    })
  } catch (err) {
    console.error('resendVerificationEmail error:', err)
    throw new Error(getErrorMessage(err))
  }
}

export async function resendAllVerificationEmails(): Promise<ResendVerificationResult> {
  try {
    return await pb.send<ResendVerificationResult>(
      '/backend/v1/appmeulugar/admin/verification/resend-all',
      { method: 'POST' },
    )
  } catch (err) {
    console.error('resendAllVerificationEmails error:', err)
    throw new Error(getErrorMessage(err))
  }
}

// ---------- Templates de e-mail editáveis (coleção email_templates) ----------

export async function getEmailTemplates(): Promise<EmailTemplateRecord[]> {
  try {
    const records = await pb.collection('email_templates').getList<EmailTemplateRecord>(1, 50, {
      sort: 'slug',
    })
    return records.items
  } catch (err) {
    console.error('getEmailTemplates error:', err)
    throw new Error(getErrorMessage(err))
  }
}

export async function updateEmailTemplate(
  id: string,
  payload: { subject?: string; body_html?: string },
): Promise<EmailTemplateRecord> {
  try {
    return await pb.collection('email_templates').update<EmailTemplateRecord>(id, payload)
  } catch (err) {
    console.error('updateEmailTemplate error:', err)
    throw new Error(getErrorMessage(err))
  }
}

// ---------- Importação de contatos por ARQUIVO (CSV / HTML / XLSX) ----------
// Usa a rota customizada /backend/v1/appmeulugar/admin/import-contacts
// (pb_hooks/import_contacts.pb.js): dedupe por e-mail, origem visível
// "Lista pública de corretores". Retorna quantos entraram e quantos duplicados.

export interface ImportContactsResult {
  imported: number
  duplicates: number
  invalid: number
  total: number
}

export async function importContactsFile(file: File): Promise<ImportContactsResult> {
  const formData = new FormData()
  formData.append('file', file)
  try {
    return await pb.send<ImportContactsResult>('/backend/v1/appmeulugar/admin/import-contacts', {
      method: 'POST',
      body: formData,
    })
  } catch (err) {
    console.error('importContactsFile error:', err)
    throw new Error(getErrorMessage(err))
  }
}

export interface ImportedContactsPage {
  items: ImportedContactRecord[]
  page: number
  perPage: number
  totalItems: number
  totalPages: number
}

// Listagem paginada dos contatos importados (a coleção pode passar de 1.000
// registros; o PocketBase limita cada página via getList). Busca opcional por
// e-mail ou nome.
export async function getImportedContactsPage(
  page = 1,
  perPage = 200,
  search = '',
): Promise<ImportedContactsPage> {
  try {
    const term = search.trim()
    const filter = term
      ? `(email ~ "${term.replace(/"/g, '\\"')}" || name ~ "${term.replace(/"/g, '\\"')}")`
      : undefined
    const res = await pb
      .collection('imported_contacts')
      .getList<ImportedContactRecord>(page, perPage, {
        sort: '-created',
        ...(filter ? { filter } : {}),
      })
    return {
      items: res.items,
      page: res.page,
      perPage: res.perPage,
      totalItems: res.totalItems,
      totalPages: res.totalPages,
    }
  } catch (err) {
    console.error('getImportedContactsPage error:', err)
    throw new Error(getErrorMessage(err))
  }
}

export async function createImportedContact(
  data: Partial<ImportedContactRecord>,
): Promise<ImportedContactRecord> {
  return await pb.collection('imported_contacts').create<ImportedContactRecord>(data)
}

export async function updateContactStatus(
  id: string,
  status: 'autorizado' | 'pendente' | 'descadastrado',
): Promise<ImportedContactRecord> {
  return await pb.collection('imported_contacts').update<ImportedContactRecord>(id, {
    authorization_status: status,
  })
}

// Edição total de um contato importado (nome, e-mail, telefone, estado, cidade, CRECI, origem).
export async function updateImportedContact(
  id: string,
  data: Partial<ImportedContactRecord>,
): Promise<ImportedContactRecord> {
  try {
    return await pb.collection('imported_contacts').update<ImportedContactRecord>(id, data)
  } catch (err) {
    console.error('updateImportedContact error:', err)
    throw new Error(getErrorMessage(err))
  }
}

// Envia um e-mail de TESTE do template (somente leitura no backend; nada é salvo).
export async function sendEmailTest(slug: string, to: string): Promise<void> {
  try {
    await pb.send('/backend/v1/appmeulugar/admin/email-test', {
      method: 'POST',
      body: { slug, to },
    })
  } catch (err) {
    console.error('sendEmailTest error:', err)
    throw new Error(getErrorMessage(err))
  }
}

export async function deleteImportedContact(id: string): Promise<boolean> {
  return await pb.collection('imported_contacts').delete(id)
}

// "Desativar todos": muda TODOS os contatos importados para 'pendente' de uma
// vez, em uma única chamada (rota customizada no backend — update SQL direto,
// sem N requests do navegador). Contatos 'descadastrado' (opt-out LGPD) são
// preservados. O resultado é conferido pelo admin na contagem por status.
export interface DeactivateAllResult {
  total: number
  deactivated: number
  already_pending: number
  descadastrado: number
}

export async function deactivateAllImportedContacts(): Promise<DeactivateAllResult> {
  try {
    return await pb.send<DeactivateAllResult>(
      '/backend/v1/appmeulugar/admin/contacts/deactivate-all',
      { method: 'POST' },
    )
  } catch (err) {
    console.error('deactivateAllImportedContacts error:', err)
    throw new Error(getErrorMessage(err))
  }
}

// "Ativar todos": o inverso — muda TODOS os contatos importados 'pendente' para
// 'autorizado' de uma vez, em uma única chamada (rota customizada no backend —
// update SQL direto). Quem já está 'autorizado' fica como está; contatos
// 'descadastrado' (opt-out LGPD) são preservados.
export interface ActivateAllResult {
  total: number
  activated: number
  already_authorized: number
  descadastrado: number
}

export async function activateAllImportedContacts(): Promise<ActivateAllResult> {
  try {
    return await pb.send<ActivateAllResult>('/backend/v1/appmeulugar/admin/contacts/activate-all', {
      method: 'POST',
    })
  } catch (err) {
    console.error('activateAllImportedContacts error:', err)
    throw new Error(getErrorMessage(err))
  }
}

// "Remover dados de demonstração": apaga em massa (rota no backend, hook
// seed_cleanup.pb.js) tudo que a seed de lançamento criou, na ordem de
// dependência — favoritos → apresentações → mensagens → conversas → imóveis →
// demandas → usuários. Só toca em registros com is_seed = true.
export interface SeedCleanupResult {
  favorites: number
  presentations: number
  messages: number
  chats: number
  properties: number
  interests: number
  users: number
  total: number
}

export async function cleanupSeedData(): Promise<SeedCleanupResult> {
  try {
    return await pb.send<SeedCleanupResult>('/backend/v1/appmeulugar/admin/seed/cleanup', {
      method: 'POST',
    })
  } catch (err) {
    console.error('cleanupSeedData error:', err)
    throw new Error(getErrorMessage(err))
  }
}

// Contagem por status de autorização (para conferir o efeito de "Desativar todos").
export async function countImportedContactsByStatus(): Promise<Record<string, number>> {
  try {
    const counts: Record<string, number> = {}
    for (const status of ['autorizado', 'pendente', 'descadastrado']) {
      const res = await pb.collection('imported_contacts').getList(1, 1, {
        filter: `authorization_status = "${status}"`,
      })
      counts[status] = res.totalItems
    }
    return counts
  } catch (err) {
    console.error('countImportedContactsByStatus error:', err)
    throw new Error(getErrorMessage(err))
  }
}

export async function getNotificationLogs(): Promise<NotificationLogRecord[]> {
  try {
    const records = await pb
      .collection('notification_logs')
      .getList<NotificationLogRecord>(1, 100, {
        sort: '-created',
      })
    return records.items
  } catch (err) {
    console.error('getNotificationLogs error:', err)
    return []
  }
}

export async function createNotificationLog(
  data: Partial<NotificationLogRecord>,
): Promise<NotificationLogRecord> {
  return await pb.collection('notification_logs').create<NotificationLogRecord>(data)
}
