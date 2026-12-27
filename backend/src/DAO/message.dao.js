import { MessageModel } from '../models/message.model.js';

/**
 * Persists one conversation message.
 *
 * @param {{conversationId: string|import('mongoose').Types.ObjectId, role: 'system'|'user'|'assistant', content: string, model?: string}} messageData
 * @returns {Promise<import('../types/message.js').Message>}
 * @throws {Error} When MongoDB rejects the insert.
 */
export async function createMessage(messageData) {
  return MessageModel.create(messageData);
}

/**
 * Counts messages in a conversation.
 *
 * @param {string|import('mongoose').Types.ObjectId} conversationId
 * @returns {Promise<number>}
 * @throws {Error} When MongoDB rejects the count.
 */
export async function countMessagesByConversationId(conversationId) {
  return MessageModel.countDocuments({ conversationId }).exec();
}

/**
 * Loads the first user message to use as the conversation-title prompt.
 *
 * @param {string|import('mongoose').Types.ObjectId} conversationId
 * @returns {Promise<{content: string}|null>}
 * @throws {Error} When MongoDB rejects the query.
 */
export async function findFirstUserMessageByConversationId(conversationId) {
  return MessageModel.findOne({ conversationId, role: 'user' })
    .sort({ createdAt: 1, _id: 1 })
    .select({ content: 1 })
    .lean()
    .exec();
}

/**
 * Loads the latest messages in chronological order for model context.
 *
 * @param {string|import('mongoose').Types.ObjectId} conversationId
 * @param {number} [limit=40]
 * @returns {Promise<import('../types/message.js').Message[]>}
 * @throws {Error} When MongoDB rejects the query.
 */
export async function findRecentMessagesByConversationId(conversationId, limit = 40) {
  const messages = await MessageModel.find({ conversationId })
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit)
    .lean()
    .exec();

  return messages.reverse();
}

/**
 * Loads a paginated message-history slice, newest page first.
 *
 * @param {string|import('mongoose').Types.ObjectId} conversationId
 * @param {{limit?: number, offset?: number}} [pagination]
 * @returns {Promise<{messages: import('../types/message.js').Message[], hasMore: boolean, nextOffset: number|null}>}
 * @throws {Error} When MongoDB rejects the query.
 */
export async function findMessagesByConversationId(conversationId, { limit = 50, offset = 0 } = {}) {
  const messages = await MessageModel.find({ conversationId })
    .sort({ createdAt: -1, _id: -1 })
    .skip(offset)
    .limit(limit + 1)
    .lean()
    .exec();
  const hasMore = messages.length > limit;
  const page = messages.slice(0, limit).reverse();

  return {
    messages: page,
    hasMore,
    nextOffset: hasMore ? offset + limit : null
  };
}
