// Zona de perigo do perfil — Excluir conta (LGPD).
//
// Diálogo que exige a senha atual e a palavra EXCLUIR para habilitar a
// confirmação. Ao confirmar chama a rota /backend/v1/appmeulugar/account/delete
// (delete_user.pb.js), faz logout e redireciona para a home.
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import pb from '@/lib/pocketbase/client'
import { deleteOwnAccount } from '@/services/account'
import { useToast } from '@/hooks/use-toast'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { AlertTriangle, Trash2 } from 'lucide-react'

const CONFIRM_WORD = 'EXCLUIR'

export function DeleteAccountZone({ isAdmin }: { isAdmin: boolean }) {
  const navigate = useNavigate()
  const { toast } = useToast()

  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [confirmWord, setConfirmWord] = useState('')
  const [reason, setReason] = useState('')
  const [deleting, setDeleting] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) {
      setPassword('')
      setConfirmWord('')
      setReason('')
    }
  }, [open])

  const canConfirm = password.length > 0 && confirmWord.trim() === CONFIRM_WORD && !deleting

  const handleDelete = async () => {
    if (!canConfirm) return
    setDeleting(true)
    try {
      await deleteOwnAccount(password, reason.trim() || undefined)
      // Conta apagada no servidor — limpa a sessão local e avisa.
      pb.authStore.clear()
      toast({
        title: 'Conta excluída',
        description: 'Sua conta e seus dados foram removidos do AppMeuLugar. Sentiremos sua falta!',
      })
      navigate('/')
    } catch (err) {
      toast({
        title: 'Não foi possível excluir a conta',
        description: getErrorMessage(err),
        variant: 'destructive',
      })
    } finally {
      setDeleting(false)
      setOpen(false)
    }
  }

  return (
    <div className="p-4 rounded-xl border border-destructive/30 bg-destructive/5 space-y-2">
      <div className="flex items-start gap-2">
        <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
        <div className="space-y-1">
          <span className="text-xs font-semibold text-destructive block">Excluir conta</span>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            Exclui definitivamente seu perfil, seus anúncios, demandas, apresentações, conversas e
            favoritos. Denúncias em que você aparece permanecem registradas, sem dados pessoais.
            Esta ação é irreversível.
          </p>
        </div>
      </div>
      <Button
        variant="outline"
        size="sm"
        disabled={isAdmin}
        onClick={() => setOpen(true)}
        className="text-xs text-destructive border-destructive/40 hover:bg-destructive/10"
      >
        <Trash2 className="h-3.5 w-3.5 mr-1.5" />
        Excluir minha conta
      </Button>
      {isAdmin && (
        <p className="text-[11px] text-muted-foreground">
          Contas administradoras não podem ser excluídas por aqui.
        </p>
      )}

      <Dialog
        open={open}
        onOpenChange={(o) => {
          if (!deleting) setOpen(o)
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-destructive flex items-center gap-2">
              <Trash2 className="h-4 w-4" />
              Excluir minha conta
            </DialogTitle>
            <DialogDescription className="text-xs">
              Esta ação é <strong>irreversível</strong>. Todos os seus dados (anúncios, demandas,
              apresentações, conversas, favoritos) serão apagados. Para confirmar, informe sua senha
              e digite <strong>{CONFIRM_WORD}</strong>.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-1">
            <div className="space-y-1.5">
              <label
                htmlFor="delete-account-password"
                className="text-xs font-medium text-foreground"
              >
                Senha atual
              </label>
              <Input
                id="delete-account-password"
                ref={inputRef}
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Sua senha"
                className="text-xs h-9"
              />
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="delete-account-confirm"
                className="text-xs font-medium text-foreground"
              >
                Para confirmar, digite "{CONFIRM_WORD}"
              </label>
              <Input
                id="delete-account-confirm"
                type="text"
                value={confirmWord}
                onChange={(e) => setConfirmWord(e.target.value)}
                placeholder={CONFIRM_WORD}
                className="text-xs h-9"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="delete-account-reason" className="text-xs font-medium text-foreground">
              Motivo (opcional)
            </label>
            <Textarea
              id="delete-account-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={1000}
              rows={3}
              placeholder="Se quiser, conte por que está saindo — nos ajuda a melhorar."
              className="text-xs min-h-[70px]"
            />
            <p className="text-[10px] text-muted-foreground">
              O motivo é visível apenas à administração, junto do registro da exclusão.
            </p>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={deleting}
              onClick={() => setOpen(false)}
              className="text-xs"
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleDelete}
              disabled={!canConfirm}
              className="text-xs font-semibold"
            >
              {deleting ? 'Excluindo...' : 'Excluir definitivamente'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
