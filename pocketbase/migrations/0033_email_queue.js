// 0033 — Coleção email_queue: fila de envio de e-mails de notificação.
//
// Substitui o disparo síncrono do hook de interesses (onRecordAfterCreateSuccess)
// por enfileiramento: o hook de criação apenas grava itens aqui, e o cron
// process_email_queue.pb.js envia em lotes, respeitando o limite horário do
// provedor. Nenhum e-mail fica preso: itens processados são removidos da fila.
//
// Campos:
//   - recipient_email / recipient_name / recipient_type: destinatário
//   - notification_type: 'match_demanda' | 'geral' (mesmos tipos de notification_logs)
//   - interest_id: demanda que originou o aviso (texto, p/ deduplicação e log)
//   - state: estado da demanda, para o e-mail geral renderizar o template
//   - status: 'pendente' | 'processando' | 'falha' | 'cancelado'
//   - attempts / last_error: controle de tentativas
//   - queued_at: quando entrou na fila (ordenação do lote)
//
// Regras: NENHUMA leitura/escrita pela API pública — só o servidor (hooks, que
// rodam com privilégio de superusuário) acessa. Todas travadas em null.
migrate(
  (app) => {
    const collection = new Collection({
      name: 'email_queue',
      type: 'base',
      listRule: null,
      viewRule: null,
      createRule: null,
      updateRule: null,
      deleteRule: null,
      fields: [
        { name: 'recipient_email', type: 'email', required: true },
        { name: 'recipient_name', type: 'text', max: 200 },
        {
          name: 'recipient_type',
          type: 'select',
          values: ['corretor', 'contato_importado'],
          maxSelect: 1,
          required: true,
        },
        {
          name: 'notification_type',
          type: 'select',
          values: ['match_demanda', 'geral'],
          maxSelect: 1,
          required: true,
        },
        { name: 'interest_id', type: 'text', max: 30, required: true },
        { name: 'state', type: 'text', max: 2 },
        {
          name: 'status',
          type: 'select',
          values: ['pendente', 'processando', 'falha', 'cancelado'],
          maxSelect: 1,
        },
        { name: 'attempts', type: 'number', onlyInt: true, min: 0 },
        { name: 'last_error', type: 'text', max: 500 },
        { name: 'queued_at', type: 'date' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_email_queue_status_queued ON email_queue (status, queued_at)',
        'CREATE INDEX idx_email_queue_interest ON email_queue (interest_id)',
      ],
    })
    app.save(collection)
  },
  (app) => {
    try {
      const collection = app.findCollectionByNameOrId('email_queue')
      app.delete(collection)
    } catch (_) {}
  },
)
