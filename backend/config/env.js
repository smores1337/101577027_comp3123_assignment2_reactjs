const path = require('path');

// Always load backend/.env, whatever directory the server is started from.
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const required = ['MONGODB_URI', 'JWT_SECRET'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  // Fail fast: the API cannot run safely without these.
  console.error(`Missing required environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

module.exports = {
  PORT: parseInt(process.env.PORT, 10) || 3000,
  MONGODB_URI: process.env.MONGODB_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '1h',
  // Comma-separated list of allowed frontend origins (no wildcard).
  CORS_ORIGIN: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  AUTH_RATE_LIMIT_MAX: parseInt(process.env.AUTH_RATE_LIMIT_MAX, 10) || 10,
  AUTH_RATE_LIMIT_WINDOW_MIN: parseInt(process.env.AUTH_RATE_LIMIT_WINDOW_MIN, 10) || 15,
  API_RATE_LIMIT_MAX: parseInt(process.env.API_RATE_LIMIT_MAX, 10) || 300,
  NODE_ENV: process.env.NODE_ENV || 'development',
};
