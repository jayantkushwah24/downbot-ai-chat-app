import {
  clearRefreshToken,
  createUser,
  findUserByEmail,
  findUserByIdWithRefreshToken,
  updateRefreshToken
} from '../DAO/user.dao.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  decodeRefreshToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken
} from '../utils/jwt.js';

const refreshCookieName = 'refreshToken';
const refreshCookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/api/v1/auth'
};
const clearCookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/api/v1/auth'
};

/**
 * Maps a user document to fields safe for API responses.
 *
 * @param {import('../types/user.js').User} user
 * @returns {import('../types/user.js').PublicUser}
 */
function toPublicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email
  };
}

/**
 * Creates and persists a new refresh token for an authenticated user.
 *
 * @param {import('express').Response} res
 * @param {import('../types/user.js').User} user
 * @param {string} [expectedRefreshToken]
 * @returns {Promise<{ accessToken: string, user: import('../types/user.js').PublicUser }>}
 * @throws {AppError} When the user record cannot be updated.
 */
async function createSession(res, user, expectedRefreshToken) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  const updatedUser = await updateRefreshToken(user._id, refreshToken, expectedRefreshToken);

  if (!updatedUser) {
    throw new AppError(401, 'Invalid credentials');
  }

  res.cookie(refreshCookieName, refreshToken, refreshCookieOptions);
  return { accessToken, user: toPublicUser(updatedUser) };
}

/**
 * Registers a user, persists a refresh token, and returns an access token.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<import('express').Response>}
 * @throws {AppError} When the email is already registered.
 * @type {import('express').RequestHandler}
 */
export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const existingUser = await findUserByEmail(email);

  if (existingUser) {
    throw new AppError(409, 'An account with this email already exists');
  }

  const user = await createUser({ name, email, password });
  const data = await createSession(res, user);
  return sendSuccess(res, 201, 'Registration successful', data);
});

/**
 * Authenticates a user without disclosing which credential was incorrect.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<import('express').Response>}
 * @throws {AppError} When the credentials do not match.
 * @type {import('express').RequestHandler}
 */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await findUserByEmail(email, true);

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError(401, 'Invalid credentials');
  }

  const data = await createSession(res, user);
  return sendSuccess(res, 200, 'Login successful', data);
});

/**
 * Rotates a valid refresh token and returns a new access token.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<import('express').Response>}
 * @throws {AppError} When the refresh token is missing, expired, or revoked.
 * @type {import('express').RequestHandler}
 */
export const refresh = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies[refreshCookieName];

  if (!refreshToken) {
    throw new AppError(401, 'Invalid credentials');
  }

  const payload = verifyRefreshToken(refreshToken);

  if (typeof payload === 'string' || typeof payload.id !== 'string') {
    throw new AppError(401, 'Invalid credentials');
  }

  const user = await findUserByIdWithRefreshToken(payload.id);

  if (!user || user.refreshToken !== refreshToken) {
    throw new AppError(401, 'Invalid credentials');
  }

  const data = await createSession(res, user, refreshToken);
  return sendSuccess(res, 200, 'Session refreshed', data);
});

/**
 * Invalidates the current stored refresh token and clears its cookie.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<import('express').Response>}
 * @type {import('express').RequestHandler}
 */
export const logout = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies[refreshCookieName];

  if (refreshToken) {
    const payload = decodeRefreshToken(refreshToken);

    if (payload && typeof payload !== 'string' && typeof payload.id === 'string') {
      const user = await findUserByIdWithRefreshToken(payload.id);

      if (user?.refreshToken === refreshToken) {
        await clearRefreshToken(user._id, refreshToken);
      }
    }
  }

  res.clearCookie(refreshCookieName, clearCookieOptions);
  return sendSuccess(res, 200, 'Logout successful', null);
});

/**
 * Returns the authenticated user's public profile.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<import('express').Response>}
 * @type {import('express').RequestHandler}
 */
export const currentUser = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, 'Profile retrieved', toPublicUser(req.user));
});
