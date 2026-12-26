import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const tokenPayload = (user) => ({
  id: user._id.toString(),
  email: user.email
});

/**
 * Signs a 15-minute access token.
 *
 * @param {import('../types/user.js').User} user
 * @returns {string}
 */
export function signAccessToken(user) {
  return jwt.sign(tokenPayload(user), env.ACCESS_TOKEN_SECRET, { expiresIn: '15m' });
}

/**
 * Signs a seven-day refresh token.
 *
 * @param {import('../types/user.js').User} user
 * @returns {string}
 */
export function signRefreshToken(user) {
  return jwt.sign(tokenPayload(user), env.REFRESH_TOKEN_SECRET, { expiresIn: '7d' });
}

/**
 * Verifies an access token.
 *
 * @param {string} token
 * @returns {string|jwt.JwtPayload}
 * @throws {jwt.JsonWebTokenError}
 */
export function verifyAccessToken(token) {
  return jwt.verify(token, env.ACCESS_TOKEN_SECRET);
}

/**
 * Verifies a refresh token.
 *
 * @param {string} token
 * @returns {string|jwt.JwtPayload}
 * @throws {jwt.JsonWebTokenError}
 */
export function verifyRefreshToken(token) {
  return jwt.verify(token, env.REFRESH_TOKEN_SECRET);
}

/**
 * Decodes an untrusted refresh token only to locate the record for logout comparison.
 *
 * @param {string} token
 * @returns {string|jwt.JwtPayload|null}
 */
export function decodeRefreshToken(token) {
  return jwt.decode(token);
}
