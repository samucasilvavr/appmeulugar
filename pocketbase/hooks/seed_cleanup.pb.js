// Seed de lançamento (dados de demonstração) — imóveis e demandas fictícios
// para a frente do site parecer movimentada quando a divulgação começar.
//
// ROTAS (exigem autenticação e profile = 'admin'):
//   POST /backend/v1/appmeulugar/admin/seed/cleanup
//        → apaga SOMENTE registros marcados is_seed = true:
//          favorites → presentations → chats → messages → properties →
//          interests → users seed. Nada de dados reais é tocado.
//   GET  /backend/v1/appmeulugar/admin/seed/stats
//        → contagem { properties, interests, users } para exibir no /admin.
//
// Runtime JSVM: TODA a lógica vive dentro de cada callback (sem require,
// sem funções top-level; findRecordsByFilter com destino sempre que a consulta
// retorna lista). A deleção é paginada (lotes de 100) para não estourar memória.
routerAdd(
  'POST',
  '/backend/v1/appmeulugar/admin/seed/cleanup',
  (e) => {
    if (!e.auth) {
      throw new UnauthorizedError('Faça login para acessar a administração.')
    }
    if (!e.hasSuperuserAuth() && e.auth.getString('profile') !== 'admin') {
      throw new ForbiddenError('Acesso restrito a administradores.')
    }

    const app = e.app
    const removed = {
      properties: 0,
      interests: 0,
      users: 0,
      presentations: 0,
      chats: 0,
      messages: 0,
      favorites: 0,
    }

    function deleteSeedBatch(collection, key) {
      var guard = 0
      var deletedInPass = 0
      do {
        deletedInPass = 0
        var rows = []
        try {
          rows = app.findRecordsByFilter(collection, 'is_seed = true', '-created', 100, 0)
        } catch (_) {
          break
        }
        for (var i = 0; i < rows.length; i++) {
          try {
            app.delete(rows[i])
            removed[key]++
            deletedInPass++
          } catch (_) {}
        }
        guard++
      } while (deletedInPass === 100 && guard < 200)
    }

    // Filhos primeiro (chats/mensagens/favoritos referenciam interests/properties).
    deleteSeedBatch('favorites', 'favorites')
    deleteSeedBatch('messages', 'messages')
    deleteSeedBatch('chats', 'chats')
    deleteSeedBatch('presentations', 'presentations')
    deleteSeedBatch('properties', 'properties')
    deleteSeedBatch('interests', 'interests')
    deleteSeedBatch('users', 'users')

    return e.json(200, { removed: removed })
  },
  (e) => {
    if (!e.auth) {
      throw new UnauthorizedError('Faça login para acessar a administração.')
    }
    if (!e.hasSuperuserAuth() && e.auth.getString('profile') !== 'admin') {
      throw new ForbiddenError('Acesso restrito a administradores.')
    }
    return e.next()
  },
)

routerAdd(
  'GET',
  '/backend/v1/appmeulugar/admin/seed/stats',
  (e) => {
    if (!e.auth) {
      throw new UnauthorizedError('Faça login para acessar a administração.')
    }
    if (!e.hasSuperuserAuth() && e.auth.getString('profile') !== 'admin') {
      throw new ForbiddenError('Acesso restrito a administradores.')
    }

    const app = e.app
    // A coleção inteira é varrida (lotes de 100) porque findRecordsByFilter não
    // expõe o total de uma consulta; seed tem no máximo algumas centenas de linhas.
    function countSeed(collection) {
      var total = 0
      var guard = 0
      var rows = []
      do {
        try {
          rows = app.findRecordsByFilter(collection, 'is_seed = true', '', 100, total)
        } catch (_) {
          break
        }
        total += rows.length
        guard++
      } while (rows.length === 100 && guard < 200)
      return total
    }

    return e.json(200, {
      properties: countSeed('properties'),
      interests: countSeed('interests'),
      users: countSeed('users'),
    })
  },
  (e) => {
    if (!e.auth) {
      throw new UnauthorizedError('Faça login para acessar a administração.')
    }
    if (!e.hasSuperuserAuth() && e.auth.getString('profile') !== 'admin') {
      throw new ForbiddenError('Acesso restrito a administradores.')
    }
    return e.next()
  },
)
