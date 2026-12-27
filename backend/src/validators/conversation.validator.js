import { body, param, query } from 'express-validator';

/**
 * Validates an optional conversation title.
 *
 * @type {import('express-validator').ValidationChain[]}
 */
export const createConversationValidator = [
  body('title')
    .optional()
    .isString()
    .withMessage('Title must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Title cannot be empty')
    .bail()
    .isLength({ max: 120 })
    .withMessage('Title cannot exceed 120 characters')
];

/**
 * Validates conversation-list pagination parameters.
 *
 * @type {import('express-validator').ValidationChain[]}
 */
export const listConversationsValidator = [
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
    .toInt(),
  query('offset')
    .optional()
    .isInt({ min: 0, max: 100000 })
    .withMessage('Offset must be a non-negative integer')
    .toInt()
];

/**
 * Validates conversation-message history pagination.
 *
 * @type {import('express-validator').ValidationChain[]}
 */
export const getMessagesValidator = [
  param('conversationId').isMongoId().withMessage('Conversation ID is invalid'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
    .toInt(),
  query('offset')
    .optional()
    .isInt({ min: 0, max: 100000 })
    .withMessage('Offset must be a non-negative integer')
    .toInt()
];

/**
 * Validates the conversation identifier for title generation.
 *
 * @type {import('express-validator').ValidationChain[]}
 */
export const generateConversationTitleValidator = [
  param('conversationId').isMongoId().withMessage('Conversation ID is invalid')
];

/**
 * Validates a streamed user message and its conversation identifier.
 *
 * @type {import('express-validator').ValidationChain[]}
 */
export const streamMessageValidator = [
  param('conversationId').isMongoId().withMessage('Conversation ID is invalid'),
  body('content')
    .isString()
    .withMessage('Message content must be a string')
    .bail()
    .trim()
    .isLength({ min: 1, max: 30000 })
    .withMessage('Message content must be between 1 and 30000 characters')
];
