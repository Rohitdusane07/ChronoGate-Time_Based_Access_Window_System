import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export function notFoundHandler(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

export function errorHandler(err, req, res, next) {
  void next;
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || null;

  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    message = `An account with this ${field} already exists.`;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    const msgs = Object.values(err.errors).map((e) => e.message);
    message = msgs[0] || 'Validation failed.';
    details = msgs;
  }

  if (statusCode >= 500 && env.nodeEnv !== 'test') {
    console.error('[Error]', err);
  }

  res.status(statusCode).json({
    ok: false,
    error: message,
    ...(details ? { details } : {}),
    ...(env.nodeEnv === 'development' && statusCode >= 500 ? { stack: err.stack } : {}),
  });
}
