// Exclusão de conta pelo próprio usuário (LGPD) — rota AUTENTICADA.
//
//   POST /backend/v1/appmeulugar/account/delete
//   body: { password, reason? }  (senha confirma a identidade; motivo opcional)
//
// Regras:
//  - Recusa usuários profile='admin' (contas administrativas só saem pelo painel).
//  - Anonimiza denúncias em que o usuário aparece (reporter_id ou reported_id):
//    o registro de moderação permanece, os dados pessoais vão embora.
//  - Apaga dados de conteúdo: interests, properties, presentations vinculadas
//    (como comprador ou como corretor), mensagens e chats em que participa,
//    favoritos.
//  - Por fim apaga o próprio auth record (login deixa de funcionar).
//
// Runtime JSVM: TODA a lógica vive DENTRO de cada callback (sem require, sem
// funções/constantes top-level). findRecordsByFilter aceita
// (coleção, filtro, sort, limit, offset, params).
routerAdd('POST', '/backend/v1/appmeulugar/account/delete', (e) => {
  if (!e.auth) {
    throw new UnauthorizedError('Faça login para excluir sua conta.')
  }

  var app = e.app
  var body = e.requestInfo().body || {}
  var password = String(body.password || '')

  if (!password) {
    throw new BadRequestError('Informe sua senha para confirmar a exclusão.')
  }

  var userId = e.auth.id

  var user = null
  try {
    user = app.findRecordById('users', userId)
  } catch (_) {
    throw new NotFoundError('Conta não encontrada.')
  }

  if (user.getString('profile') === 'admin') {
    throw new ForbiddenError(
      'Contas administradoras não podem ser excluídas por aqui. Fale com a administração.',
    )
  }

  // Confirma a identidade validando a senha atual (auth com as MESMAS
  // credenciais — se a senha estiver errada, lança e nada é apagado).
  try {
    app.findAuthRecordByEmail('users', user.getString('email'), password)
  } catch (_) {
    throw new BadRequestError('Senha incorreta. A conta não foi excluída.')
  }

  // 1) Anonimiza denúncias em que o usuário é denunciante ou denunciado.
  //    O registro de moderação permanece (histórico/auditoria), sem dados pessoais.
  var anonymizeReports = function (field) {
    var reports = []
    try {
      reports = app.findRecordsByFilter('abuse_reports', field + ' = {:uid}', '', 500, 0, {
        uid: userId,
      })
    } catch (_) {
      reports = []
    }
    for (var i = 0; i < reports.length; i++) {
      var r = reports[i]
      r.set(field, '')
      // Descrição pode conter texto pessoal do denunciante — limpa quando o
      // excluído é quem escreveu.
      if (field === 'reporter_id') {
        r.set('description', '')
      }
      try {
        app.save(r)
      } catch (_) {}
    }
  }
  anonymizeReports('reporter_id')
  anonymizeReports('reported_id')

  // 2) Interesses do usuário.
  try {
    var interests = app.findRecordsByFilter('interests', 'user_id = {:uid}', '', 500, 0, {
      uid: userId,
    })
    for (var i2 = 0; i2 < interests.length; i2++) {
      try {
        app.delete(interests[i2])
      } catch (_) {}
    }
  } catch (_) {}

  // 3) Imóveis do usuário (properties) — apresentações apontam para elas.
  try {
    var props = app.findRecordsByFilter('properties', 'user_id = {:uid}', '', 500, 0, {
      uid: userId,
    })
    var propIds = []
    for (var p = 0; p < props.length; p++) {
      propIds.push(props[p].id)
    }
    // Apresentações ligadas a esses imóveis.
    for (var pi = 0; pi < propIds.length; pi++) {
      try {
        var presByProp = app.findRecordsByFilter(
          'presentations',
          'property_id = {:pid}',
          '',
          500,
          0,
          { pid: propIds[pi] },
        )
        for (var a = 0; a < presByProp.length; a++) {
          try {
            app.delete(presByProp[a])
          } catch (_) {}
        }
      } catch (_) {}
      try {
        app.delete(props[pi])
      } catch (_) {}
    }
  } catch (_) {}

  // 4) Apresentações restantes em que o usuário aparece (como comprador ou
  //    corretor) — imóveis de terceiros.
  var presFilters = ['interest_owner_id = {:uid}', 'broker_id = {:uid}']
  for (var f = 0; f < presFilters.length; f++) {
    try {
      var myPres = app.findRecordsByFilter('presentations', presFilters[f], '', 500, 0, {
        uid: userId,
      })
      for (var mp = 0; mp < myPres.length; mp++) {
        try {
          app.delete(myPres[mp])
        } catch (_) {}
      }
    } catch (_) {}
  }

  // 5) Mensagens enviadas pelo usuário + chats em que participa.
  try {
    var myMsgs = app.findRecordsByFilter('messages', 'sender_id = {:uid}', '', 500, 0, {
      uid: userId,
    })
    for (var m = 0; m < myMsgs.length; m++) {
      try {
        app.delete(myMsgs[m])
      } catch (_) {}
    }
  } catch (_) {}

  try {
    var chats = app.findRecordsByFilter(
      'chats',
      'buyer_id = {:uid} || broker_id = {:uid}',
      '',
      500,
      0,
      { uid: userId },
    )
    var chatIds = []
    for (var c = 0; c < chats.length; c++) {
      chatIds.push(chats[c].id)
    }
    // Mensagens restantes dessas conversas (as do outro participante também
    // não podem sobrar órfãs de um chat apagado).
    for (var ci = 0; ci < chatIds.length; ci++) {
      try {
        var chatMsgs = app.findRecordsByFilter('messages', 'chat_id = {:cid}', '', 500, 0, {
          cid: chatIds[ci],
        })
        for (var cm = 0; cm < chatMsgs.length; cm++) {
          try {
            app.delete(chatMsgs[cm])
          } catch (_) {}
        }
      } catch (_) {}
      try {
        app.delete(chats[ci])
      } catch (_) {}
    }
  } catch (_) {}

  // 6) Favoritos.
  try {
    var favs = app.findRecordsByFilter('favorites', 'user_id = {:uid}', '', 500, 0, {
      uid: userId,
    })
    for (var fv = 0; fv < favs.length; fv++) {
      try {
        app.delete(favs[fv])
      } catch (_) {}
    }
  } catch (_) {}

  // 7) Registra o histórico LGPD da exclusão (deleted_accounts_log) — ANTES de
  //    apagar o auth record, quando ainda dá para ler os campos do usuário.
  //    Falha ao gravar o log NÃO impede a exclusão (try/catch). Nada de e-mail,
  //    telefone ou dados de contato: só perfil, estado/cidade e o motivo
  //    informado; o nome vai anonimizado (primeiro nome + inicial).
  try {
    var isSeed = false
    try {
      isSeed = user.getBool('is_seed')
    } catch (_) {}
    if (!isSeed) {
      var logsCol = app.findCollectionByNameOrId('deleted_accounts_log')
      var logRec = new Record(logsCol)
      logRec.set('profile', user.getString('profile') === 'corretor' ? 'corretor' : 'interessado')
      logRec.set('state', user.getString('state'))
      logRec.set('city', user.getString('city'))
      var reasonText = String(body.reason || '').trim()
      if (reasonText.length > 1000) {
        reasonText = reasonText.substring(0, 1000)
      }
      logRec.set('reason', reasonText)
      // Nome anonimizado (LGPD): primeiro nome + inicial do sobrenome.
      var rawName = user.getString('name') || ''
      var anonName = ''
      if (rawName) {
        var parts = String(rawName).trim().split(/\s+/)
        var first = parts[0] || ''
        var lastInitial = parts.length > 1 ? parts[parts.length - 1].charAt(0) + '.' : ''
        anonName = (first + (lastInitial ? ' ' + lastInitial : '')).substring(0, 80)
      }
      logRec.set('display_name', anonName)
      var now = new Date()
      try {
        logRec.set('excluded_at', now.toISOString().replace('Z', '+00:00'))
      } catch (_) {
        logRec.set('excluded_at', now)
      }
      app.save(logRec)
    }
  } catch (logErr) {
    console.log(
      '[conta] não foi possível gravar o log de exclusão: ' +
        String((logErr && logErr.message) || logErr || ''),
    )
  }

  // 8) Por fim, apaga o auth record (login com essas credenciais deixa de existir).
  try {
    app.delete(user)
  } catch (errDelete) {
    throw new BadRequestError(
      'Não foi possível excluir a conta: ' +
        String((errDelete && errDelete.message) || errDelete || ''),
    )
  }

  console.log('[conta] usuário ' + userId + ' excluiu a própria conta (dados apagados)')

  return e.json(200, {
    deleted: true,
    message: 'Conta excluída com sucesso.',
  })
})
