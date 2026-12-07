import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import { resendAllVerificationEmails } from '@/services/admin'
import { Mail } from 'lucide-react'

interface ResendVerificationAllDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  // Quantidade de usuários não verificados (destinatários) mostrada na confirmação.
  count: number
}

// Confirmação do reenvio do e-mail de verificação a todos os não verificados.
export function ResendVerificationAllDialog({
  open,
  onOpenChange,
  count,
}: ResendVerificationAllDialogProps) {
  const { toast } = useToast()
  const [busy, setBusy] = useState(false)

  const handleConfirm = async () => {
    setBusy(true)
    try {
      const result = await resendAllVerificationEmails()
      toast({
        title: `${result.sent} e-mail(s) enviado(s)`,
        description:
          result.failed > 0
            ? `${result.failed} envio(s) falharam. Veja o histórico em Notificações.`
            : `Destinatários processados: ${result.total}.`,
        variant: result.failed > 0 ? 'destructive' : 'default',
      })
      onOpenChange(false)
    } catch (err) {
      toast({
        title: 'Erro ao reenviar verificação',
        description: getErrorMessage(err),
        variant: 'destructive',
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <Mail className="h-4 w-4 text-primary" />
            Reenviar verificação a todos
          </DialogTitle>
          <DialogDescription className="text-xs">
            O e-mail de confirmação de conta será enviado para {count} usuário(s) não verificado(s)
            de uma vez. Contas de demonstração não recebem e-mail.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancelar
          </Button>
          <Button
            size="sm"
            onClick={handleConfirm}
            disabled={busy || count === 0}
            className="font-semibold"
          >
            {busy ? 'Enviando...' : `Enviar para ${count}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
