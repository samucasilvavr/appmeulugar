// Histórico de contas excluídas — ROTAS ADMIN (somente profile = 'admin').
//
//   GET  /backend/v1/appmeulugar/admin/deleted-accounts
//        — lista os registros de deleted_accounts_log, da mais recente.
//   DELETE /backend/v1/appmeulugar/admin/deleted-accounts
//        — limpa TODO o histórico (ação destrutiva, só apaga os logs).
//   DELETE /backend/v1/appmeulugar/admin/deleted-accounts/{id}
//        — apaga um único registro do histórico.
//
// Coleção criada pela migração 0032 e gravada pelo delete_user.pb.js, com
// dados LGPD-safe (nome anonimizado, sem e-mail/telefone).
// Runtime JSVM: TODA a lógica vive DENTRO de cada callback.

routerAdd('GET', '/backend/v1/appmeulugar/admin/deleted-accounts', (e) => {
  if (!e.auth) {
    throw new UnauthorizedError('Faça login para acessar o histórico.')
  }
  if (!e.hasSuperuserAuth() && e.auth.getString('profile') !== 'admin') {
    throw new ForbiddenError('Acesso restrito a administradores.')
  }

  var app = e.app
  var q = e.request.url.query()
  var page = parseInt(String(q.get('page') || '1'), 10)
  if (!page || page < 1) page = 1
  var perPage = 50
  if (page > 100) page = 100

  var rows = []
  var total = 0
  try {
    rows = app.findRecordsByFilter(
      'deleted_accounts_log',
      '',
      '-excluded_at',
      perPage,
      (page - 1) * perPage,
    )
  } catch (_) {
    rows = []
  }
  try {
    total = app.countRecords('deleted_accounts_log')
  } catch (_) {}

  var items = []
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i]
    items.push({
      id: r.id,
      profile: r.getString('profile'),
      state: r.getString('state'),
      city: r.getString('city'),
      reason: r.getString('reason'),
      display_name: r.getString('display_name'),
      excluded_at: r.getDateTime('excluded_at').string(),
      created: r.getString('created'),
    })
  }

  return e.json(200, { items: items, page: page, perPage: perPage, total: total })
})

routerAdd('DELETE', '/backend/v1/appmeulugar/admin/deleted-accounts/{id}', (e) => {
  if (!e.auth) {
    throw new UnauthorizedError('Faça login para acessar o histórico.')
  }
  if (!e.hasSuperuserAuth() && e.auth.getString('profile') !== 'admin') {
    throw new ForbiddenError('Acesso restrito a administradores.')
  }

  var id = e.request.pathValue('id')
  try {
    var rec = e.app.findRecordById('deleted_accounts_log', id)
    e.app.delete(rec)
  } catch (_) {
    throw new NotFoundError('Registro não encontrado.')
  }
  return e.json(200, { deleted: true, id: id })
})

routerAdd('DELETE', '/backend/v1/appmeulugar/admin/deleted-accounts', (e) => {
  if (!e.auth) {
    throw new UnauthorizedError('Faça login para acessar o histórico.')
  }
  if (!e.hasSuperuserAuth() && e.auth.getString('profile') !== 'admin') {
    throw new ForbiddenError('Acesso restrito a administradores.')
  }

  var removed = 0
  var offset = 0
  for (var guard = 0; guard < 100; guard++) {
    var batch = []
    try {
      batch = e.app.findRecordsByFilter('deleted_accounts_log', '', '', 200, offset)
    } catch (_) {
      break
    }
    if (batch.length === 0) break
    for (var i = 0; i < batch.length; i++) {
      try {
        e.app.delete(batch[i])
        removed++
      } catch (_) {}
    }
    // Como cada remoção encurta a lista, não avançamos o offset: a próxima
    // página volta a começar do primeiro registro que sobrou.
    if (batch.length < 200) break
  }
  return e.json(200, { deleted: removed })
})
