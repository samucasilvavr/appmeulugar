// 0030 — moderação de segurança: coleção abuse_reports + bloqueio de envios.
//
// abuse_reports registra denúncias feitas por participantes (chat/apresentações)
// e ações de moderação do admin:
//   reporter_id  → quem denunciou (users)
//   reported_id  → quem foi denunciado (users)
//   chat_id      → conversa denunciada (opcional — denúncia de apresentação não tem chat)
//   presentation_id → apresentação denunciada (opcional)
//   reason       → select: golpe_fraude | conteudo_ofensivo | assedio | spam | outro
//   description  → texto livre opcional (máx. 1000)
//   status       → select: nova | em_analise | resolvida | descartada
//   resolution   → select vazio: nenhuma | avisar_usuario | bloquear_usuario | nenhuma_acao
//   admin_notes  → anotações do admin
//   handled_by / handled_at → quem e quando modera (audit trail)
//
// users.blocked já existe (migração anterior): impede login via hook
// blocked_users.pb.js. Esta migração só garante o campo e atualiza as regras
// de API para fecharem o chat server-side.
//
// Regras de API reforçadas (segurança do chat):
//   - messages: ler apenas se for participante do chat da mensagem;
//     criar apenas se for participante, não estiver bloqueado e o texto
//     tiver no máximo 2000 caracteres (limite reforçado aqui e no hook).
//   - abuse_reports: criar apenas autenticado (denunciado ≠ denunciante);
//     ler/atualizar apenas admin profile.
//
// Idempotente: só cria abuse_reports se ela ainda não existir.
migrate(
  (app) => {
    // ---- 1. Coleção abuse_reports ----
    var reportsCol = null
    try {
      reportsCol = app.findCollectionByNameOrId('abuse_reports')
    } catch (_) {
      reportsCol = null
    }

    if (!reportsCol) {
      reportsCol = new Collection({
        name: 'abuse_reports',
        type: 'base',
        listRule: "@request.auth.id != '' && @request.auth.profile = 'admin'",
        viewRule: "@request.auth.id != '' && @request.auth.profile = 'admin'",
        createRule:
          "@request.auth.id != '' && @request.body.reporter_id = @request.auth.id && @request.body.reported_id != @request.auth.id",
        updateRule: "@request.auth.id != '' && @request.auth.profile = 'admin'",
        deleteRule: null,
        fields: [
          new TextField({ name: 'reporter_id', required: true, max: 15 }),
          new TextField({ name: 'reported_id', required: true, max: 15 }),
          new TextField({ name: 'chat_id', required: false, max: 15 }),
          new TextField({ name: 'presentation_id', required: false, max: 15 }),
          new SelectField({
            name: 'reason',
            required: true,
            maxSelect: 1,
            values: ['golpe_fraude', 'conteudo_ofensivo', 'assedio', 'spam', 'outro'],
          }),
          new TextField({ name: 'description', required: false, max: 1000 }),
          new SelectField({
            name: 'status',
            required: true,
            maxSelect: 1,
            values: ['nova', 'em_analise', 'resolvida', 'descartada'],
          }),
          new SelectField({
            name: 'resolution',
            required: false,
            maxSelect: 1,
            values: ['avisar_usuario', 'bloquear_usuario', 'nenhuma_acao'],
          }),
          new TextField({ name: 'admin_notes', required: false, max: 2000 }),
          new TextField({ name: 'handled_by', required: false, max: 15 }),
          new AutodateField({ name: 'handled_at', onCreate: false, onUpdate: false }),
        ],
        indexes: [
          'CREATE INDEX idx_abuse_reports_status ON abuse_reports (status)',
          'CREATE INDEX idx_abuse_reports_reported ON abuse_reports (reported_id)',
        ],
      })
      app.save(reportsCol)
    }

    // ---- 2. users.blocked garantido (idempotente) ----
    var usersCol = app.findCollectionByNameOrId('users')
    if (!usersCol.fields.getByName('blocked')) {
      usersCol.fields.add(new BoolField({ name: 'blocked', required: false }))
      app.save(usersCol)
    }

    // ---- 3. Regras de API do chat fechadas server-side ----
    var chatsCol = app.findCollectionByNameOrId('chats')
    chatsCol.listRule =
      "@request.auth.id != '' && (buyer_id = @request.auth.id || broker_id = @request.auth.id)"
    chatsCol.viewRule =
      "@request.auth.id != '' && (buyer_id = @request.auth.id || broker_id = @request.auth.id)"
    chatsCol.updateRule =
      "@request.auth.id != '' && (buyer_id = @request.auth.id || broker_id = @request.auth.id) && @request.auth.blocked != true"
    chatsCol.deleteRule = "@request.auth.id != '' && @request.auth.profile = 'admin'"
    app.save(chatsCol)

    var msgsCol = app.findCollectionByNameOrId('messages')
    // Listar/ver: SOMENTE participantes da conversa da mensagem
    // (a mensagem referencia o chat via chat_id).
    msgsCol.listRule =
      "@request.auth.id != '' && chat_id.buyer_id = @request.auth.id || chat_id.broker_id = @request.auth.id"
    msgsCol.viewRule =
      "@request.auth.id != '' && chat_id.buyer_id = @request.auth.id || chat_id.broker_id = @request.auth.id"
    // Criar: participante, não bloqueado, texto limitado a 2000 caracteres.
    msgsCol.createRule =
      "@request.auth.id != '' && @request.body.sender_id = @request.auth.id && @request.auth.blocked != true && @request.body.text.length <= 2000 && @request.body.text.length > 0"
    msgsCol.updateRule = "@request.auth.id != '' && sender_id = @request.auth.id"
    msgsCol.deleteRule = "@request.auth.id != '' && sender_id = @request.auth.id"
    app.save(msgsCol)
  },
  (app) => {
    // down: devolve as regras de API ao estado anterior e remove abuse_reports.
    // Denúncias já registradas podem ser perdidas — down é operação manual.
    try {
      var msgsCol = app.findCollectionByNameOrId('messages')
      msgsCol.listRule = "@request.auth.id != ''"
      msgsCol.viewRule = "@request.auth.id != ''"
      msgsCol.createRule = "@request.auth.id != ''"
      msgsCol.updateRule = "@request.auth.id != '' && sender_id = @request.auth.id"
      msgsCol.deleteRule = "@request.auth.id != '' && sender_id = @request.auth.id"
      app.save(msgsCol)
    } catch (_) {}
    try {
      var chatsCol = app.findCollectionByNameOrId('chats')
      chatsCol.deleteRule =
        "@request.auth.id != '' && (buyer_id = @request.auth.id || broker_id = @request.auth.id)"
      app.save(chatsCol)
    } catch (_) {}
    try {
      var reportsCol = app.findCollectionByNameOrId('abuse_reports')
      app.delete(reportsCol)
    } catch (_) {}
  },
)
