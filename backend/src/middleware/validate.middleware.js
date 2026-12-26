import { validationResult } from 'express-validator';
import { AppError } from '../utils/AppError.js';

/**
 * Converts express-validator failures into the shared API field-error format.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 * @returns {void}
 */
export function validate(req, res, next) {
  const errors = validationResult(req).array().map((error) => ({
    field: error.path,
    message: error.msg
  }));

  if (errors.length > 0) {
    return next(new AppError(422, 'Validation failed', errors));
  }

  return next();
}
