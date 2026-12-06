// Moderação de denúncias — ROTAS ADMIN (somente profile = 'admin').
//
//   GET  /backend/v1/appmeulugar/admin/abuse-reports?status=&page=   → lista paginada
//   GET  /backend/v1/appmeulugar/admin/abuse-reports/{id}            → detalhe (denúncia + participantes)
//   GET  /backend/v1/appmeulugar/admin/abuse-reports/{id}/messages   → mensagens da conversa denunciada
//       (leitura justificada pela denúncia — privacidade publicada nos termos;
//        acesso restrito a admin profile, registrado em handled_by/handled_at na
//        primeira leitura: status 'nova' passa a 'em_analise' automaticamente)
//   PATCH /backend/v1/appmeulugar/admin/abuse-reports/{id}           → status/resolução/notas
//       body: { status, resolution?, admin_notes?, block_user? }
//       Ações: em_analise | resolvida (com resolution: avisar_usuario |
//       bloquear_usuario | nenhuma_acao) | descartada. block_user=true aplica
//       users.blocked = true no denunciado (impede login e novos envios).
//
// Auditoria: toda ação grava handled_by (admin), handled_at (agora) e
// admin_notes. Ações também ficam no console do backend (logs do Skip Cloud).
//
// Runtime JSVM: TODA a lógica vive DENTRO de cada callback (sem require, sem
// funções top-level — a verificação de admin é repetida inline no início de
// CADA callback; findRecordsByFilter/findFirstRecordByFilter com destino).
routerAdd(
  'GET',
  '/backend/v1/appmeulugar/admin/abuse-reports',
  (e) => {
    // Gate admin (inline — JSVM não enxerga declarações top-level nos callbacks).
    if (!e.auth) {
      throw new UnauthorizedError('Faça login para acessar a moderação.')
    }
    if (!e.hasSuperuserAuth() && e.auth.getString('profile') !== 'admin') {
      throw new ForbiddenError('Acesso restrito a administradores.')
    }

    var app = e.app

    var q = e.request.url.query()
    var statusFilter = String(q.get('status') || '').trim()
    var page = parseInt(String(q.get('page') || '1'), 10)
    if (!page || page < 1) page = 1
    var perPage = 20
    if (page > 50) page = 50

    var filter = ''
    var params = {}
    if (statusFilter && statusFilter !== 'todas') {
      filter = 'status = {:status}'
      params = { status: statusFilter }
    }

    var rows = []
    try {
      rows = app.findRecordsByFilter(
        'abuse_reports',
        filter,
        '-created',
        perPage,
        (page - 1) * perPage,
        params,
      )
    } catch (_) {
      rows = []
    }

    var items = []
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i]
      var item = {
        id: r.id,
        reporter_id: r.getString('reporter_id'),
        reported_id: r.getString('reported_id'),
        chat_id: r.getString('chat_id'),
        presentation_id: r.getString('presentation_id'),
        reason: r.getString('reason'),
        description: r.getString('description'),
        status: r.getString('status'),
        resolution: r.getString('resolution'),
        admin_notes: r.getString('admin_notes'),
        handled_by: r.getString('handled_by'),
        handled_at: r.getString('handled_at'),
        created: r.getString('created'),
        reporter_name: '',
        reporter_email: '',
        reported_name: '',
        reported_email: '',
        reported_blocked: false,
        chat_last_message: '',
        chat_property_title: '',
      }
      // Nomes/e-mails dos envolvidos (o app-admin não consegue expandir users
      // pela regra de API — resolve no servidor).
      try {
        var rep = app.findRecordById('users', item.reporter_id)
        if (rep) {
          item.reporter_name = rep.getString('name')
          item.reporter_email = rep.getString('email')
        }
      } catch (_) {}
      try {
        var repd = app.findRecordById('users', item.reported_id)
        if (repd) {
          item.reported_name = repd.getString('name')
          item.reported_email = repd.getString('email')
          item.reported_blocked = repd.getBool('blocked')
        }
      } catch (_) {}
      if (item.chat_id) {
        try {
          var chat = app.findRecordById('chats', item.chat_id)
          if (chat) {
            item.chat_last_message = chat.getString('last_message')
            try {
              var prop = app.findRecordById('properties', chat.getString('property_id'))
              if (prop) item.chat_property_title = prop.getString('title')
            } catch (_) {}
          }
        } catch (_) {}
      }
      items.push(item)
    }

    // Contagem por status (para os filtros do painel) — varredura leve.
    var counts = { nova: 0, em_analise: 0, resolvida: 0, descartada: 0, todas: 0 }
    var allRows = []
    try {
      allRows = app.findRecordsByFilter('abuse_reports', '', '-created', 500, 0)
    } catch (_) {
      allRows = []
    }
    for (var j = 0; j < allRows.length; j++) {
      var st = allRows[j].getString('status')
      if (counts[st] !== undefined) counts[st]++
      counts.todas++
    }

    return e.json(200, { items: items, page: page, perPage: perPage, counts: counts })
  },
  (e) => {
    if (!e.auth) {
      throw new UnauthorizedError('Faça login para acessar a moderação.')
    }
    if (!e.hasSuperuserAuth() && e.auth.getString('profile') !== 'admin') {
      throw new ForbiddenError('Acesso restrito a administradores.')
    }
    return e.next()
  },
)

routerAdd(
  'GET',
  '/backend/v1/appmeulugar/admin/abuse-reports/{id}',
  (e) => {
    if (!e.auth) {
      throw new UnauthorizedError('Faça login para acessar a moderação.')
    }
    if (!e.hasSuperuserAuth() && e.auth.getString('profile') !== 'admin') {
      throw new ForbiddenError('Acesso restrito a administradores.')
    }

    var app = e.app
    var id = e.request.pathValue('id')
    var report = null
    try {
      report = app.findRecordById('abuse_reports', id)
    } catch (_) {
      throw new NotFoundError('Denúncia não encontrada.')
    }

    var reporterName = ''
    var reportedName = ''
    var reportedEmail = ''
    var reportedBlocked = false
    try {
      var rep = app.findRecordById('users', report.getString('reporter_id'))
      if (rep) reporterName = rep.getString('name')
    } catch (_) {}
    try {
      var repd = app.findRecordById('users', report.getString('reported_id'))
      if (repd) {
        reportedName = repd.getString('name')
        reportedEmail = repd.getString('email')
        reportedBlocked = repd.getBool('blocked')
      }
    } catch (_) {}

    return e.json(200, {
      id: report.id,
      reporter_id: report.getString('reporter_id'),
      reported_id: report.getString('reported_id'),
      chat_id: report.getString('chat_id'),
      presentation_id: report.getString('presentation_id'),
      reason: report.getString('reason'),
      description: report.getString('description'),
      status: report.getString('status'),
      resolution: report.getString('resolution'),
      admin_notes: report.getString('admin_notes'),
      handled_by: report.getString('handled_by'),
      handled_at: report.getString('handled_at'),
      created: report.getString('created'),
      reporter_name: reporterName,
      reported_name: reportedName,
      reported_email: reportedEmail,
      reported_blocked: reportedBlocked,
    })
  },
  (e) => {
    if (!e.auth) {
      throw new UnauthorizedError('Faça login para acessar a moderação.')
    }
    if (!e.hasSuperuserAuth() && e.auth.getString('profile') !== 'admin') {
      throw new ForbiddenError('Acesso restrito a administradores.')
    }
    return e.next()
  },
)

routerAdd(
  'GET',
  '/backend/v1/appmeulugar/admin/abuse-reports/{id}/messages',
  (e) => {
    if (!e.auth) {
      throw new UnauthorizedError('Faça login para acessar a moderação.')
    }
    if (!e.hasSuperuserAuth() && e.auth.getString('profile') !== 'admin') {
      throw new ForbiddenError('Acesso restrito a administradores.')
    }

    var app = e.app
    var id = e.request.pathValue('id')
    var report = null
    try {
      report = app.findRecordById('abuse_reports', id)
    } catch (_) {
      throw new NotFoundError('Denúncia não encontrada.')
    }
    var chatId = report.getString('chat_id')
    if (!chatId) {
      throw new BadRequestError('Esta denúncia não está vinculada a uma conversa.')
    }

    // Leitura justificada pela denúncia: registra em auditoria a PRIMEIRA
    // abertura (status 'nova' → 'em_analise', handled_by = admin).
    if (report.getString('status') === 'nova') {
      report.set('status', 'em_analise')
      report.set('handled_by', e.auth.id)
      report.set('handled_at', new Date().toISOString())
      try {
        app.save(report)
      } catch (_) {}
    }

    var msgs = []
    try {
      msgs = app.findRecordsByFilter('messages', 'chat_id = {:cid}', 'created', 200, 0, {
        cid: chatId,
      })
    } catch (_) {
      msgs = []
    }

    var items = []
    for (var i = 0; i < msgs.length; i++) {
      var m = msgs[i]
      var senderName = ''
      var senderEmail = ''
      try {
        var s = app.findRecordById('users', m.getString('sender_id'))
        if (s) {
          senderName = s.getString('name')
          senderEmail = s.getString('email')
        }
      } catch (_) {}
      items.push({
        id: m.id,
        sender_id: m.getString('sender_id'),
        sender_name: senderName,
        sender_email: senderEmail,
        text: m.getString('text'),
        created: m.getString('created'),
      })
    }

    return e.json(200, { chat_id: chatId, count: items.length, items: items })
  },
  (e) => {
    if (!e.auth) {
      throw new UnauthorizedError('Faça login para acessar a moderação.')
    }
    if (!e.hasSuperuserAuth() && e.auth.getString('profile') !== 'admin') {
      throw new ForbiddenError('Acesso restrito a administradores.')
    }
    return e.next()
  },
)

routerAdd(
  'PATCH',
  '/backend/v1/appmeulugar/admin/abuse-reports/{id}',
  (e) => {
    if (!e.auth) {
      throw new UnauthorizedError('Faça login para acessar a moderação.')
    }
    if (!e.hasSuperuserAuth() && e.auth.getString('profile') !== 'admin') {
      throw new ForbiddenError('Acesso restrito a administradores.')
    }

    var app = e.app
    var id = e.request.pathValue('id')
    var body = e.requestInfo().body || {}

    var report = null
    try {
      report = app.findRecordById('abuse_reports', id)
    } catch (_) {
      throw new NotFoundError('Denúncia não encontrada.')
    }

    var status = String(body.status || '').trim()
    var resolution = String(body.resolution || '').trim()
    var adminNotes = String(
      body.admin_notes !== undefined ? body.admin_notes : report.getString('admin_notes'),
    )
    var blockUser = body.block_user === true

    var VALID_STATUS = { nova: true, em_analise: true, resolvida: true, descartada: true }
    var VALID_RESOLUTION = {
      '': true,
      avisar_usuario: true,
      bloquear_usuario: true,
      nenhuma_acao: true,
    }
    if (!VALID_STATUS[status]) {
      throw new BadRequestError('Status inválido.')
    }
    if (!VALID_RESOLUTION[resolution]) {
      throw new BadRequestError('Resolução inválida.')
    }

    report.set('status', status)
    report.set('resolution', resolution)
    report.set('admin_notes', adminNotes)
    report.set('handled_by', e.auth.id)
    report.set('handled_at', new Date().toISOString())

    var blockedApplied = false
    if (blockUser && status === 'resolvida' && resolution === 'bloquear_usuario') {
      var target = null
      try {
        target = app.findRecordById('users', report.getString('reported_id'))
      } catch (_) {}
      if (target) {
        if (target.getString('profile') === 'admin') {
          throw new BadRequestError('Não é possível bloquear um usuário administrador.')
        }
        if (!target.getBool('blocked')) {
          target.set('blocked', true)
          app.save(target)
          blockedApplied = true
        }
      }
    }

    try {
      app.save(report)
    } catch (err) {
      throw new BadRequestError('Não foi possível salvar a denúncia: ' + String(err))
    }

    console.log(
      '[moderacao] denúncia ' +
        report.id +
        ' → ' +
        status +
        (resolution ? ' / ' + resolution : '') +
        ' por ' +
        e.auth.id +
        (blockedApplied ? ' (usuário ' + report.getString('reported_id') + ' bloqueado)' : ''),
    )

    return e.json(200, {
      id: report.id,
      status: report.getString('status'),
      resolution: report.getString('resolution'),
      admin_notes: report.getString('admin_notes'),
      handled_by: report.getString('handled_by'),
      handled_at: report.getString('handled_at'),
      blocked_applied: blockedApplied,
    })
  },
  (e) => {
    if (!e.auth) {
      throw new UnauthorizedError('Faça login para acessar a moderação.')
    }
    if (!e.hasSuperuserAuth() && e.auth.getString('profile') !== 'admin') {
      throw new ForbiddenError('Acesso restrito a administradores.')
    }
    return e.next()
  },
)
