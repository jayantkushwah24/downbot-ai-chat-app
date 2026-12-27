import { Router } from 'express';
import {
  createConversation,
  generateConversationTitleForUser,
  getConversationMessages,
  listConversations,
  streamConversationMessage
} from '../controller/conversation.controller.js';
import { authMiddleware } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  createConversationValidator,
  generateConversationTitleValidator,
  getMessagesValidator,
  listConversationsValidator,
  streamMessageValidator
} from '../validators/conversation.validator.js';

/** @type {import('express').Router} */
const router = Router();

router.get('/', authMiddleware, listConversationsValidator, validate, listConversations);
router.post('/', authMiddleware, createConversationValidator, validate, createConversation);
router.post(
  '/:conversationId/title',
  authMiddleware,
  generateConversationTitleValidator,
  validate,
  generateConversationTitleForUser
);
router.get(
  '/:conversationId/messages',
  authMiddleware,
  getMessagesValidator,
  validate,
  getConversationMessages
);
router.post(
  '/:conversationId/messages/stream',
  authMiddleware,
  streamMessageValidator,
  validate,
  streamConversationMessage
);

export default router;
