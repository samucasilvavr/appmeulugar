// Serviço de denúncias de abuso (abuse_reports).
//
// Criação: qualquer usuário autenticado, contra outra pessoa, a partir de uma
// conversa (/conversas) ou de uma apresentação recebida.
// Leitura/moderação: SOMENTE via rotas customizadas do admin
// (pocketbase/hooks/admin_abuse_reports.pb.js) — o app-admin não é superusuário.
import pb from '@/lib/pocketbase/client'
import { getErrorMessage } from '@/lib/pocketbase/errors'

export type AbuseReportReason = 'golpe_fraude' | 'conteudo_ofensivo' | 'assedio' | 'spam' | 'outro'

export const ABUSE_REPORT_REASONS: { value: AbuseReportReason; label: string }[] = [
  { value: 'golpe_fraude', label: 'Golpe ou fraude' },
  { value: 'conteudo_ofensivo', label: 'Conteúdo ofensivo' },
  { value: 'assedio', label: 'Assédio' },
  { value: 'spam', label: 'Spam ou propaganda' },
  { value: 'outro', label: 'Outro motivo' },
]

export const REASON_LABELS: Record<AbuseReportReason, string> = ABUSE_REPORT_REASONS.reduce(
  (acc, r) => ({ ...acc, [r.value]: r.label }),
  {} as Record<AbuseReportReason, string>,
)

export type AbuseReportStatus = 'nova' | 'em_analise' | 'resolvida' | 'descartada'

export const STATUS_LABELS: Record<AbuseReportStatus, string> = {
  nova: 'Nova',
  em_analise: 'Em análise',
  resolvida: 'Resolvida',
  descartada: 'Descartada',
}

export type AbuseReportResolution = 'avisar_usuario' | 'bloquear_usuario' | 'nenhuma_acao'

export interface AbuseReport {
  id: string
  reporter_id: string
  reported_id: string
  chat_id: string
  presentation_id: string
  reason: AbuseReportReason
  description: string
  status: AbuseReportStatus
  resolution: AbuseReportResolution | ''
  admin_notes: string
  handled_by: string
  handled_at: string
  created: string
  reporter_name?: string
  reporter_email?: string
  reported_name?: string
  reported_email?: string
  reported_blocked?: boolean
  chat_last_message?: string
  chat_property_title?: string
}

export interface AdminMessage {
  id: string
  sender_id: string
  sender_name: string
  sender_email: string
  text: string
  created: string
}

export interface AbuseReportCounts {
  nova: number
  em_analise: number
  resolvida: number
  descartada: number
  todas: number
}

export interface CreateAbuseReportInput {
  reportedId: string
  chatId?: string
  presentationId?: string
  reason: AbuseReportReason
  description?: string
}

/** Registra uma denúncia. O backend resolve quem é denunciado no servidor. */
export async function createAbuseReport(input: CreateAbuseReportInput): Promise<AbuseReport> {
  const description = (input.description || '').trim()
  if (description.length > 1000) {
    throw new Error('A descrição deve ter no máximo 1000 caracteres.')
  }
  try {
    const record = await pb.collection('abuse_reports').create({
      reporter_id: pb.authStore.record?.id || '',
      reported_id: input.reportedId,
      chat_id: input.chatId || '',
      presentation_id: input.presentationId || '',
      reason: input.reason,
      description,
      status: 'nova',
    })
    return record as unknown as AbuseReport
  } catch (err) {
    throw new Error(getErrorMessage(err))
  }
}

const BASE = '/backend/v1/appmeulugar/admin/abuse-reports'

/** Lista paginada de denúncias (admin). */
export async function getAbuseReports(
  status: AbuseReportStatus | 'todas' = 'todas',
  page = 1,
): Promise<{ items: AbuseReport[]; counts: AbuseReportCounts }> {
  try {
    const params = new URLSearchParams({ page: String(page) })
    if (status !== 'todas') params.set('status', status)
    const res = await pb.send<{ items: AbuseReport[]; counts: AbuseReportCounts }>(
      `${BASE}?${params.toString()}`,
      { method: 'GET' },
    )
    return { items: res.items || [], counts: res.counts }
  } catch (err) {
    throw new Error(getErrorMessage(err))
  }
}

/** Detalhe de uma denúncia (admin). */
export async function getAbuseReport(id: string): Promise<AbuseReport> {
  try {
    return await pb.send<AbuseReport>(`${BASE}/${id}`, { method: 'GET' })
  } catch (err) {
    throw new Error(getErrorMessage(err))
  }
}

/** Mensagens da conversa denunciada — leitura admin justificada pela denúncia. */
export async function getAbuseReportMessages(id: string): Promise<AdminMessage[]> {
  try {
    const res = await pb.send<{ items: AdminMessage[] }>(`${BASE}/${id}/messages`, {
      method: 'GET',
    })
    return res.items || []
  } catch (err) {
    throw new Error(getErrorMessage(err))
  }
}

export interface ModerateAbuseReportInput {
  status: AbuseReportStatus
  resolution?: AbuseReportResolution | ''
  admin_notes?: string
  block_user?: boolean
}

/** Ação de moderação (admin): status, resolução, notas e bloqueio do denunciado. */
export async function moderateAbuseReport(
  id: string,
  input: ModerateAbuseReportInput,
): Promise<{ blocked_applied: boolean }> {
  try {
    const res = await pb.send<{ blocked_applied: boolean }>(`${BASE}/${id}`, {
      method: 'PATCH',
      body: {
        status: input.status,
        resolution: input.resolution || '',
        admin_notes: input.admin_notes ?? '',
        block_user: input.block_user === true,
      },
    })
    return { blocked_applied: !!res.blocked_applied }
  } catch (err) {
    throw new Error(getErrorMessage(err))
  }
}
