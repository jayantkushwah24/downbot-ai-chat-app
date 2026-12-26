import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

/**
 * Formats all API errors as the shared failure envelope.
 *
 * @param {Error & { code?: number, keyPattern?: Record<string, number>, keyValue?: Record<string, unknown>, path?: string, statusCode?: number, errors?: import('../types/api.js').ApiFieldError[] }} error
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 * @returns {import('express').Response|void}
 */
export default function errorMiddleware(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  let statusCode = 500;
  let message = 'Internal server error';
  let errors = [];

  if (error instanceof AppError) {
    statusCode = error.statusCode;
    message = error.message;
    errors = error.errors;
  } else if (error.code === 11000) {
    const field = Object.keys(error.keyPattern ?? error.keyValue ?? {})[0];
    statusCode = 409;
    message = 'A record with this value already exists';
    errors = field ? [{ field, message: `${field} already exists` }] : [];
  } else if (error.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid request value';
    errors = [{ field: error.path ?? 'id', message: 'Invalid value' }];
  } else if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Invalid credentials';
  } else {
    console.error(error);
  }

  /** @type {import('../types/api.js').ApiError} */
  const response = {
    success: false,
    message,
    errors
  };

  if (env.NODE_ENV !== 'production') {
    response.stack = error.stack;
  }

  return res.status(statusCode).json(response);
}
