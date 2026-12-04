const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');

function notFound(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// Centralized JSON error handler. Never leaks stack traces or internals.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, _next) {
  let status = err.statusCode || 500;
  let message = err.message;
  let errors = err.errors && Array.isArray(err.errors) ? err.errors : undefined;

  if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = 'Validation failed.';
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    message = `Invalid value for ${err.path}.`;
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyPattern || err.keyValue || {}).filter((k) => k !== 'user')[0] || 'field';
    message = `A record with this ${field} already exists.`;
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Malformed JSON in request body.';
  } else if (err.type === 'entity.too.large') {
    status = 400;
    message = 'Request body too large.';
  }

  if (status >= 500) {
    logger.error('Unhandled error', { method: req.method, path: req.originalUrl, error: err.message, stack: err.stack });
    message = 'Something went wrong on our end. Please try again later.';
    errors = undefined;
  }

  const body = { status: false, message };
  if (errors) body.errors = errors;
  res.status(status).json(body);
}

module.exports = { notFound, errorHandler };
