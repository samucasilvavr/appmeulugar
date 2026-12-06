// Aba "Denúncias" do painel admin — moderação de abuse_reports.
//
// Lista paginada + contagens por status + filtro, detalhe com as mensagens da
// conversa denunciada (rota custom do hook admin_abuse_reports.pb.js) e ações:
// mudar status/resolução com notas e bloquear o denunciado.
import React, { useCallback, useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  getAbuseReports,
  getAbuseReportMessages,
  moderateAbuseReport,
  REASON_LABELS,
  STATUS_LABELS,
  type AbuseReport,
  type AbuseReportStatus,
  type AbuseReportCounts,
  type AdminMessage,
  type AbuseReportResolution,
} from '@/services/abuseReports'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/hooks/use-auth'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import {
  Eye,
  Ban,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
  Flag,
  MessageSquare,
  ShieldAlert,
} from 'lucide-react'

const STATUS_BADGE_CLASS: Record<AbuseReportStatus, string> = {
  nova: 'bg-red-100 text-red-800',
  em_analise: 'bg-amber-100 text-amber-800',
  resolvida: 'bg-emerald-100 text-emerald-800',
  descartada: 'bg-muted text-muted-foreground',
}

const RESOLUTION_LABELS: Record<AbuseReportResolution, string> = {
  avisar_usuario: 'Usuário notificado',
  bloquear_usuario: 'Usuário bloqueado',
  nenhuma_acao: 'Nenhuma ação',
}

type StatusFilter = AbuseReportStatus | 'todas'

interface AbuseReportsPanelProps {
  onCountsChange?: (counts: AbuseReportCounts | null) => void
}

export function AbuseReportsPanel({ onCountsChange }: AbuseReportsPanelProps) {
  const { user } = useAuth()
  const { toast } = useToast()

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todas')
  const [page, setPage] = useState(1)
  const [items, setItems] = useState<AbuseReport[]>([])
  const [counts, setCounts] = useState<AbuseReportCounts | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)

  // Detalhe da denúncia selecionada + mensagens da conversa
  const [selected, setSelected] = useState<AbuseReport | null>(null)
  const [messages, setMessages] = useState<AdminMessage[] | null>(null)
  const [messagesError, setMessagesError] = useState('')
  const [detailLoading, setDetailLoading] = useState(false)

  // Formulário de moderação
  const [notes, setNotes] = useState('')
  const [resolution, setResolution] = useState<AbuseReportResolution | ''>('')
  const [moderating, setModerating] = useState(false)
  const [blocking, setBlocking] = useState(false)

  const loadList = useCallback(
    async (filter: StatusFilter, targetPage: number) => {
      setLoading(true)
      try {
        const res = await getAbuseReports(filter, targetPage)
        setItems(res.items)
        setCounts(res.counts)
        setHasMore(res.items.length >= 20)
        if (onCountsChange) onCountsChange(res.counts)
      } catch (err) {
        toast({
          title: 'Erro ao carregar denúncias',
          description: getErrorMessage(err),
          variant: 'destructive',
        })
      } finally {
        setLoading(false)
      }
    },
    [toast, onCountsChange],
  )

  useEffect(() => {
    loadList(statusFilter, page)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, page])

  async function openDetail(report: AbuseReport) {
    setSelected(report)
    setMessages(null)
    setMessagesError('')
    setNotes(report.admin_notes || '')
    setResolution(report.resolution || '')
    setDetailLoading(true)
    try {
      if (report.chat_id) {
        const msgs = await getAbuseReportMessages(report.id)
        setMessages(msgs)
      } else {
        setMessages([])
      }
    } catch (err) {
      // Denúncia sem conversa vinculada (ex.: por apresentação) — não é erro fatal.
      setMessages([])
      setMessagesError(getErrorMessage(err))
    } finally {
      setDetailLoading(false)
      // A primeira leitura muda o status para "em análise" no servidor.
      if (report.status === 'nova') {
        setSelected((prev) =>
          prev && prev.id === report.id ? { ...prev, status: 'em_analise' } : prev,
        )
        loadList(statusFilter, page)
      }
    }
  }

  async function handleModerate(status: AbuseReportStatus) {
    if (!selected) return
    setModerating(true)
    try {
      await moderateAbuseReport(selected.id, {
        status,
        resolution: resolution as AbuseReportResolution | '',
        admin_notes: notes,
      })
      toast({
        title: 'Denúncia atualizada',
        description: `Status alterado para "${STATUS_LABELS[status]}" com registro de auditoria (quem e quando).`,
      })
      setSelected(null)
      await loadList(statusFilter, page)
    } catch (err) {
      toast({
        title: 'Erro ao atualizar denúncia',
        description: getErrorMessage(err),
        variant: 'destructive',
      })
    } finally {
      setModerating(false)
    }
  }

  async function handleBlock() {
    if (!selected || blocking) return
    setBlocking(true)
    try {
      const res = await moderateAbuseReport(selected.id, {
        status: 'resolvida',
        resolution: 'bloquear_usuario',
        admin_notes: notes,
        block_user: true,
      })
      toast({
        title: res.blocked_applied ? 'Usuário bloqueado' : 'Usuário já estava bloqueado',
        description: res.blocked_applied
          ? 'O denunciado não consegue mais logar nem enviar mensagens/publicações. Denúncia marcada como resolvida.'
          : 'Nada foi alterado.',
      })
      setSelected(null)
      await loadList(statusFilter, page)
    } catch (err) {
      toast({
        title: 'Erro ao bloquear usuário',
        description: getErrorMessage(err),
        variant: 'destructive',
      })
    } finally {
      setBlocking(false)
    }
  }

  const countsList: { key: StatusFilter; label: string; value: number }[] = [
    { key: 'todas', label: 'Todas', value: counts?.todas ?? 0 },
    { key: 'nova', label: 'Novas', value: counts?.nova ?? 0 },
    { key: 'em_analise', label: 'Em análise', value: counts?.em_analise ?? 0 },
    { key: 'resolvida', label: 'Resolvidas', value: counts?.resolvida ?? 0 },
    { key: 'descartada', label: 'Descartadas', value: counts?.descartada ?? 0 },
  ]

  return (
    <div className="space-y-4">
      {/* Contagens + filtro por status */}
      <div className="flex flex-wrap gap-2">
        {countsList.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => {
              setStatusFilter(c.key)
              setPage(1)
            }}
            aria-pressed={statusFilter === c.key}
            className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
              statusFilter === c.key
                ? 'border-primary bg-primary/10 font-semibold'
                : 'border-border bg-card hover:bg-muted/50'
            }`}
          >
            <span className="block font-semibold text-foreground">{c.value}</span>
            <span className="text-muted-foreground">{c.label}</span>
          </button>
        ))}
      </div>

      {/* Lista paginada */}
      <Card className="shadow-sm border-border">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Flag className="h-4 w-4 text-destructive" />
            Denúncias de usuários e conteúdos
          </CardTitle>
          <CardDescription className="text-xs">
            Abrir uma denúncia "Nova" a coloca automaticamente em análise e registra quem abriu e
            quando. A leitura das mensagens da conversa denunciada é registrada para auditoria.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 text-center text-xs text-muted-foreground">
              Carregando denúncias...
            </div>
          ) : items.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground">
              Nenhuma denúncia {statusFilter === 'todas' ? 'registrada' : 'com este status'} até o
              momento.
            </div>
          ) : (
            <div className="divide-y">
              {items.map((r) => (
                <div
                  key={r.id}
                  className="p-3.5 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 justify-between"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge
                        variant="secondary"
                        className={`text-[10px] uppercase font-bold ${STATUS_BADGE_CLASS[r.status]}`}
                      >
                        {STATUS_LABELS[r.status]}
                      </Badge>
                      <span className="text-xs font-semibold text-foreground">
                        {REASON_LABELS[r.reason] || r.reason}
                      </span>
                      {r.reported_blocked && (
                        <Badge
                          variant="outline"
                          className="text-[10px] text-destructive border-destructive/40"
                        >
                          <Ban className="h-2.5 w-2.5 mr-1" />
                          bloqueado
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate">
                      Denunciante: {r.reporter_name || r.reporter_id} → Denunciado:{' '}
                      {r.reported_name || r.reported_id}
                      {r.chat_property_title ? ` · conversa: ${r.chat_property_title}` : ''}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {new Date(r.created).toLocaleString('pt-BR')}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openDetail(r)}
                    className="text-[11px] h-7 shrink-0"
                  >
                    <Eye className="h-3 w-3 mr-1" />
                    Analisar
                  </Button>
                </div>
              ))}
            </div>
          )}

          {/* Paginação */}
          {(page > 1 || hasMore) && (
            <div className="p-3 border-t flex items-center justify-between text-xs">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-7 text-[11px]"
              >
                <ChevronLeft className="h-3 w-3 mr-1" />
                Anterior
              </Button>
              <span className="text-muted-foreground">Página {page}</span>
              <Button
                variant="outline"
                size="sm"
                disabled={!hasMore}
                onClick={() => setPage((p) => p + 1)}
                className="h-7 text-[11px]"
              >
                Próxima
                <ChevronRight className="h-3 w-3 ml-1" />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detalhe + moderação */}
      <Dialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null)
        }}
      >
        <DialogContent className="sm:max-w-2xl max-h-[85dvh] overflow-y-auto">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-base">
                  <ShieldAlert className="h-5 w-5 text-destructive" />
                  Denúncia — {REASON_LABELS[selected.reason] || selected.reason}
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Enviada em {new Date(selected.created).toLocaleString('pt-BR')}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                {/* Envolvidos */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 bg-muted/40 rounded-lg border space-y-0.5">
                    <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                      Denunciante
                    </span>
                    <p className="font-semibold">
                      {selected.reporter_name || selected.reporter_id}
                    </p>
                  </div>
                  <div className="p-2.5 bg-muted/40 rounded-lg border space-y-0.5">
                    <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                      Denunciado
                    </span>
                    <p className="font-semibold">
                      {selected.reported_name || selected.reported_id}
                    </p>
                    <p className="text-muted-foreground">{selected.reported_email || '—'}</p>
                    {selected.reported_blocked && (
                      <Badge
                        variant="outline"
                        className="text-[10px] text-destructive border-destructive/40 w-fit"
                      >
                        <Ban className="h-2.5 w-2.5 mr-1" />
                        bloqueado
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Descrição do denunciante */}
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 space-y-1">
                  <span className="font-semibold block">Descrição de quem denunciou</span>
                  <p className="whitespace-pre-wrap break-words">
                    {selected.description || '— (sem descrição adicional)'}
                  </p>
                </div>

                {/* Mensagens da conversa */}
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <MessageSquare className="h-3.5 w-3.5 text-primary" />
                    Mensagens da conversa denunciada
                  </span>
                  {detailLoading ? (
                    <p className="text-xs text-muted-foreground">Carregando mensagens...</p>
                  ) : messages && messages.length > 0 ? (
                    <div className="max-h-64 overflow-y-auto space-y-2 rounded-lg border p-3 bg-muted/20">
                      {messages.map((m) => {
                        const fromReported = m.sender_id === selected.reported_id
                        return (
                          <div key={m.id} className="space-y-0.5">
                            <p className="text-[10px] font-semibold text-muted-foreground">
                              {m.sender_name || 'Usuário'}{' '}
                              {fromReported && (
                                <span className="text-destructive">(denunciado)</span>
                              )}{' '}
                              · {new Date(m.created).toLocaleString('pt-BR')}
                            </p>
                            <p
                              className={`text-xs whitespace-pre-wrap break-words rounded-lg px-2.5 py-1.5 ${
                                fromReported
                                  ? 'bg-destructive/10 border border-destructive/20'
                                  : 'bg-background border'
                              }`}
                            >
                              {m.text}
                            </p>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      {messagesError
                        ? `Não foi possível carregar a conversa: ${messagesError}`
                        : 'Esta denúncia não está vinculada a uma conversa (ex.: denúncia direta de apresentação) ou não há mensagens.'}
                    </p>
                  )}
                </div>

                {/* Auditoria existente */}
                {selected.handled_by && (
                  <p className="text-[11px] text-muted-foreground">
                    Última ação: {new Date(selected.handled_at).toLocaleString('pt-BR')} ·{' '}
                    {selected.handled_by === user?.id ? 'por você' : `admin ${selected.handled_by}`}
                    {selected.resolution
                      ? ` · resolução: ${RESOLUTION_LABELS[selected.resolution] || selected.resolution}`
                      : ''}
                  </p>
                )}

                {/* Moderação — só para denúncias ainda abertas */}
                {selected.status !== 'resolvida' && selected.status !== 'descartada' && (
                  <div className="space-y-3 pt-2 border-t">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="abuse-resolution"
                        className="text-xs font-medium text-foreground"
                      >
                        Resolução
                      </label>
                      <select
                        id="abuse-resolution"
                        value={resolution}
                        onChange={(e) =>
                          setResolution(e.target.value as AbuseReportResolution | '')
                        }
                        className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
                      >
                        <option value="">— Sem resolução —</option>
                        <option value="nenhuma_acao">Nenhuma ação</option>
                        <option value="avisar_usuario">Avisar usuário</option>
                        <option value="bloquear_usuario">Bloquear usuário</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="abuse-notes" className="text-xs font-medium text-foreground">
                        Notas internas (opcional)
                      </label>
                      <Textarea
                        id="abuse-notes"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        rows={2}
                        maxLength={2000}
                        placeholder="Registro interno da moderação"
                        className="text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>

              <DialogFooter className="gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelected(null)}
                  className="text-xs"
                >
                  Fechar
                </Button>
                {selected.status !== 'resolvida' && selected.status !== 'descartada' && (
                  <>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={handleBlock}
                      disabled={blocking || moderating}
                      className="text-xs font-semibold"
                    >
                      <Ban className="h-3.5 w-3.5 mr-1" />
                      {blocking ? 'Bloqueando...' : 'Bloquear denunciado'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleModerate('descartada')}
                      disabled={moderating || blocking}
                      className="text-xs h-9"
                    >
                      <XCircle className="h-3.5 w-3.5 mr-1" />
                      {moderating ? 'Salvando...' : 'Descartar'}
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleModerate('resolvida')}
                      disabled={moderating || blocking}
                      className="text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                      {moderating ? 'Salvando...' : 'Marcar resolvida'}
                    </Button>
                  </>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
