// Exclusão de conta pelo próprio usuário (LGPD).
//
// Chama a rota autenticada /backend/v1/appmeulugar/account/delete
// (pocketbase/hooks/delete_user.pb.js) enviando a senha atual. O backend:
//  - recusa admin;
//  - anonimiza denúncias (reporter/reporter);
//  - apaga interests, properties, presentations, chats/messages, favorites;
//  - apaga o auth record (login deixa de funcionar).
import pb from '@/lib/pocketbase/client'
import { getErrorMessage } from '@/lib/pocketbase/errors'

export interface DeleteAccountResult {
  deleted: boolean
  message: string
}

export async function deleteOwnAccount(
  password: string,
  reason?: string,
): Promise<DeleteAccountResult> {
  try {
    const res = await pb.send<DeleteAccountResult>('/backend/v1/appmeulugar/account/delete', {
      method: 'POST',
      body: { password, reason: reason || '' },
    })
    return { deleted: !!res.deleted, message: res.message || 'Conta excluída com sucesso.' }
  } catch (err) {
    throw new Error(getErrorMessage(err))
  }
}
