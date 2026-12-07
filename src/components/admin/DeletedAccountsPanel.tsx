// Painel "Contas excluídas" do /admin — histórico LGPD das exclusões
// voluntárias (coleção deleted_accounts_log, gravada por delete_user.pb.js).
//
// Listagem em ordem da exclusão mais recente, com data, perfil, estado/cidade,
// motivo (quando informado) e nome anonimizado. Sem ação sobre o registro:
// apenas limpar o histórico (individual ou tudo), com confirmação.
import { useCallback, useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Trash2, UserX } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import {
  getDeletedAccounts,
  deleteDeletedAccount,
  clearDeletedAccounts,
  DeletedAccountEntry,
} from '@/services/deletedAccounts'

const PER_PAGE = 50

export function DeletedAccountsPanel() {
  const { toast } = useToast()
  const [items, setItems] = useState<DeletedAccountEntry[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [clearOpen, setClearOpen] = useState(false)
  const [clearing, setClearing] = useState(false)
  const [singleTarget, setSingleTarget] = useState<DeletedAccountEntry | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const load = useCallback(
    async (p = page) => {
      setLoading(true)
      try {
        const res = await getDeletedAccounts(p, PER_PAGE)
        setItems(res.items)
        setTotal(res.total)
        setPage(res.page)
      } catch (err) {
        console.error('Erro ao carregar contas excluídas:', err)
        toast({
          title: 'Erro ao carregar o histórico',
          description: getErrorMessage(err),
          variant: 'destructive',
        })
      } finally {
        setLoading(false)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  useEffect(() => {
    load(1)
  }, [load])

  const totalPages = Math.max(Math.ceil(total / PER_PAGE), 1)

  const handleClearAll = async () => {
    setClearing(true)
    try {
      const res = await clearDeletedAccounts()
      toast({
        title: 'Histórico limpo',
        description: `${res.deleted} registro(s) de exclusão apagado(s).`,
      })
      setClearOpen(false)
      await load(1)
    } catch (err) {
      toast({
        title: 'Erro ao limpar o histórico',
        description: getErrorMessage(err),
        variant: 'destructive',
      })
    } finally {
      setClearing(false)
    }
  }

  const handleDeleteOne = async () => {
    if (!singleTarget) return
    setDeletingId(singleTarget.id)
    try {
      await deleteDeletedAccount(singleTarget.id)
      toast({ title: 'Registro apagado' })
      setSingleTarget(null)
      await load(page)
    } catch (err) {
      toast({
        title: 'Erro ao apagar o registro',
        description: getErrorMessage(err),
        variant: 'destructive',
      })
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <Card className="shadow-sm border-border">
      <CardHeader className="p-4 pb-2">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <UserX className="h-4 w-4 text-rose-600" />
              Contas Excluídas ({total})
            </CardTitle>
            <CardDescription className="text-xs">
              Histórico de quem excluiu a própria conta (LGPD). Sem e-mail, telefone ou dados de
              contato — apenas data, perfil, local e motivo, com o nome anonimizado.
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={clearing || total === 0}
            onClick={() => setClearOpen(true)}
            className="h-8 text-[11px] text-destructive border-destructive/30 hover:bg-destructive/10 shrink-0"
          >
            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
            {clearing ? 'Limpando...' : 'Limpar histórico'}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="text-xs">
              <TableHead>Data da exclusão</TableHead>
              <TableHead>Perfil</TableHead>
              <TableHead>Nome (anonimizado)</TableHead>
              <TableHead>Local</TableHead>
              <TableHead>Motivo</TableHead>
              <TableHead className="text-right">Ação</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="text-xs">
            {loading && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-6">
                  Carregando...
                </TableCell>
              </TableRow>
            )}
            {!loading && items.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-6">
                  Nenhuma exclusão registrada até agora.
                </TableCell>
              </TableRow>
            )}
            {!loading &&
              items.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="whitespace-nowrap text-[11px] text-muted-foreground">
                    {entry.excluded_at
                      ? new Date(entry.excluded_at).toLocaleString('pt-BR')
                      : new Date(entry.created).toLocaleString('pt-BR')}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className="text-[10px] uppercase font-semibold border-border"
                    >
                      {entry.profile === 'corretor' ? 'Corretor' : 'Interessado'}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-semibold">{entry.display_name || '—'}</TableCell>
                  <TableCell>
                    {entry.state || entry.city
                      ? `${entry.city || ''}${entry.city && entry.state ? '/' : ''}${entry.state || ''}`
                      : '—'}
                  </TableCell>
                  <TableCell className="max-w-[320px]">
                    {entry.reason ? (
                      <span className="whitespace-pre-wrap break-words">{entry.reason}</span>
                    ) : (
                      <span className="text-muted-foreground">Não informado</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="Apagar este registro do histórico"
                      onClick={() => setSingleTarget(entry)}
                      className="h-7 text-[11px] text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 px-4 pb-4">
          <p className="text-[11px] text-muted-foreground">
            {loading
              ? 'Carregando...'
              : items.length === 0
                ? '—'
                : `Página ${page} de ${totalPages} • ${items.length} registro(s) nesta página`}
          </p>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              disabled={loading || page <= 1}
              onClick={() => load(page - 1)}
              className="h-7 text-[11px]"
            >
              Anterior
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={loading || page >= totalPages}
              onClick={() => load(page + 1)}
              className="h-7 text-[11px]"
            >
              Próxima
            </Button>
          </div>
        </div>
      </CardContent>

      {/* Confirmação de limpeza total */}
      <AlertDialog open={clearOpen} onOpenChange={setClearOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Limpar todo o histórico?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação apaga PERMANENTEMENTE os {total} registro(s) de contas excluídas. A exclusão
              de contas continua funcionando normalmente — apenas o histórico desaparece. Esta ação
              não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={clearing}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={clearing || total === 0}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(ev) => {
                ev.preventDefault()
                handleClearAll()
              }}
            >
              {clearing ? 'Limpando...' : 'Sim, limpar histórico'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirmação de exclusão individual */}
      <AlertDialog
        open={!!singleTarget}
        onOpenChange={(o) => {
          if (!deletingId) setSingleTarget(o ? singleTarget : null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar este registro?</AlertDialogTitle>
            <AlertDialogDescription>
              O registro desta exclusão sai do histórico (a conta, que já foi excluída, não volta).
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!deletingId}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={!!deletingId}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(ev) => {
                ev.preventDefault()
                handleDeleteOne()
              }}
            >
              {deletingId ? 'Apagando...' : 'Sim, apagar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
