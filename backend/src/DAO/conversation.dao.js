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

/**
 * Lists a user's conversations, ordered from most recently updated.
 *
 * @param {import('mongoose').Types.ObjectId|string} userId
 * @param {{limit?: number, offset?: number}} [pagination]
 * @returns {Promise<import('../types/conversation.js').Conversation[]>}
 * @throws {Error} When MongoDB rejects the query.
 */
export async function findConversationsByUserId(userId, { limit = 50, offset = 0 } = {}) {
  return ConversationModel.find({ userId })
    .sort({ lastUpdate: -1, _id: -1 })
    .skip(offset)
    .limit(limit)
    .lean()
    .exec();
}

/**
 * Counts conversations owned by a user.
 *
 * @param {import('mongoose').Types.ObjectId|string} userId
 * @returns {Promise<number>}
 * @throws {Error} When MongoDB rejects the count.
 */
export async function countConversationsByUserId(userId) {
  return ConversationModel.countDocuments({ userId }).exec();
}

/**
 * Finds a conversation only when it belongs to the requesting user.
 *
 * @param {string|import('mongoose').Types.ObjectId} conversationId
 * @param {string|import('mongoose').Types.ObjectId} userId
 * @returns {Promise<import('../types/conversation.js').Conversation|null>}
 * @throws {Error} When MongoDB rejects the query.
 */
export async function findConversationByIdForUser(conversationId, userId) {
  return ConversationModel.findOne({ _id: conversationId, userId }).exec();
}

/**
 * Updates the visible latest-message preview for an owned conversation.
 *
 * @param {string|import('mongoose').Types.ObjectId} conversationId
 * @param {string|import('mongoose').Types.ObjectId} userId
 * @param {string} lastMessage
 * @returns {Promise<import('../types/conversation.js').Conversation|null>}
 * @throws {Error} When MongoDB rejects the update.
 */
export async function updateConversationActivity(conversationId, userId, lastMessage) {
  return ConversationModel.findOneAndUpdate(
    { _id: conversationId, userId },
    { $set: { lastMessage } },
    { returnDocument: 'after', runValidators: true }
  ).exec();
}

/**
 * Sets an automatically generated title without overwriting a custom title.
 *
 * @param {string|import('mongoose').Types.ObjectId} conversationId
 * @param {string|import('mongoose').Types.ObjectId} userId
 * @param {string} title
 * @returns {Promise<import('../types/conversation.js').Conversation|null>}
 * @throws {Error} When MongoDB rejects the update.
 */
export async function updateGeneratedConversationTitle(conversationId, userId, title) {
  return ConversationModel.findOneAndUpdate(
    { _id: conversationId, userId, title: 'New conversation' },
    { $set: { title } },
    { returnDocument: 'after', runValidators: true }
  ).exec();
}
