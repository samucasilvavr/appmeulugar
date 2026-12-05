// ATIVAR TODOS os contatos importados de uma vez — rota de ADMIN.
//
// É o inverso do deactivate_all_contacts.pb.js: muda TODOS os contatos que
// estão com authorization_status = 'pendente' para 'autorizado', para voltarem
// a receber os e-mails do aviso geral sem match (o hook de interesses só lista
// contatos com authorization_status = 'autorizado').
//
// Quem já está 'autorizado' não é tocado (continua autorizado); quem está
// 'descadastrado' (opt-out LGPD) NUNCA é tocado — o contato pediu para sair.
//
// Atualização em massa via SQL direto (1 comando, sem loop de records) — a
// runtime é JSVM/goja e o volume (~1.700+ linhas) não caberia em N saves pela
// API de records.
//
// Runtime JSVM: toda a lógica vive dentro do callback (sem require, sem
// referências a declarações de topo — veja memória do projeto). Na JSVM as
// leituras de Query exigem destino explícito: one()/all() recebem um
// DynamicModel/arrayOf — chamar .all() sem argumento quebra o bind do goja
// com "Invalid variable type: must be a pointer".
routerAdd('POST', '/backend/v1/appmeulugar/admin/contacts/activate-all', (e) => {
  if (!e.auth) {
    throw new UnauthorizedError('Faça login para acessar a gestão de contatos.')
  }
  if (!e.hasSuperuserAuth() && e.auth.getString('profile') !== 'admin') {
    throw new ForbiddenError('Acesso restrito a administradores.')
  }

  // Contagem ANTES (para o retorno): total, pendentes, autorizados e
  // descadastrados. JSVM: .all() preenche um slice criado com
  // arrayOf(new DynamicModel(...)).
  var before = { total: 0, autorizado: 0, pendente: 0, descadastrado: 0 }
  try {
    var rows = arrayOf(
      new DynamicModel({
        status: '',
        n: 0,
      }),
    )
    e.app
      .db()
      .newQuery(
        'SELECT authorization_status AS status, COUNT(*) AS n FROM imported_contacts GROUP BY authorization_status',
      )
      .all(rows)
    for (var i = 0; i < rows.length; i++) {
      var st = String(rows[i].status || '')
      before.total += Number(rows[i].n) || 0
      if (st === 'autorizado') before.autorizado = Number(rows[i].n) || 0
      if (st === 'pendente') before.pendente = Number(rows[i].n) || 0
      if (st === 'descadastrado') before.descadastrado = Number(rows[i].n) || 0
    }
  } catch (errCount) {
    throw new BadRequestError(
      'Não foi possível contar os contatos: ' +
        String((errCount && errCount.message) || errCount || ''),
    )
  }

  // Ativa em massa: SÓ quem está 'pendente' vira 'autorizado'. Quem já está
  // 'autorizado' fica como está (idempotente); 'descadastrado' é preservado.
  try {
    var res = e.app
      .db()
      .newQuery(
        "UPDATE imported_contacts SET authorization_status = {:status}, updated = {:now} WHERE authorization_status = 'pendente'",
      )
      .bind({
        status: 'autorizado',
        now: new Date().toISOString().replace('T', ' ').slice(0, 19) + 'Z',
      })
      .execute()
    var changed = Number(res.rowsAffected()) || 0
    // Conferência pós-update (mesma técnica de leitura da contagem): quantos
    // continuam 'pendente' — deve ser 0 quando havia algo a ativar.
    // JSVM: .one() preenche UM DynamicModel (não um slice).
    var post = new DynamicModel({
      n: 0,
    })
    e.app
      .db()
      .newQuery(
        "SELECT COUNT(*) AS n FROM imported_contacts WHERE authorization_status = 'pendente'",
      )
      .one(post)
    if (Number(post.n) > 0 && before.pendente > 0) {
      throw new Error(
        'A atualização em massa não afetou todas as linhas esperadas (' +
          String(post.n) +
          ' seguiram como pendente).',
      )
    }
    return e.json(200, {
      total: before.total,
      activated: changed,
      already_authorized: before.autorizado,
      descadastrado: before.descadastrado,
    })
  } catch (errUpdate) {
    throw new BadRequestError(
      'Não foi possível ativar os contatos: ' +
        String((errUpdate && errUpdate.message) || errUpdate || ''),
    )
  }
})
