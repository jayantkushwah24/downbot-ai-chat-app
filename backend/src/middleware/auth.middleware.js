import { findUserById } from '../DAO/user.dao.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { verifyAccessToken } from '../utils/jwt.js';

/**
 * Verifies a bearer access token and attaches its public user document.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 * @returns {Promise<void>}
 * @throws {AppError} When the access token is missing, invalid, or expired.
 * @type {import('express').RequestHandler}
 */
export const authMiddleware = asyncHandler(async (req, res, next) => {
  const authorization = req.get('authorization') ?? '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    throw new AppError(401, 'Invalid credentials');
  }

  const payload = verifyAccessToken(match[1]);

  if (typeof payload === 'string' || typeof payload.id !== 'string') {
    throw new AppError(401, 'Invalid credentials');
  }

  const user = await findUserById(payload.id);

  if (!user) {
    throw new AppError(401, 'Invalid credentials');
  }

  req.user = user;
  return next();
});
