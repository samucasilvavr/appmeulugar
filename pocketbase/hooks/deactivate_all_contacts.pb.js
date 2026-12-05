// DESATIVAR TODOS os contatos importados de uma vez — rota de ADMIN.
//
// O admin tem ~1.700+ contatos na lista; desativar um a um pela UI não funciona.
// Esta rota muda TODOS os contatos importados (exceto os já 'descadastrado',
// que continuam valendo o pedido de descadastro LGPD) para authorization_status
// = 'pendente' — o mesmo estado que a alternância individual usa. Assim eles
// param de receber os e-mails do aviso geral sem match (o hook de interesses só
// lista contatos com authorization_status = 'autorizado').
//
// Atualização em massa via SQL direto (1 comando, sem loop de records) — a
// runtime é JSVM/goja e o volume não caberia em N saves pela API de records.
//
// Runtime JSVM: toda a lógica vive dentro do callback (sem require, sem
// referências a declarações de topo — veja memória do projeto).
routerAdd('POST', '/backend/v1/appmeulugar/admin/contacts/deactivate-all', (e) => {
  if (!e.auth) {
    throw new UnauthorizedError('Faça login para acessar a gestão de contatos.')
  }
  if (!e.hasSuperuserAuth() && e.auth.getString('profile') !== 'admin') {
    throw new ForbiddenError('Acesso restrito a administradores.')
  }

  // Contagem ANTES (para o retorno): total e quantos já estavam pendentes.
  var before = { total: 0, autorizado: 0, pendente: 0, descadastrado: 0 }
  try {
    var rows = e.app
      .db()
      .newQuery(
        'SELECT authorization_status AS status, COUNT(*) AS n FROM imported_contacts GROUP BY authorization_status',
      )
      .all()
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

  // Desativa em massa: tudo que NÃO é 'descadastrado' vira 'pendente'.
  // O descadastrado (opt-out LGPD) é preservado — o contato pediu para sair.
  try {
    var res = e.app
      .db()
      .newQuery(
        "UPDATE imported_contacts SET authorization_status = {:status}, updated = {:now} WHERE authorization_status != 'descadastrado'",
      )
      .bind({
        status: 'pendente',
        now: new Date().toISOString().replace('T', ' ').slice(0, 19) + 'Z',
      })
      .execute()
    var changed = Number(res.rowsAffected()) || 0
    return e.json(200, {
      total: before.total,
      deactivated: changed,
      already_pending: Math.max(before.pendente, 0),
      descadastrado: before.descadastrado,
    })
  } catch (errUpdate) {
    throw new BadRequestError(
      'Não foi possível desativar os contatos: ' +
        String((errUpdate && errUpdate.message) || errUpdate || ''),
    )
  }
})
