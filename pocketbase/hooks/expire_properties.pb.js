// Validade de anúncios (15 dias) — três peças:
//
// 1. onRecordCreate('properties'): preenche expires_at = agora + 15 dias
//    (registros seed NÃO recebem prazo — nunca expiram).
// 2. cronAdd('expire-properties'): roda diariamente às 03:00 e marca como
//    'pausado' todo imóvel ativo com expires_at vencido. NÃO apaga registro:
//    o corretor reativa/renova pelo painel (que redefine expires_at).
// 3. onRecordUpdate('properties'): quando o corretor reativa/renova, o prazo
//    é recalculado (agora + 15 dias).
//
// Runtime JSVM: TODA a lógica vive dentro de cada callback (sem require, sem
// funções top-level nem constantes globais; findRecordsByFilter com destino e
// params de filtro).

onRecordCreate((e) => {
  const EXPIRE_DAYS = 15
  const record = e.record
  const isSeed = record.getBool('is_seed')
  if (!isSeed) {
    const expires = new Date(Date.now() + EXPIRE_DAYS * 24 * 60 * 60 * 1000)
    record.set('expires_at', expires.toISOString())
  }
  e.next()
}, 'properties')

onRecordUpdate((e) => {
  const EXPIRE_DAYS = 15
  const record = e.record
  // Reativação/renovação: anúncio volta a ficar ativo → novo prazo de 15 dias.
  const statusChanged = record.getString('status') !== record.original().getString('status')
  if (!record.getBool('is_seed') && statusChanged && record.getString('status') === 'ativo') {
    const expires = new Date(Date.now() + EXPIRE_DAYS * 24 * 60 * 60 * 1000)
    record.set('expires_at', expires.toISOString())
  }
  e.next()
}, 'properties')

cronAdd('expire-properties', '0 3 * * *', () => {
  const app = $app
  const EXPIRE_DAYS = 15
  const now = new Date().toISOString()
  let expired = 0
  let offset = 0
  let guard = 0
  let batch = []
  do {
    try {
      batch = app.findRecordsByFilter(
        'properties',
        'status = "ativo" && is_seed != true && expires_at != "" && expires_at < {:now}',
        '-created',
        200,
        offset,
        { now: now },
      )
    } catch (_) {
      break
    }
    for (var i = 0; i < batch.length; i++) {
      try {
        batch[i].set('status', 'pausado')
        app.save(batch[i])
        expired++
        offset++
      } catch (_) {}
    }
    guard++
  } while (batch.length === 200 && guard < 200)

  if (expired > 0) {
    console.log('[expire-properties] anúncios expirados hoje: ' + expired)
  }
})
