// 0029 — validade de anúncios: campo expires_at (autodate-like, preenchido no
// hook onRecordCreate de properties) + expiração automática de anúncios reais.
//
// Regra do usuário: anúncio fica ativo por 15 dias; depois disso o job diário
// (expire_properties.pb.js) marca status = 'pausado' (não apaga o registro —
// o corretor reativa/renova pelo painel). Registros da seed de lançamento
// (is_seed = true) NUNCA expiram.
//
// O campo expires_at (date) guarda o prazo: criado = created + 15 dias;
// renovado = agora + 15 dias. O job diário expira quem passou do prazo.
// Idempotente: só altera a coleção se o campo ainda não existir.
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('properties')
    if (!col.fields.getByName('expires_at')) {
      col.fields.add(new DateField({ name: 'expires_at', required: false }))
      app.save(col)
    }

    // Backfill idempotente: todo imóvel real sem expires_at ganha prazo
    // (criado ou atualizado agora + 15 dias). Registros seed ficam sem prazo.
    const DAY_MS = 24 * 60 * 60 * 1000
    const now = new Date()
    let offset = 0
    let guard = 0
    let batch
    do {
      batch = app.findRecordsByFilter(
        'properties',
        'is_seed != true && expires_at = ""',
        '-created',
        200,
        offset,
      )
      for (const rec of batch) {
        const base = rec.getString('updated') || rec.getString('created')
        const baseDate = base ? new Date(base) : now
        const expires = new Date(baseDate.getTime() + 15 * DAY_MS)
        rec.set('expires_at', expires.toISOString())
        app.save(rec)
        offset++
      }
      guard++
    } while (batch.length === 200 && guard < 200)
  },
  (app) => {
    // down: devolve ao estado anterior (remove o campo). O histórico de
    // expirações aplicadas pelo job não é reversível — é um estado, não dado.
    try {
      const col = app.findCollectionByNameOrId('properties')
      if (col.fields.getByName('expires_at')) {
        col.fields.removeByName('expires_at')
        app.save(col)
      }
    } catch (_) {}
  },
)
