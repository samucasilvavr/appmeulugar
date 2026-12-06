// 0026 — adiciona is_seed (bool, default false) a users, properties e interests.
//
// Flag que marca registros de demonstração da seed de lançamento:
//  - permite a limpeza em massa no /admin (rota /admin/seed/cleanup);
//  - é checada pelos hooks de notificação para NUNCA disparar e-mail para
//    registros de demonstração (critério do usuário: seed silenciosa).
// PRECISA existir ANTES da migração 0027 (dados de demonstração), que filtra
// por is_seed.
// Idempotente: só altera a coleção se o campo ainda não existir.
migrate(
  (app) => {
    const collections = ['users', 'properties', 'interests']
    for (const name of collections) {
      const col = app.findCollectionByNameOrId(name)
      if (col.fields.getByName('is_seed')) {
        continue // já aplicado — no-op
      }
      col.fields.add(new BoolField({ name: 'is_seed', required: false }))
      app.save(col)
    }
  },
  (app) => {
    // down: remove a flag (só se existir).
    const collections = ['users', 'properties', 'interests']
    for (const name of collections) {
      try {
        const col = app.findCollectionByNameOrId(name)
        if (col.fields.getByName('is_seed')) {
          col.fields.removeByName('is_seed')
          app.save(col)
        }
      } catch (_) {}
    }
  },
)
