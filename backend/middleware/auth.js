const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { JWT_SECRET } = require('../config/env');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');

// Verifies "Authorization: Bearer <jwt>" and attaches { id, username } to req.user.
module.exports = function auth(req, _res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    logger.warn('Auth failed: missing token', { path: req.originalUrl, ip: req.ip });
    return next(new ApiError(401, 'Authentication required. Please log in.'));
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
    if (!mongoose.isValidObjectId(payload.sub)) throw new Error('bad subject');
    req.user = { id: payload.sub, username: payload.username };
    return next();
  } catch (err) {
    const expired = err.name === 'TokenExpiredError';
    logger.warn(`Auth failed: ${expired ? 'expired' : 'invalid'} token`, { path: req.originalUrl, ip: req.ip });
    return next(
      new ApiError(401, expired ? 'Your session has expired. Please log in again.' : 'Invalid authentication token.')
    );
  }
};
