import { body } from 'express-validator';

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
