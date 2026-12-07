import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/use-auth'
import pb from '@/lib/pocketbase/client'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  createImportedContact,
  updateContactStatus,
  getNotificationLogs,
  getEmailTemplates,
  updateEmailTemplate,
  importContactsFile,
  getImportedContactsPage,
  deactivateAllImportedContacts,
  activateAllImportedContacts,
  countImportedContactsByStatus,
  cleanupSeedData,
} from '@/services/admin'
import type { EmailTemplateRecord } from '@/types/database'
import { Mail, DatabaseBackup } from 'lucide-react'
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
import UsersAdminPanel from '@/components/admin/UsersAdminPanel'
import BackupPanel from '@/components/admin/BackupPanel'
import { AbuseReportsPanel } from '@/components/admin/AbuseReportsPanel'
import { DeletedAccountsPanel } from '@/components/admin/DeletedAccountsPanel'
import type { AbuseReportCounts } from '@/services/abuseReports'
import { ContactEditDialog } from '@/components/admin/ContactEditDialog'
import { EmailTestDialog } from '@/components/admin/EmailTestDialog'
import { getProperties, updateProperty } from '@/services/properties'
import { getInterests, updateInterest } from '@/services/interests'
import type {
  UserRecord,
  PropertyRecord,
  InterestRecord,
  ImportedContactRecord,
  NotificationLogRecord,
} from '@/types/database'
import { useToast } from '@/hooks/use-toast'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  FileSpreadsheet,
  Bell,
  Building2,
  HeartHandshake,
  Users,
  Search,
  Upload,
  AlertTriangle,
  RotateCcw,
  Flag,
  UserX,
} from 'lucide-react'

export default function AdminDashboard() {
  const { user, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const { toast } = useToast()

  const [brokers, setBrokers] = useState<UserRecord[]>([])
  const [properties, setProperties] = useState<PropertyRecord[]>([])
  const [interests, setInterests] = useState<InterestRecord[]>([])
  const [contacts, setContacts] = useState<ImportedContactRecord[]>([])
  const [notificationLogs, setNotificationLogs] = useState<NotificationLogRecord[]>([])
  const [loading, setLoading] = useState(true)

  // CSV Import state
  const [csvText, setCsvText] = useState('')
  const [csvSource, setCsvSource] = useState('Importação Feirão 2025')
  const [importing, setImporting] = useState(false)

  // File import (CSV / HTML da Caixa) via rota backend
  const [importFile, setImportFile] = useState<File | null>(null)
  const [fileImporting, setFileImporting] = useState(false)
  const [fileImportResult, setFileImportResult] = useState<{
    imported: number
    duplicates: number
    invalid: number
    total: number
  } | null>(null)

  // E-mail templates state
  const [templates, setTemplates] = useState<EmailTemplateRecord[]>([])
  const [templatesLoading, setTemplatesLoading] = useState(false)
  const [savingTemplateId, setSavingTemplateId] = useState<string | null>(null)

  // Contatos importados: edição total e alternância de autorização
  const [editingContact, setEditingContact] = useState<ImportedContactRecord | null>(null)
  const [togglingContactId, setTogglingContactId] = useState<string | null>(null)
  // "Desativar todos" / "Ativar todos": confirmação e execução em massa (rota no backend)
  const [deactivateAllOpen, setDeactivateAllOpen] = useState(false)
  const [deactivatingAll, setDeactivatingAll] = useState(false)
  const [activateAllOpen, setActivateAllOpen] = useState(false)
  const [activatingAll, setActivatingAll] = useState(false)

  // "Remover dados de demonstração": apaga em massa os registros seed de
  // lançamento (imóveis, demandas e usuários com is_seed = true).
  const [seedCleanupOpen, setSeedCleanupOpen] = useState(false)
  const [seedCleaning, setSeedCleaning] = useState(false)

  // Paginação/busca dos contatos importados (coleção pode passar de 1.000 registros)
  const [contactsTotal, setContactsTotal] = useState(0)
  // Contagem de denúncias por status (badge da aba, preenchida pelo painel)
  const [abuseCounts, setAbuseCounts] = useState<AbuseReportCounts | null>(null)
  const [contactsPage, setContactsPage] = useState(1)
  const [contactsTotalPages, setContactsTotalPages] = useState(1)
  const [contactsLoading, setContactsLoading] = useState(false)
  const [contactSearch, setContactSearch] = useState('')
  const [contactSearchInput, setContactSearchInput] = useState('')

  const loadContacts = React.useCallback(
    async (page = 1, search = contactSearch) => {
      setContactsLoading(true)
      try {
        const res = await getImportedContactsPage(page, 200, search)
        setContacts(res.items)
        setContactsPage(res.page)
        setContactsTotal(res.totalItems)
        setContactsTotalPages(Math.max(res.totalPages, 1))
      } catch (err) {
        console.error('Erro ao carregar contatos importados:', err)
        toast({
          title: 'Erro ao carregar contatos',
          description: getErrorMessage(err),
          variant: 'destructive',
        })
      } finally {
        setContactsLoading(false)
      }
    },
    [contactSearch, toast],
  )

  const handleToggleContact = async (contact: ImportedContactRecord) => {
    const next = contact.authorization_status === 'autorizado' ? 'pendente' : 'autorizado'
    setTogglingContactId(contact.id)
    try {
      const updated = await updateContactStatus(contact.id, next)
      setContacts((prev) => prev.map((x) => (x.id === updated.id ? updated : x)))
      toast({
        title: next === 'autorizado' ? 'Contato reativado' : 'Contato desativado',
        description:
          next === 'autorizado'
            ? 'O contato volta a receber e-mails gerais.'
            : 'O contato deixou de receber e-mails gerais.',
      })
    } catch (err) {
      toast({
        title: 'Erro ao alterar autorização',
        description: getErrorMessage(err),
        variant: 'destructive',
      })
    } finally {
      setTogglingContactId(null)
    }
  }

  // "Desativar todos": muda TODOS os contatos importados para 'pendente' de uma
  // vez (rota no backend, atualização SQL em massa — não um request por contato).
  // Contatos 'descadastrado' (opt-out LGPD) são preservados pelo backend.
  const handleDeactivateAll = async () => {
    setDeactivatingAll(true)
    try {
      const result = await deactivateAllImportedContacts()
      const counts = await countImportedContactsByStatus()
      toast({
        title: `${result.deactivated} contato(s) desativado(s)`,
        description: `Agora: ${counts.autorizado || 0} autorizado(s), ${
          counts.pendente || 0
        } pendente(s), ${counts.descadastrado || 0} descadastrado(s). Contatos pendentes não recebem mais os e-mails do aviso geral.`,
      })
      setDeactivateAllOpen(false)
      await loadContacts(1)
    } catch (err) {
      toast({
        title: 'Erro ao desativar todos',
        description: getErrorMessage(err),
        variant: 'destructive',
      })
    } finally {
      setDeactivatingAll(false)
    }
  }

  // "Ativar todos": o inverso — muda TODOS os contatos 'pendente' para
  // 'autorizado' de uma vez (rota no backend, update SQL em massa). Quem já
  // está 'autorizado' fica como está; 'descadastrado' (opt-out LGPD) é
  // preservado pelo backend.
  const handleActivateAll = async () => {
    setActivatingAll(true)
    try {
      const result = await activateAllImportedContacts()
      const counts = await countImportedContactsByStatus()
      toast({
        title: `${result.activated} contato(s) ativado(s)`,
        description: `Agora: ${counts.autorizado || 0} autorizado(s), ${
          counts.pendente || 0
        } pendente(s), ${counts.descadastrado || 0} descadastrado(s). Contatos autorizados voltam a receber os e-mails do aviso geral; descadastrados permanecem fora.`,
      })
      setActivateAllOpen(false)
      await loadContacts(1)
    } catch (err) {
      toast({
        title: 'Erro ao ativar todos',
        description: getErrorMessage(err),
        variant: 'destructive',
      })
    } finally {
      setActivatingAll(false)
    }
  }

  // Limpeza da seed de lançamento: rota no backend que apaga na ordem de
  // dependência (favoritos → apresentações → mensagens → conversas → imóveis →
  // demandas → usuários) SOMENTE registros com is_seed = true.
  const handleSeedCleanup = async () => {
    setSeedCleaning(true)
    try {
      const result = await cleanupSeedData()
      toast({
        title: 'Dados de demonstração removidos',
        description: `${result.properties} imóvel(is), ${result.interests} demanda(s) e ${result.users} usuário(s) de demonstração apagados (${result.total} registro(s) no total). Nenhum dado real foi tocado.`,
      })
      setSeedCleanupOpen(false)
      await loadData()
    } catch (err) {
      toast({
        title: 'Erro ao remover dados de demonstração',
        description: getErrorMessage(err),
        variant: 'destructive',
      })
    } finally {
      setSeedCleaning(false)
    }
  }

  const loadTemplates = async () => {
    setTemplatesLoading(true)
    try {
      const list = await getEmailTemplates()
      setTemplates(list)
    } catch (err) {
      console.error('Erro ao carregar templates de e-mail:', err)
      toast({
        title: 'Erro ao carregar templates',
        description: getErrorMessage(err),
        variant: 'destructive',
      })
    } finally {
      setTemplatesLoading(false)
    }
  }

  const loadData = async () => {
    setLoading(true)
    try {
      // 1. Get brokers
      const brokersRes = await pb.collection('users').getList<UserRecord>(1, 100, {
        filter: 'profile = "corretor"',
        sort: '-created',
      })
      setBrokers(brokersRes.items)

      // 2. Properties
      const propsRes = await getProperties('', '-created', 100)
      setProperties(propsRes)

      // 3. Interests
      const interestsRes = await getInterests('', '-created', 100)
      setInterests(interestsRes)

      // 4. Contacts (primeira página; demais páginas sob demanda na paginação)
      await loadContacts(contactsPage)

      // 5. Notification Logs
      const logsRes = await getNotificationLogs()
      setNotificationLogs(logsRes)
    } catch (err) {
      console.error('Error loading admin data:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login')
      return
    }
    // Check if user is admin
    if (user?.profile !== 'admin' && user?.email !== 'samuca.silva.vr@gmail.com') {
      toast({
        title: 'Acesso restrito',
        description: 'Você precisa de privilégios de administrador para acessar este painel.',
        variant: 'destructive',
      })
      navigate('/')
      return
    }
    loadData()
    loadTemplates()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, isAuthenticated])

  const handleUpdateCreci = async (brokerId: string, newStatus: 'aprovado' | 'rejeitado') => {
    try {
      await pb.collection('users').update(brokerId, { creci_status: newStatus })
      toast({
        title: newStatus === 'aprovado' ? 'CRECI Aprovado!' : 'CRECI Rejeitado',
        description: `O corretor agora está com status ${newStatus}.`,
      })
      loadData()
    } catch (err) {
      console.error('Error updating CRECI:', err)
      toast({
        title: 'Erro ao atualizar CRECI',
        description: getErrorMessage(err),
        variant: 'destructive',
      })
    }
  }

  const handleToggleProperty = async (propId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'ativo' ? 'pausado' : 'ativo'
    try {
      await updateProperty(propId, { status: nextStatus as any })
      toast({ title: `Imóvel alterado para ${nextStatus}` })
      loadData()
    } catch (err) {
      console.error('Error toggling property:', err)
      toast({
        title: 'Erro ao atualizar imóvel',
        description: getErrorMessage(err),
        variant: 'destructive',
      })
    }
  }

  const handleToggleInterest = async (interestId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'ativo' ? 'pausado' : 'ativo'
    try {
      await updateInterest(interestId, { status: nextStatus as any })
      toast({ title: `Demanda alterada para ${nextStatus}` })
      loadData()
    } catch (err) {
      console.error('Error toggling interest:', err)
      toast({
        title: 'Erro ao atualizar demanda',
        description: getErrorMessage(err),
        variant: 'destructive',
      })
    }
  }

  // Parse and import CSV contacts
  const handleImportCsv = async () => {
    if (!csvText.trim()) return

    setImporting(true)
    try {
      // Lines: nome, email, telefone, estado, cidade, creci
      const lines = csvText.trim().split('\n')
      let count = 0

      for (const line of lines) {
        if (!line.trim() || line.toLowerCase().startsWith('nome')) continue
        const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''))
        if (cols.length >= 2) {
          const [cName, cEmail, cPhone, cState, cCity, cCreci] = cols
          if (cEmail && cEmail.includes('@')) {
            await createImportedContact({
              name: cName || 'Contato',
              email: cEmail,
              phone: cPhone || '',
              state: cState || 'SP',
              city: cCity || 'São Paulo',
              creci: cCreci || '',
              source: csvSource,
              authorization_status: 'autorizado',
            })
            count++
          }
        }
      }

      toast({
        title: 'Importação concluída!',
        description: `${count} contatos foram adicionados à base institucional.`,
      })
      setCsvText('')
      loadData()
    } catch (err: any) {
      console.error('CSV import error:', err)
      toast({
        title: 'Erro na importação',
        description: err?.message || 'Verifique o formato das linhas.',
        variant: 'destructive',
      })
    } finally {
      setImporting(false)
    }
  }

  // Import contacts from FILE (CSV, HTML da Caixa ou XLSX) via rota backend
  const handleImportFile = async () => {
    if (!importFile) return
    setFileImporting(true)
    setFileImportResult(null)
    try {
      const result = await importContactsFile(importFile)
      setFileImportResult(result)
      toast({
        title: 'Importação concluída!',
        description: `${result.imported} contato(s) importado(s), ${result.duplicates} duplicado(s) ignorado(s).`,
      })
      setImportFile(null)
      loadData()
    } catch (err) {
      console.error('File import error:', err)
      toast({
        title: 'Erro na importação do arquivo',
        description: getErrorMessage(err),
        variant: 'destructive',
      })
    } finally {
      setFileImporting(false)
    }
  }

  const handleSaveTemplate = async (tpl: EmailTemplateRecord) => {
    setSavingTemplateId(tpl.id)
    try {
      const updated = await updateEmailTemplate(tpl.id, {
        subject: tpl.subject,
        body_html: tpl.body_html,
      })
      setTemplates((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
      toast({
        title: 'Template salvo!',
        description: `O template "${tpl.slug}" foi atualizado.`,
      })
    } catch (err) {
      console.error('Erro ao salvar template:', err)
      toast({
        title: 'Erro ao salvar template',
        description: getErrorMessage(err),
        variant: 'destructive',
      })
    } finally {
      setSavingTemplateId(null)
    }
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-8 border-b">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              Painel de Administração
            </h1>
            <Badge
              variant="outline"
              className="bg-amber-50 text-amber-800 border-amber-300 text-xs"
            >
              <ShieldCheck className="h-3.5 w-3.5 mr-1" />
              Super Admin
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Validação de CRECI, moderação de publicações, importação de contatos e logs de e-mails
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={loadData} className="text-xs">
          <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
          Atualizar Dados
        </Button>
      </div>

      {/* METRICS ROW */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <Card className="p-4 bg-card shadow-sm border-border">
          <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
            Corretores
          </span>
          <p className="text-2xl font-bold text-foreground mt-1">{brokers.length}</p>
          <span className="text-[11px] text-emerald-600 font-medium">
            {brokers.filter((b) => b.creci_status === 'aprovado').length} verificados
          </span>
        </Card>

        <Card className="p-4 bg-card shadow-sm border-border">
          <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
            Imóveis Ativos
          </span>
          <p className="text-2xl font-bold text-foreground mt-1">
            {properties.filter((p) => p.status === 'ativo').length}
          </p>
          <span className="text-[11px] text-muted-foreground">{properties.length} no total</span>
        </Card>

        <Card className="p-4 bg-card shadow-sm border-border">
          <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
            Demandas Ativas
          </span>
          <p className="text-2xl font-bold text-foreground mt-1">
            {interests.filter((i) => i.status === 'ativo').length}
          </p>
          <span className="text-[11px] text-muted-foreground">{interests.length} no total</span>
        </Card>

        <Card className="p-4 bg-card shadow-sm border-border">
          <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
            E-mails Disparados
          </span>
          <p className="text-2xl font-bold text-foreground mt-1">{notificationLogs.length}</p>
          <span className="text-[11px] text-emerald-600 font-medium">
            {notificationLogs.filter((l) => l.status === 'enviado').length} enviados com sucesso
          </span>
        </Card>
      </div>

      <Tabs defaultValue="creci" className="space-y-6">
        <TabsList className="bg-muted p-1">
          <TabsTrigger value="creci" className="text-xs font-semibold gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Verificação de CRECI ({brokers.length})
          </TabsTrigger>
          <TabsTrigger value="moderacao" className="text-xs font-semibold gap-1.5">
            <Building2 className="h-4 w-4" />
            Moderação de Anúncios e Demandas
          </TabsTrigger>
          <TabsTrigger value="denuncias" className="text-xs font-semibold gap-1.5">
            <Flag className="h-4 w-4 text-destructive" />
            Denúncias{abuseCounts ? ` (${abuseCounts.nova})` : ''}
          </TabsTrigger>
          <TabsTrigger value="importacao" className="text-xs font-semibold gap-1.5">
            <FileSpreadsheet className="h-4 w-4 text-primary" />
            Importar Contatos CSV/HTML ({contactsTotal})
          </TabsTrigger>
          <TabsTrigger value="notificacoes" className="text-xs font-semibold gap-1.5">
            <Bell className="h-4 w-4 text-amber-600" />
            Logs de Notificações ({notificationLogs.length})
          </TabsTrigger>
          <TabsTrigger value="emails" className="text-xs font-semibold gap-1.5">
            <Mail className="h-4 w-4 text-violet-600" />
            E-mails
          </TabsTrigger>
          <TabsTrigger value="usuarios" className="text-xs font-semibold gap-1.5">
            <Users className="h-4 w-4 text-blue-600" />
            Gestão de Usuários
          </TabsTrigger>
          <TabsTrigger value="backup" className="text-xs font-semibold gap-1.5">
            <DatabaseBackup className="h-4 w-4 text-rose-600" />
            Backup
          </TabsTrigger>
          <TabsTrigger value="excluidas" className="text-xs font-semibold gap-1.5">
            <UserX className="h-4 w-4 text-slate-500" />
            Contas Excluídas
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: CRECI VERIFICATION */}
        <TabsContent value="creci" className="space-y-4">
          <Card className="shadow-sm border-border">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-base font-bold">Corretores Cadastrados</CardTitle>
              <CardDescription className="text-xs">
                Aprovação manual de registros para garantir que somente corretores éticos façam
                apresentações.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="text-xs">
                    <TableHead>Corretor</TableHead>
                    <TableHead>E-mail / Telefone</TableHead>
                    <TableHead>CRECI / UF</TableHead>
                    <TableHead>Imobiliária</TableHead>
                    <TableHead>Situação</TableHead>
                    <TableHead className="text-right">Ação</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="text-xs">
                  {brokers.map((b) => (
                    <TableRow key={b.id}>
                      <TableCell className="font-semibold">{b.name}</TableCell>
                      <TableCell>
                        <div>{b.email}</div>
                        <div className="text-muted-foreground">{b.phone || '-'}</div>
                      </TableCell>
                      <TableCell className="font-mono font-medium">
                        {b.creci || 'Não informado'} / {b.creci_uf || 'SP'}
                      </TableCell>
                      <TableCell>{b.real_estate || 'Autônomo'}</TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className={`text-[10px] uppercase font-bold ${
                            b.creci_status === 'aprovado'
                              ? 'bg-emerald-100 text-emerald-800'
                              : b.creci_status === 'rejeitado'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {b.creci_status || 'pendente'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right space-x-1.5">
                        {b.creci_status !== 'aprovado' && (
                          <Button
                            size="sm"
                            onClick={() => handleUpdateCreci(b.id, 'aprovado')}
                            className="h-7 text-[11px] bg-emerald-600 hover:bg-emerald-700 text-white"
                          >
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Aprovar
                          </Button>
                        )}
                        {b.creci_status !== 'rejeitado' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleUpdateCreci(b.id, 'rejeitado')}
                            className="h-7 text-[11px] text-destructive border-destructive/30 hover:bg-destructive/10"
                          >
                            <XCircle className="h-3 w-3 mr-1" />
                            Rejeitar
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: MODERATION */}
        <TabsContent value="denuncias" className="space-y-4">
          <AbuseReportsPanel onCountsChange={setAbuseCounts} />
        </TabsContent>

        <TabsContent value="moderacao" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Properties List */}
            <Card className="p-4 space-y-3">
              <h3 className="font-bold text-sm text-foreground flex items-center justify-between">
                <span>Imóveis Anunciados ({properties.length})</span>
              </h3>
              <div className="space-y-2 max-h-[400px] overflow-y-auto divide-y">
                {properties.map((p) => (
                  <div key={p.id} className="pt-2 flex items-center justify-between gap-2 text-xs">
                    <div className="space-y-0.5 truncate">
                      <span className="font-semibold block truncate">{p.title}</span>
                      <span className="text-muted-foreground text-[11px]">
                        {p.price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} •{' '}
                        {p.city}/{p.state} • Status: {p.status}
                      </span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleProperty(p.id, p.status)}
                      className="text-[11px] h-7 shrink-0"
                    >
                      {p.status === 'ativo' ? 'Pausar' : 'Ativar'}
                    </Button>
                  </div>
                ))}
              </div>
            </Card>

            {/* Interests List */}
            <Card className="p-4 space-y-3">
              <h3 className="font-bold text-sm text-foreground flex items-center justify-between">
                <span>Demandas Publicadas ({interests.length})</span>
              </h3>
              <div className="space-y-2 max-h-[400px] overflow-y-auto divide-y">
                {interests.map((i) => (
                  <div key={i.id} className="pt-2 flex items-center justify-between gap-2 text-xs">
                    <div className="space-y-0.5 truncate">
                      <span className="font-semibold block truncate">{i.title}</span>
                      <span className="text-muted-foreground text-[11px]">
                        Teto:{' '}
                        {i.max_price.toLocaleString('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        })}{' '}
                        • {i.city}/{i.state} • Status: {i.status}
                      </span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleInterest(i.id, i.status)}
                      className="text-[11px] h-7 shrink-0"
                    >
                      {i.status === 'ativo' ? 'Pausar' : 'Ativar'}
                    </Button>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 3: CONTACT IMPORT */}
        <TabsContent value="importacao" className="space-y-6">
          <Card className="p-5 space-y-4">
            <div className="space-y-1">
              <h3 className="font-bold text-base text-foreground">
                Importar Lista de Contatos (CSV)
              </h3>
              <p className="text-xs text-muted-foreground">
                Importe corretores ou parceiros de feirões e listas de CRECI para disparos
                institucionais. Formato por linha:{' '}
                <code>Nome, Email, Telefone, Estado, Cidade, CRECI</code>
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">
                  Origem da lista / Evento
                </label>
                <Input
                  value={csvSource}
                  onChange={(e) => setCsvSource(e.target.value)}
                  placeholder="Ex: Feirão CRECI SP 2025"
                  className="text-xs h-9"
                />
              </div>

              <div className="space-y-1.5 flex items-end">
                <Button
                  onClick={handleImportCsv}
                  disabled={importing || !csvText.trim()}
                  className="text-xs font-semibold h-9 shadow-sm"
                >
                  <Upload className="h-4 w-4 mr-1.5" />
                  {importing ? 'Importando...' : 'Processar e Salvar Contatos'}
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">
                Cole o conteúdo CSV abaixo:
              </label>
              <Textarea
                rows={5}
                placeholder="Carlos Alberto, carlos@imoveis.com.br, (11) 98888-7777, SP, São Paulo, 123456-F&#10;Marina Silva, marina@brokers.com, (21) 97777-6666, RJ, Rio de Janeiro, 065432-F"
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="text-xs font-mono"
              />
            </div>

            <div className="rounded-lg border border-dashed p-4 space-y-3">
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-foreground">
                  Importar por ARQUIVO (recomendado)
                </h4>
                <p className="text-[11px] text-muted-foreground">
                  Envie um arquivo <strong>CSV</strong> ou o <strong>HTML</strong> da lista de
                  credenciados da Caixa Econômica Federal. Duplicados (mesmo e-mail) são ignorados
                  automaticamente e marcados com a origem "Lista pública de corretores" quando
                  aplicável.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <Input
                  type="file"
                  accept=".csv,text/csv,.html,.htm"
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null
                    setImportFile(f)
                    setFileImportResult(null)
                  }}
                  className="text-xs h-9"
                />
                <Button
                  onClick={handleImportFile}
                  disabled={fileImporting || !importFile}
                  className="text-xs font-semibold h-9 shadow-sm shrink-0"
                >
                  <Upload className="h-4 w-4 mr-1.5" />
                  {fileImporting ? 'Importando arquivo...' : 'Enviar e importar'}
                </Button>
              </div>
              {fileImportResult && (
                <div className="rounded-md bg-emerald-50 border border-emerald-200 p-3 text-xs space-y-1">
                  <p className="font-semibold text-emerald-800">
                    Importação concluída: {fileImportResult.imported} novo(s) contato(s)
                    importado(s) , {fileImportResult.duplicates} duplicado(s) ignorado(s)
                  </p>
                  <p className="text-emerald-700 text-[11px]">
                    Total de linhas processadas: {fileImportResult.total}
                    {fileImportResult.invalid > 0 &&
                      ` • Linhas inválidas (sem e-mail): ${fileImportResult.invalid}`}
                  </p>
                </div>
              )}
            </div>
          </Card>

          {/* Imported Contacts Table */}
          <Card className="shadow-sm border-border">
            <CardHeader className="p-4 pb-2">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-bold">
                    Contatos Importados ({contactsTotal})
                  </CardTitle>
                  <CardDescription className="text-xs">
                    "Autorizado" recebe os e-mails do aviso geral; "Pendente" não recebe.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={
                      contactsLoading || contactsTotal === 0 || activatingAll || deactivatingAll
                    }
                    onClick={() => setActivateAllOpen(true)}
                    className="h-8 text-[11px]"
                  >
                    <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                    {activatingAll ? 'Ativando...' : 'Ativar todos'}
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={contactsLoading || contactsTotal === 0 || deactivatingAll}
                    onClick={() => setDeactivateAllOpen(true)}
                    className="h-8 text-[11px]"
                  >
                    <XCircle className="mr-1.5 h-3.5 w-3.5" />
                    {deactivatingAll ? 'Desativando...' : 'Desativar todos'}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={seedCleaning}
                    onClick={() => setSeedCleanupOpen(true)}
                    className="h-8 text-[11px]"
                  >
                    <DatabaseBackup className="mr-1.5 h-3.5 w-3.5" />
                    {seedCleaning ? 'Removendo...' : 'Remover dados de demonstração'}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 px-4 pt-4">
                <div className="relative flex-1">
                  <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={contactSearchInput}
                    onChange={(e) => setContactSearchInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') loadContacts(1, contactSearchInput)
                    }}
                    placeholder="Buscar por nome ou e-mail..."
                    className="h-8 pl-8 text-xs"
                  />
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={contactsLoading || !contactSearchInput.trim()}
                  onClick={() => loadContacts(1, contactSearchInput)}
                  className="h-8 text-[11px] shrink-0"
                >
                  Buscar
                </Button>
                {contactSearch && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={contactsLoading}
                    onClick={() => {
                      setContactSearchInput('')
                      loadContacts(1, '')
                    }}
                    className="h-8 text-[11px] shrink-0"
                  >
                    Limpar
                  </Button>
                )}
              </div>
              <Table>
                <TableHeader>
                  <TableRow className="text-xs">
                    <TableHead>Nome</TableHead>
                    <TableHead>E-mail</TableHead>
                    <TableHead>Local / CRECI</TableHead>
                    <TableHead>Origem</TableHead>
                    <TableHead>Autorização</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="text-xs">
                  {contacts.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-semibold">{c.name}</TableCell>
                      <TableCell>{c.email}</TableCell>
                      <TableCell>
                        {c.city}/{c.state} {c.creci ? `• CRECI ${c.creci}` : ''}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{c.source || '-'}</TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className={`text-[10px] border ${
                            c.authorization_status === 'autorizado'
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                              : c.authorization_status === 'pendente'
                                ? 'bg-amber-100 text-amber-800 border-amber-300'
                                : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {c.authorization_status === 'autorizado'
                            ? 'Autorizado'
                            : c.authorization_status === 'pendente'
                              ? 'Pendente'
                              : 'Descadastrado'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingContact(c)}
                            aria-label={`Editar contato ${c.name || c.email}`}
                            className="h-7 text-[11px] font-semibold"
                          >
                            Editar
                          </Button>
                          {c.authorization_status !== 'descadastrado' && (
                            <Button
                              variant={
                                c.authorization_status === 'autorizado' ? 'destructive' : 'default'
                              }
                              size="sm"
                              disabled={togglingContactId === c.id}
                              onClick={() => handleToggleContact(c)}
                              aria-label={
                                c.authorization_status === 'autorizado'
                                  ? `Desativar contato ${c.name || c.email}`
                                  : `Reativar contato ${c.name || c.email}`
                              }
                              className="h-7 text-[11px] font-semibold"
                            >
                              {togglingContactId === c.id
                                ? 'Salvando...'
                                : c.authorization_status === 'autorizado'
                                  ? 'Desativar'
                                  : 'Reativar'}
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="flex flex-col sm:flex-row items-center justify-between gap-2 px-4 pb-4">
                <p className="text-[11px] text-muted-foreground">
                  {contactsLoading
                    ? 'Carregando...'
                    : contacts.length === 0
                      ? 'Nenhum contato encontrado.'
                      : `Página ${contactsPage} de ${contactsTotalPages} • ${contacts.length} contato(s) nesta página`}
                </p>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={contactsLoading || contactsPage <= 1}
                    onClick={() => loadContacts(contactsPage - 1)}
                    className="h-7 text-[11px]"
                  >
                    Anterior
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={contactsLoading || contactsPage >= contactsTotalPages}
                    onClick={() => loadContacts(contactsPage + 1)}
                    className="h-7 text-[11px]"
                  >
                    Próxima
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
          <ContactEditDialog
            contact={editingContact}
            onOpenChange={(open) => {
              if (!open) setEditingContact(null)
            }}
            onSaved={() => {
              loadContacts(contactsPage)
            }}
          />

          {/* Confirmação de "Desativar todos" — evita mudar 1.700+ contatos sem querer */}
          <AlertDialog open={deactivateAllOpen} onOpenChange={setDeactivateAllOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Desativar todos os contatos?</AlertDialogTitle>
                <AlertDialogDescription>
                  Todos os {contactsTotal} contato(s) importado(s) passam de "Autorizado" para
                  "Pendente" e deixam de receber os e-mails do aviso geral (novos interesses sem
                  match). Contatos já descadastrados (opt-out) permanecem descadastrados. Você pode
                  reativar cada um individualmente depois.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={deactivatingAll}>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  disabled={deactivatingAll || contactsTotal === 0}
                  onClick={(ev) => {
                    ev.preventDefault()
                    handleDeactivateAll()
                  }}
                >
                  {deactivatingAll ? 'Desativando...' : 'Sim, desativar todos'}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          {/* Confirmação de "Ativar todos" — mesmo padrão do Desativar */}
          <AlertDialog open={activateAllOpen} onOpenChange={setActivateAllOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Ativar todos os contatos?</AlertDialogTitle>
                <AlertDialogDescription>
                  Todos os contatos importados com status "Pendente" passam a "Autorizado" e voltam
                  a receber os e-mails do aviso geral (novos interesses sem match). Contatos já
                  autorizados não são alterados e os descadastrados (opt-out) permanecem
                  descadastrados.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={activatingAll}>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  disabled={activatingAll || contactsTotal === 0}
                  onClick={(ev) => {
                    ev.preventDefault()
                    handleActivateAll()
                  }}
                >
                  {activatingAll ? 'Ativando...' : 'Sim, ativar todos'}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          {/* Confirmação de "Remover dados de demonstração" — ação destrutiva e em massa */}
          <AlertDialog open={seedCleanupOpen} onOpenChange={setSeedCleanupOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Remover dados de demonstração?</AlertDialogTitle>
                <AlertDialogDescription>
                  Esta ação apaga PERMANENTEMENTE todos os imóveis, demandas e usuários de
                  demonstração criados para o lançamento (marcados como seed). Registros reais de
                  usuários e contatos importados NÃO são afetados. Esta ação não pode ser desfeita.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={seedCleaning}>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  disabled={seedCleaning}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={(ev) => {
                    ev.preventDefault()
                    handleSeedCleanup()
                  }}
                >
                  {seedCleaning ? 'Removendo...' : 'Sim, remover dados de demonstração'}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </TabsContent>

        {/* TAB 4: NOTIFICATION LOGS */}
        <TabsContent value="notificacoes" className="space-y-4">
          <Card className="shadow-sm border-border">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-base font-bold">
                Registro de Envios e Notificações
              </CardTitle>
              <CardDescription className="text-xs">
                Auditoria de e-mails transacionais enviados para corretores e interessados.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="text-xs">
                    <TableHead>Destinatário</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Assunto</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Data</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="text-xs">
                  {notificationLogs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell>
                        <div className="font-semibold">
                          {log.recipient_name || log.recipient_email}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {log.recipient_email}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px] uppercase">
                          {log.notification_type}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-[250px] truncate">{log.subject}</TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className={`text-[10px] uppercase font-bold ${
                            log.status === 'enviado'
                              ? 'bg-emerald-100 text-emerald-800'
                              : log.status === 'falha'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {log.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-[11px]">
                        {new Date(log.created).toLocaleString('pt-BR')}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 5: EMAILS */}
        <TabsContent value="emails" className="space-y-4">
          <Card className="shadow-sm border-border">
            <CardHeader className="p-4 pb-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Mail className="h-4 w-4 text-violet-600" />
                    Templates de E-mail
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Edite o assunto e o corpo dos e-mails transacionais. As variáveis de cada
                    template estão listadas no campo &quot;variáveis&quot; do registro (ex.:{' '}
                    <code>[cidade]</code>, <code>[tipo]</code>, <code>[nome-corretor]</code>,{' '}
                    <code>[nome-interessado]</code>, <code>[link-demanda]</code>).
                  </CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={loadTemplates} className="h-8 text-xs">
                  <RotateCcw className="h-3.5 w-3.5" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-4 pt-0 space-y-4">
              {templatesLoading && (
                <p className="text-xs text-muted-foreground py-4">Carregando templates...</p>
              )}
              {!templatesLoading && templates.length === 0 && (
                <p className="text-xs text-muted-foreground py-4">
                  Nenhum template encontrado. A migração 0012 deve criar os templates "broker_match"
                  e "general_imported".
                </p>
              )}
              {templates.map((tpl) => (
                <div key={tpl.id} className="rounded-lg border p-3 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="outline" className="text-[10px] font-mono uppercase">
                      {tpl.slug}
                    </Badge>
                    <div className="flex items-center gap-2">
                      <EmailTestDialog slug={tpl.slug} />
                      <Button
                        size="sm"
                        onClick={() => handleSaveTemplate(tpl)}
                        disabled={savingTemplateId === tpl.id}
                        className="h-7 text-[11px] font-semibold"
                      >
                        {savingTemplateId === tpl.id ? 'Salvando...' : 'Salvar'}
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-foreground">Assunto</label>
                    <Input
                      value={tpl.subject}
                      onChange={(e) =>
                        setTemplates((prev) =>
                          prev.map((t) =>
                            t.id === tpl.id ? { ...t, subject: e.target.value } : t,
                          ),
                        )
                      }
                      className="text-xs h-9"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-foreground">Corpo (HTML)</label>
                    <Textarea
                      rows={8}
                      value={tpl.body_html}
                      onChange={(e) =>
                        setTemplates((prev) =>
                          prev.map((t) =>
                            t.id === tpl.id ? { ...t, body_html: e.target.value } : t,
                          ),
                        )
                      }
                      className="text-xs font-mono"
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 6: USER MANAGEMENT */}
        <TabsContent value="usuarios" className="space-y-4">
          <UsersAdminPanel />
        </TabsContent>

        {/* TAB 7: BACKUP */}
        <TabsContent value="backup" className="space-y-4">
          <BackupPanel />
        </TabsContent>

        {/* TAB: CONTAS EXCLUÍDAS — histórico LGPD (só leitura + limpeza) */}
        <TabsContent value="excluidas" className="space-y-4">
          <DeletedAccountsPanel />
        </TabsContent>
      </Tabs>
    </div>
  )
}
