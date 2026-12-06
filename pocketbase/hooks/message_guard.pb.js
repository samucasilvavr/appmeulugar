// Validação server-side de mensagens do chat (segurança):
//
//   1. Somente PARTICIPANTES da conversa podem enviar mensagem.
//   2. Usuário BLOQUEADO (users.blocked = true) não envia mensagem.
//   3. Limite de tamanho: 2000 caracteres.
//   4. Proteção anti-flood: mínimo de 5 segundos entre mensagens do mesmo
//      remetente na mesma conversa (controle via last_message_time do chat).
//
// Também atualiza last_message/last_message_time do chat (comportamento que
// antes só existia no cliente — agora é o servidor que mantém o resumo).
//
// Regras JSVM: TODA a lógica e TODOS os valores vivem DENTRO do callback — o
// PocketBase executa callbacks numa VM separada e constantes/funções top-level
// NÃO são visíveis dentro deles. Erros viram BadRequestError/ForbiddenError
// com mensagem clara em português para o toast do usuário.
onRecordCreate((e) => {
  var record = e.record
  var app = e.app

  var authId = ''
  try {
    var info = e.requestInfo()
    if (info && info.auth) authId = info.auth.id
  } catch (_) {}

  var senderId = record.getString('sender_id')
  var chatId = record.getString('chat_id')
  var text = String(record.getString('text') || '').trim()

  var MESSAGE_MAX_LENGTH = 2000
  var FLOOD_INTERVAL_MS = 5000

  // 1. Quem envia é sempre o usuário autenticado (nunca confia no cliente).
  if (!authId || senderId !== authId) {
    throw new ForbiddenError('Você só pode enviar mensagens em seu próprio nome.')
  }

  // 2. Usuário bloqueado não envia mensagem.
  var sender = null
  try {
    sender = app.findRecordById('users', authId)
  } catch (_) {}
  if (sender && sender.getBool('blocked')) {
    throw new ForbiddenError(
      'Sua conta está bloqueada pela moderação. Entre em contato com contato@appmeulugar.com.br.',
    )
  }

  // 3. A conversa existe e o remetente é participante dela.
  var chat = null
  try {
    chat = app.findRecordById('chats', chatId)
  } catch (_) {}
  if (!chat) {
    throw new BadRequestError('Conversa não encontrada.')
  }
  var isParticipant =
    chat.getString('buyer_id') === authId || chat.getString('broker_id') === authId
  if (!isParticipant) {
    throw new ForbiddenError('Somente participantes da conversa podem enviar mensagens.')
  }

  // 4. Limite de tamanho (reforço server-side da regra de API).
  if (!text) {
    throw new BadRequestError('A mensagem não pode ficar vazia.')
  }
  if (text.length > MESSAGE_MAX_LENGTH) {
    throw new BadRequestError(
      'A mensagem excede o limite de ' + MESSAGE_MAX_LENGTH + ' caracteres.',
    )
  }

  // 5. Anti-flood: mínimo de 5 segundos entre mensagens nesta conversa
  //    (base: last_message_time do chat, atualizado pelo próprio guard).
  var lastTime = String(chat.getString('last_message_time') || '')
  if (lastTime) {
    var last = new Date(lastTime).getTime()
    if (last > 0 && Date.now() - last < FLOOD_INTERVAL_MS) {
      throw new BadRequestError('Aguarde alguns segundos antes de enviar outra mensagem.')
    }
  }

  // Ok: normaliza o texto e mantém o resumo da conversa no servidor.
  record.set('text', text)
  record.set('is_read', false)
  chat.set('last_message', text.length > 120 ? text.substring(0, 120) : text)
  chat.set('last_message_time', new Date().toISOString())
  app.save(chat)

  e.next()
}, 'messages')
