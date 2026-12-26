import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { currentUser, login, logout, refresh, register } from '../controller/auth.controller.js';
import { authMiddleware } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { loginValidator, registerValidator } from '../validators/auth.validator.js';
import { AppError } from '../utils/AppError.js';

/** @type {import('express').Router} */
const router = Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res, next) => {
    next(new AppError(429, 'Too many attempts. Please wait before trying again.'));
  }
});

router.post('/register', authLimiter, registerValidator, validate, register);
router.post('/login', authLimiter, loginValidator, validate, login);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.get('/me', authMiddleware, currentUser);

export default router;
