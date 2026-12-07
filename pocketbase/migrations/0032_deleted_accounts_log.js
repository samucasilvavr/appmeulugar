// 0032 — Coleção deleted_accounts_log: histórico LGPD de exclusões voluntárias.
//
// Gravada pelo hook delete_user.pb.js a cada exclusão de conta feita pelo
// próprio usuário. NÃO guarda e-mail, telefone nem nome completo — apenas o
// mínimo para o admin saber que alguém se excluiu e quando:
//   - profile: interessado | corretor
//   - state / city: localização de cadastro, se informada
//   - reason: motivo informado pelo usuário na exclusão (opcional)
//   - display_name: nome ANONIMIZADO (primeiro nome + inicial), ou vazio
//   - excluded_at: data/hora da exclusão
//
// Regras: superusuário/admin leem e apagam (limpeza); ninguém cria/edita
// pela API — só o hook (privilégio de superusuário interno) escreve.
migrate(
  (app) => {
    const collection = new Collection({
      name: 'deleted_accounts_log',
      type: 'base',
      listRule: "@request.auth.profile = 'admin'",
      viewRule: "@request.auth.profile = 'admin'",
      createRule: null,
      updateRule: null,
      deleteRule: "@request.auth.profile = 'admin'",
      fields: [
        { name: 'profile', type: 'select', values: ['interessado', 'corretor'], maxSelect: 1 },
        { name: 'state', type: 'text', max: 2 },
        { name: 'city', type: 'text', max: 120 },
        { name: 'reason', type: 'text', max: 1000 },
        { name: 'display_name', type: 'text', max: 80 },
        { name: 'excluded_at', type: 'date' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_deleted_accounts_excluded ON deleted_accounts_log (excluded_at DESC)',
      ],
    })
    app.save(collection)
  },
  (app) => {
    try {
      const collection = app.findCollectionByNameOrId('deleted_accounts_log')
      app.delete(collection)
    } catch (_) {}
  },
)
