import {
  countConversationsByUserId,
  createConversation as createConversationRecord,
  findConversationByIdForUser,
  findConversationsByUserId,
  updateConversationActivity,
  updateGeneratedConversationTitle
} from '../DAO/conversation.dao.js';
import {
  countMessagesByConversationId,
  createMessage,
  findFirstUserMessageByConversationId,
  findMessagesByConversationId,
  findRecentMessagesByConversationId
} from '../DAO/message.dao.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { writeSseEvent } from '../utils/sse.js';
import { generateConversationTitle, streamGroqChat } from '../services/groqService.js';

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
 * Maps a message document to the public API shape.
 *
 * @param {import('../types/message.js').Message} message
 * @returns {import('../types/message.js').PublicMessage}
 */
function toPublicMessage(message) {
  return {
    id: message._id.toString(),
    conversationId: message.conversationId.toString(),
    role: message.role,
    content: message.content,
    ...(message.model ? { model: message.model } : {}),
    createdAt: message.createdAt,
    updatedAt: message.updatedAt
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

/**
 * Lists conversations owned by the authenticated user.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<import('express').Response>}
 * @type {import('express').RequestHandler}
 */
export const listConversations = asyncHandler(async (req, res) => {
  const userId = req.user?._id;

  if (!userId) {
    throw new AppError(401, 'Invalid credentials');
  }

  const limit = Number(req.query.limit ?? 50);
  const offset = Number(req.query.offset ?? 0);
  const [conversations, total] = await Promise.all([
    findConversationsByUserId(userId, { limit, offset }),
    countConversationsByUserId(userId)
  ]);

  return sendSuccess(res, 200, 'Conversations retrieved', {
    conversations: conversations.map(toPublicConversation),
    pagination: { limit, offset, total }
  });
});

/**
 * Generates and saves an AI title for an owned conversation that still has its default title.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<import('express').Response>}
 * @type {import('express').RequestHandler}
 */
export const generateConversationTitleForUser = asyncHandler(async (req, res) => {
  const { conversationId } = req.params;
  const userId = req.user._id;
  const conversation = await findConversationByIdForUser(conversationId, userId);

  if (!conversation) {
    throw new AppError(404, 'Conversation not found');
  }

  if (conversation.title !== 'New conversation') {
    return sendSuccess(res, 200, 'Conversation title retrieved', {
      title: conversation.title
    });
  }

  const firstUserMessage = await findFirstUserMessageByConversationId(conversationId);

  if (!firstUserMessage?.content) {
    throw new AppError(409, 'A conversation needs a user message before it can be titled.');
  }

  const title = await generateConversationTitle(firstUserMessage.content, new AbortController().signal);
  const updatedConversation = await updateGeneratedConversationTitle(
    conversationId,
    userId,
    title
  );

  if (updatedConversation) {
    return sendSuccess(res, 200, 'Conversation title generated', {
      title: updatedConversation.title
    });
  }

  const latestConversation = await findConversationByIdForUser(conversationId, userId);

  if (!latestConversation) {
    throw new AppError(404, 'Conversation not found');
  }

  return sendSuccess(res, 200, 'Conversation title retrieved', {
    title: latestConversation.title
  });
});

/**
 * Returns paginated message history for an owned conversation.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<import('express').Response>}
 * @throws {AppError} When the conversation is not owned by the user.
 * @type {import('express').RequestHandler}
 */
export const getConversationMessages = asyncHandler(async (req, res) => {
  const { conversationId } = req.params;
  const conversation = await findConversationByIdForUser(conversationId, req.user._id);

  if (!conversation) {
    throw new AppError(404, 'Conversation not found');
  }

  const limit = Number(req.query.limit ?? 50);
  const offset = Number(req.query.offset ?? 0);
  const [page, total] = await Promise.all([
    findMessagesByConversationId(conversationId, { limit, offset }),
    countMessagesByConversationId(conversationId)
  ]);

  return sendSuccess(res, 200, 'Messages retrieved', {
    conversationId,
    messages: page.messages.map(toPublicMessage),
    pagination: {
      limit,
      offset,
      total,
      hasMore: page.hasMore,
      nextOffset: page.nextOffset
    }
  });
});

/**
 * Persists a user message and streams the Groq response over SSE.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<void>}
 * @throws {AppError} When the conversation is missing or Groq is unavailable.
 * @type {import('express').RequestHandler}
 */
export const streamConversationMessage = asyncHandler(async (req, res) => {
  const { conversationId } = req.params;
  const content = req.body.content.trim();
  const userId = req.user._id;
  const conversation = await findConversationByIdForUser(conversationId, userId);

  if (!conversation) {
    throw new AppError(404, 'Conversation not found');
  }

  if (!env.GROQ_API_KEY) {
    throw new AppError(503, 'Groq is not configured. Set GROQ_API_KEY on the server.');
  }

  const previousMessageCount = await countMessagesByConversationId(conversationId);
  const userMessage = await createMessage({ conversationId, role: 'user', content });
  await updateConversationActivity(conversationId, userId, content);

  const recentMessages = await findRecentMessagesByConversationId(conversationId);
  const groqMessages = [
    {
      role: 'system',
      content: 'You are Downbot, a helpful AI assistant. Give clear, accurate, and concise answers.'
    },
    ...recentMessages.map(({ role, content: messageContent }) => ({
      role,
      content: messageContent
    }))
  ];
  const shouldGenerateTitle = conversation.title === 'New conversation';
  const titlePrompt = shouldGenerateTitle && previousMessageCount > 0
    ? (await findFirstUserMessageByConversationId(conversationId))?.content ?? content
    : content;
  const streamController = new AbortController();
  const titleController = new AbortController();
  let responseStarted = false;
  let titleTask = null;

  const abortOnDisconnect = () => {
    if (!res.writableEnded) {
      streamController.abort();
      titleController.abort();
    }
  };

  res.on('close', abortOnDisconnect);

  try {
    if (shouldGenerateTitle) {
      titleTask = generateConversationTitle(titlePrompt, titleController.signal).then(
        (title) => ({ title }),
        (error) => ({ error })
      );
    }

    res.status(200).set({
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no'
    });
    res.flushHeaders();
    responseStarted = true;

    await writeSseEvent(res, 'start', {
      conversationId,
      message: toPublicMessage(userMessage)
    });

    const assistantContent = await streamGroqChat(
      groqMessages,
      streamController.signal,
      (delta) => writeSseEvent(res, 'token', { delta })
    );

    if (!assistantContent.trim()) {
      throw new AppError(502, 'The AI provider returned an empty response.');
    }

    const assistantMessage = await createMessage({
      conversationId,
      role: 'assistant',
      content: assistantContent,
      model: env.GROQ_MODEL
    });
    await updateConversationActivity(conversationId, userId, assistantContent);
    await writeSseEvent(res, 'message', { message: toPublicMessage(assistantMessage) });

    if (titleTask) {
      const titleResult = await titleTask;

      if (titleResult.error) {
        if (!titleController.signal.aborted) {
          console.error('Groq conversation-title generation failed.', titleResult.error);
          await writeSseEvent(res, 'title_error', {
            message: 'The response completed, but the conversation title could not be generated.'
          });
        }
      } else {
        const updatedConversation = await updateGeneratedConversationTitle(
          conversationId,
          userId,
          titleResult.title
        );

        if (updatedConversation) {
          await writeSseEvent(res, 'conversation_title', {
            title: updatedConversation.title
          });
        }
      }
    }

    await writeSseEvent(res, 'done', { conversationId });
  } catch (error) {
    if (streamController.signal.aborted || res.destroyed) {
      titleController.abort();
      return;
    }

    if (!responseStarted) {
      throw error;
    }

    titleController.abort();

    if (!(error instanceof AppError)) {
      console.error('Conversation response streaming failed.', error);
    }

    await writeSseEvent(res, 'error', {
      message: error instanceof AppError ? error.message : 'The response stream failed.'
    });
  } finally {
    res.off('close', abortOnDisconnect);

    if (responseStarted && !res.writableEnded) {
      res.end();
    }
  }
});
