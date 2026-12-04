const rateLimit = require('express-rate-limit');
const env = require('../config/env');
const logger = require('../utils/logger');

function onLimit(req, res, _next, options) {
  logger.warn('Rate limit exceeded', { method: req.method, path: req.originalUrl, ip: req.ip });
  res.status(429).json({ status: false, message: options.message });
}

// Strict limit for login and signup (brute-force protection).
const authLimiter = rateLimit({
  windowMs: env.AUTH_RATE_LIMIT_WINDOW_MIN * 60 * 1000,
  limit: env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: `Too many attempts. Please wait ${env.AUTH_RATE_LIMIT_WINDOW_MIN} minutes and try again.`,
  handler: onLimit,
});

// Looser limit for all other API traffic.
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.API_RATE_LIMIT_MAX,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: 'Too many requests. Please slow down and try again shortly.',
  handler: onLimit,
});

module.exports = { authLimiter, apiLimiter };
