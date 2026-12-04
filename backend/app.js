const fs = require('fs');
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const mongoose = require('mongoose');

const env = require('./config/env');
const logger = require('./utils/logger');
const { UPLOAD_DIR } = require('./utils/fileStorage');
const { apiLimiter } = require('./middleware/rateLimiters');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const userRoutes = require('./routes/userRoutes');
const employeeRoutes = require('./routes/employeeRoutes');

const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY) app.set('trust proxy', parseInt(process.env.TRUST_PROXY, 10) || 1);

// Security headers. CORP is relaxed to "cross-origin" so the React app
// (a different origin) can display images served from /uploads.
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// CORS: only the configured frontend origin(s), never "*".
app.use(
  cors({
    origin(origin, cb) {
      // Allow non-browser clients (Postman, curl, health checks) that send no Origin.
      if (!origin || env.CORS_ORIGIN.includes(origin)) return cb(null, true);
      logger.warn('CORS blocked request', { origin });
      return cb(null, false);
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  })
);

// Request logging (method, path, status, response time, timestamp) to logs/access.log.
// The URL never contains tokens; Authorization headers are not logged.
const accessLog = fs.createWriteStream(path.join(logger.LOG_DIR, 'access.log'), { flags: 'a' });
app.use(morgan(':date[iso] :remote-addr :method :url :status :res[content-length] - :response-time ms', { stream: accessLog }));
if (env.NODE_ENV !== 'test') app.use(morgan('dev'));

app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));

// Health check (used by Docker). Reports DB connectivity too.
app.get('/health', (_req, res) => {
  const dbUp = mongoose.connection.readyState === 1;
  res.status(dbUp ? 200 : 503).json({
    status: dbUp ? 'ok' : 'degraded',
    database: dbUp ? 'connected' : 'disconnected',
    uptime_seconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Uploaded profile pictures. Only image files are ever written here, under
// random server-generated names; nosniff stops browsers guessing other types.
app.use(
  '/uploads',
  express.static(UPLOAD_DIR, {
    dotfiles: 'deny',
    index: false,
    fallthrough: true,
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'private, max-age=3600');
    },
  })
);

app.use('/api', apiLimiter);
app.use('/api/v1/user', userRoutes);
app.use('/api/v1/emp', employeeRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
