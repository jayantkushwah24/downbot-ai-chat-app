/**
 * @typedef {{
 *   _id: import('mongoose').Types.ObjectId,
 *   conversationId: import('mongoose').Types.ObjectId,
 *   role: 'system'|'user'|'assistant',
 *   content: string,
 *   model?: string,
 *   createdAt: Date,
 *   updatedAt: Date
 * }} Message
 */

/**
 * @typedef {{
 *   id: string,
 *   conversationId: string,
 *   role: 'system'|'user'|'assistant',
 *   content: string,
 *   model?: string,
 *   createdAt: Date,
 *   updatedAt: Date
 * }} PublicMessage
 */
