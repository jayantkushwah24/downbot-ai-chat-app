/**
 * @typedef {{
 *   _id: import('mongoose').Types.ObjectId,
 *   userId: import('mongoose').Types.ObjectId,
 *   title: string,
 *   lastMessage: string,
 *   createdAt: Date,
 *   lastUpdate: Date
 * }} Conversation
 */

/**
 * @typedef {{ userId: import('mongoose').Types.ObjectId, title?: string }} CreateConversationInput
 */

/**
 * @typedef {{
 *   id: string,
 *   title: string,
 *   lastMessage: string,
 *   createdAt: Date,
 *   lastUpdate: Date
 * }} PublicConversation
 */

/**
 * @typedef {{ conversations: import('./conversation.js').Conversation[], total: number }} ConversationPage
 */
