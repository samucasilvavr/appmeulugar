// Denúncias de abuso (abuse_reports) — validação no servidor.
//
// Ao criar uma denúncia:
//   - reporter_id é SEMPRE o usuário autenticado (nunca confia no cliente);
//   - não é possível denunciar a si mesmo;
//   - se a denúncia informar chat_id, o denunciante precisa ser participante
//     daquela conversa e o denunciado é resolvido no servidor (o outro
//     participante — o cliente nunca escolhe quem denuncia);
//   - se informar presentation_id, o denunciante precisa ser o dono da
//     demanda (interest_owner_id) ou o corretor da apresentação;
//   - status nasce sempre 'nova'.
//
// Regras JSVM: TODA a lógica vive DENTRO do callback (sem require, sem
// funções top-level). Nenhum e-mail é disparado aqui (seed silenciosa e
// privacidade: denúncia é confidencial entre denunciante e moderação).
onRecordCreate((e) => {
  var record = e.record
  var app = e.app

  var authId = ''
  try {
    var info = e.requestInfo()
    if (info && info.auth) authId = info.auth.id
  } catch (_) {}

  if (!authId) {
    throw new UnauthorizedError('Faça login para registrar uma denúncia.')
  }

  // O denunciante é sempre o usuário autenticado.
  record.set('reporter_id', authId)

  // Não é possível denunciar a si mesmo.
  if (record.getString('reported_id') === authId) {
    throw new BadRequestError('Você não pode denunciar a si mesmo.')
  }

  // Resolução do denunciado a partir do contexto (chat ou apresentação).
  var chatId = record.getString('chat_id')
  var presentationId = record.getString('presentation_id')
  var reportedId = record.getString('reported_id')

  if (chatId) {
    var chat = null
    try {
      chat = app.findRecordById('chats', chatId)
    } catch (_) {}
    if (!chat) {
      throw new BadRequestError('Conversa não encontrada.')
    }
    var buyer = chat.getString('buyer_id')
    var broker = chat.getString('broker_id')
    if (authId !== buyer && authId !== broker) {
      throw new ForbiddenError('Somente participantes da conversa podem denunciá-la.')
    }
    // O denunciado é o OUTRO participante (servidor decide, não o cliente).
    reportedId = authId === buyer ? broker : buyer
    record.set('reported_id', reportedId)
    record.set('presentation_id', chat.getString('presentation_id') || presentationId)
  } else if (presentationId) {
    var pres = null
    try {
      pres = app.findRecordById('presentations', presentationId)
    } catch (_) {}
    if (!pres) {
      throw new BadRequestError('Apresentação não encontrada.')
    }
    var owner = pres.getString('interest_owner_id')
    var presBroker = pres.getString('broker_id')
    if (authId !== owner && authId !== presBroker) {
      throw new ForbiddenError('Somente quem participou da apresentação pode denunciá-la.')
    }
    reportedId = authId === presBroker ? owner || presBroker : presBroker
    if (!reportedId) {
      throw new BadRequestError('Não foi possível identificar o denunciado nesta apresentação.')
    }
    record.set('reported_id', reportedId)
  }

  if (!record.getString('reported_id')) {
    throw new BadRequestError('Não foi possível identificar o denunciado.')
  }

  // Status inicial é sempre 'nova' (o cliente não escolhe).
  record.set('status', 'nova')

  e.next()
}, 'abuse_reports')
