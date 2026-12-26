import { Router } from 'express';
import { createConversation } from '../controller/conversation.controller.js';
import { authMiddleware } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { createConversationValidator } from '../validators/conversation.validator.js';

/** @type {import('express').Router} */
const router = Router();

router.post('/', authMiddleware, createConversationValidator, validate, createConversation);

export default router;
