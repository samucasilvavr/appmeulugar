import { useEffect, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { useToast } from '@/hooks/use-toast'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import { useAuth } from '@/hooks/use-auth'
import {
  ABUSE_REPORT_REASONS,
  createAbuseReport,
  type AbuseReportReason,
} from '@/services/abuseReports'
import { Flag } from 'lucide-react'

interface ReportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Id do outro participante (usuário denunciado) — opcional: o backend resolve pelo chat. */
  reportedId?: string
  /** Conversa denunciada (quando aplicável). */
  chatId?: string
  /** Apresentação denunciada (quando aplicável). */
  presentationId?: string
  /** Resumo curto exibido no diálogo (ex.: nome da outra pessoa). */
  targetName?: string
  /** Callback após envio bem-sucedido (opcional). */
  onReported?: () => void
}

export function ReportDialog({
  open,
  onOpenChange,
  reportedId,
  chatId,
  presentationId,
  targetName,
  onReported,
}: ReportDialogProps) {
  const { isAuthenticated } = useAuth()
  const { toast } = useToast()
  const [reason, setReason] = useState<AbuseReportReason | ''>('')
  const [description, setDescription] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    if (open) {
      setReason('')
      setDescription('')
    }
  }, [open])

  async function handleSubmit() {
    if (!reason) {
      toast({
        title: 'Escolha um motivo',
        description: 'Selecione o motivo da denúncia antes de enviar.',
        variant: 'destructive',
      })
      return
    }
    if (!isAuthenticated) {
      toast({
        title: 'Faça login',
        description: 'Você precisa estar autenticado para denunciar.',
        variant: 'destructive',
      })
      return
    }
    setSending(true)
    try {
      await createAbuseReport({
        reportedId: reportedId || '',
        chatId: chatId || undefined,
        presentationId: presentationId || undefined,
        reason: reason as AbuseReportReason,
        description,
      })
      toast({
        title: 'Denúncia enviada',
        description: 'Obrigado. Nossa equipe de moderação vai analisar com confidencialidade.',
      })
      onOpenChange(false)
      onReported?.()
    } catch (err) {
      toast({
        title: 'Não foi possível enviar a denúncia',
        description: getErrorMessage(err),
        variant: 'destructive',
      })
    } finally {
      setSending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Flag className="h-5 w-5 text-destructive" aria-hidden />
            Denunciar {targetName ? `"${targetName}"` : 'conteúdo'}
          </DialogTitle>
          <DialogDescription>
            Sua denúncia é confidencial — a outra pessoa não fica sabendo quem denunciou. Descreva o
            que aconteceu para a moderação analisar.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <RadioGroup
            value={reason}
            onValueChange={(v) => setReason(v as AbuseReportReason)}
            className="space-y-2"
            aria-label="Motivo da denúncia"
          >
            {ABUSE_REPORT_REASONS.map((r) => (
              <div key={r.value} className="flex items-center gap-3">
                <RadioGroupItem value={r.value} id={`reason-${r.value}`} />
                <Label htmlFor={`reason-${r.value}`} className="cursor-pointer font-normal">
                  {r.label}
                </Label>
              </div>
            ))}
          </RadioGroup>

          <div className="space-y-2">
            <Label htmlFor="report-description">Descrição (opcional)</Label>
            <Textarea
              id="report-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Conte o que aconteceu (máx. 1000 caracteres)"
              maxLength={1000}
              rows={4}
            />
            <p className="text-xs text-muted-foreground">{description.length}/1000 caracteres</p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={sending}>
            Cancelar
          </Button>
          <Button variant="destructive" onClick={handleSubmit} disabled={sending}>
            {sending ? 'Enviando…' : 'Enviar denúncia'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
