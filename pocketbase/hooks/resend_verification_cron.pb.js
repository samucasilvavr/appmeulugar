// Reenvio automático semanal do e-mail de confirmação para usuários não verificados.
//
// cronAdd('resend-unverified-users', '0 12 * * 1'): toda segunda-feira às 12:00 UTC
// (09:00 em Brasília). Envia o e-mail de verificação nativo do PocketBase a todo
// usuário com verified = false, EXCETO perfil 'admin' e registros is_seed = true.
// Cada envio/falha é registrado em notification_logs.
//
// Pausar/retomar: pelo painel de jobs agendados (sem mexer no código).
//
// Runtime JSVM: TODA a lógica vive DENTRO do callback (sem funções de topo).

cronAdd('resend-unverified-users', '0 12 * * 1', () => {
  const app = $app
  const logs = app.findCollectionByNameOrId('notification_logs')
  let total = 0
  let sent = 0
  let failed = 0
  let offset = 0
  let batch = []
  do {
    try {
      batch = app.findRecordsByFilter(
        'users',
        'verified = false && is_seed != true && profile != "admin"',
        '-created',
        200,
        offset,
      )
    } catch (_) {
      break
    }
    for (var i = 0; i < batch.length; i++) {
      const record = batch[i]
      total++
      let status = 'enviado'
      let details = 'Reenvio automático semanal'
      try {
        $mails.sendRecordVerification(app, record)
        sent++
      } catch (err) {
        status = 'falha'
        failed++
        details =
          'Falha no reenvio automático: ' +
          String((err && err.message) || err || 'erro desconhecido')
      }
      try {
        const log = new Record(logs)
        log.set('recipient_email', record.email())
        log.set('recipient_name', record.getString('name'))
        log.set(
          'recipient_type',
          record.getString('profile') === 'corretor' ? 'corretor' : 'interessado',
        )
        log.set('subject', 'Confirmação de e-mail')
        log.set('notification_type', 'geral')
        log.set('status', status)
        log.set('details', details)
        app.save(log)
      } catch (_) {}
    }
    offset += batch.length
  } while (batch.length === 200)

  console.log(
    '[resend-unverified-users] total=' + total + ' enviados=' + sent + ' falhas=' + failed,
  )
})
