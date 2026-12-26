import { createConversation as createConversationRecord } from '../DAO/conversation.dao.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';

/**
 * Maps a conversation document to the public API shape.
 *
 * @param {import('../types/conversation.js').Conversation} conversation
 * @returns {import('../types/conversation.js').PublicConversation}
 */
function toPublicConversation(conversation) {
  return {
    id: conversation._id.toString(),
    title: conversation.title,
    lastMessage: conversation.lastMessage,
    createdAt: conversation.createdAt,
    lastUpdate: conversation.lastUpdate
  };
}

/**
 * Creates a conversation for the authenticated user.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<import('express').Response>}
 * @throws {AppError} When the access token is missing or invalid.
 * @type {import('express').RequestHandler}
 */
export const createConversation = asyncHandler(async (req, res) => {
  if (!req.user?._id) {
    throw new AppError(401, 'Invalid credentials');
  }

  const conversation = await createConversationRecord({
    userId: req.user._id,
    title: req.body?.title
  });

  return sendSuccess(
    res,
    201,
    'Conversation created',
    { conversation: toPublicConversation(conversation) }
  );
});
