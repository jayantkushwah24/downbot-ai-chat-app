import { ConversationModel } from '../models/conversation.model.js';

/**
 * Creates a conversation owned by the authenticated user.
 *
 * @param {import('../types/conversation.js').CreateConversationInput} conversationData
 * @returns {Promise<import('../types/conversation.js').Conversation>}
 * @throws {Error} When MongoDB rejects the insert.
 */
export async function createConversation(conversationData) {
  return ConversationModel.create(conversationData);
}
