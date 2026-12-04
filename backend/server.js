const env = require('./config/env');
const connectDB = require('./config/db');
const logger = require('./utils/logger');
const app = require('./app');

async function start() {
  try {
    await connectDB(env.MONGODB_URI);
  } catch (err) {
    logger.error('Failed to connect to MongoDB', { error: err.message });
    process.exit(1);
  }

  const server = app.listen(env.PORT, () => {
    logger.info(`Server started on port ${env.PORT}`, {
      env: env.NODE_ENV,
      cors_origin: env.CORS_ORIGIN.join(','),
    });
  });

  const shutdown = (signal) => {
    logger.info(`Received ${signal}, shutting down`);
    server.close(() => process.exit(0));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

process.on('unhandledRejection', (err) => {
  logger.error('Unhandled promise rejection', { error: err && err.message });
});

start();
