// Reenvio do e-mail de confirmação (verificação de conta) pelo ADMIN.
//
// Rotas (todas exigem auth de usuário com profile = 'admin'):
//   POST /backend/v1/appmeulugar/admin/users/{id}/resend-verification
//        — reenvia a um usuário não verificado (não envia a verificados nem a seeds)
//   POST /backend/v1/appmeulugar/admin/verification/resend-all
//        — reenvia a TODOS os usuários com verified = false (exceto seeds)
//
// Cada envio é registrado em notification_logs (enviado | falha).
// O e-mail é o de verificação nativo do PocketBase ($mails.sendRecordVerification),
// com os links padrão /verify-email já tratados pelo app.
//
// Runtime JSVM: TODA a lógica vive DENTRO de cada callback (sem funções de topo).

routerAdd(
  'POST',
  '/backend/v1/appmeulugar/admin/users/{id}/resend-verification',
  (e) => {
    const id = e.request.pathValue('id')
    let record
    try {
      record = e.app.findRecordById('users', id)
    } catch (_) {
      throw new NotFoundError('Usuário não encontrado.')
    }
    if (record.getBool('is_seed')) {
      throw new BadRequestError('Registro de demonstração não recebe e-mail.')
    }
    if (record.getBool('verified')) {
      throw new BadRequestError('Este e-mail já está verificado.')
    }

    let status = 'enviado'
    let details = 'Reenvio manual pelo admin'
    let errorMsg = ''
    try {
      $mails.sendRecordVerification(e.app, record)
    } catch (err) {
      status = 'falha'
      errorMsg = String((err && err.message) || err || 'erro desconhecido')
      details = 'Falha no reenvio manual: ' + errorMsg
    }

    try {
      const logs = e.app.findCollectionByNameOrId('notification_logs')
      const log = new Record(logs)
      log.set('recipient_email', record.email())
      log.set('recipient_name', record.getString('name'))
      log.set(
        'recipient_type',
        record.getString('profile') === 'corretor' ? 'corretor' : 'interessado',
      )
      log.set('subject', 'Confirmação de e-mail')
      log.set('notification_type', 'geral')
      log.set('status', status)
      log.set('details', details)
      e.app.save(log)
    } catch (_) {}

    if (status === 'falha') {
      throw new BadRequestError('Não foi possível enviar o e-mail: ' + errorMsg)
    }
    return e.json(200, { item: { id: record.id, sent: true } })
  },
  (e) => {
    if (!e.auth) {
      throw new UnauthorizedError('Faça login para reenviar a verificação.')
    }
    if (!e.hasSuperuserAuth() && e.auth.getString('profile') !== 'admin') {
      throw new ForbiddenError('Acesso restrito a administradores.')
    }
    return e.next()
  },
)

routerAdd(
  'POST',
  '/backend/v1/appmeulugar/admin/verification/resend-all',
  (e) => {
    let total = 0
    let sent = 0
    let failed = 0
    let offset = 0
    let batch = []
    const logs = e.app.findCollectionByNameOrId('notification_logs')
    do {
      try {
        batch = e.app.findRecordsByFilter(
          'users',
          'verified = false && is_seed != true',
          '-created',
          200,
          offset,
        )
      } catch (_) {
        break
      }
      for (var i = 0; i < batch.length; i++) {
        const record = batch[i]
        total++
        let status = 'enviado'
        let details = 'Reenvio em massa pelo admin'
        try {
          $mails.sendRecordVerification(e.app, record)
          sent++
        } catch (err) {
          status = 'falha'
          failed++
          details =
            'Falha no reenvio em massa: ' +
            String((err && err.message) || err || 'erro desconhecido')
        }
        try {
          const log = new Record(logs)
          log.set('recipient_email', record.email())
          log.set('recipient_name', record.getString('name'))
          log.set(
            'recipient_type',
            record.getString('profile') === 'corretor' ? 'corretor' : 'interessado',
          )
          log.set('subject', 'Confirmação de e-mail')
          log.set('notification_type', 'geral')
          log.set('status', status)
          log.set('details', details)
          e.app.save(log)
        } catch (_) {}
      }
      offset += batch.length
    } while (batch.length === 200)

    return e.json(200, { total: total, sent: sent, failed: failed })
  },
  (e) => {
    if (!e.auth) {
      throw new UnauthorizedError('Faça login para reenviar a verificação.')
    }
    if (!e.hasSuperuserAuth() && e.auth.getString('profile') !== 'admin') {
      throw new ForbiddenError('Acesso restrito a administradores.')
    }
    return e.next()
  },
)
