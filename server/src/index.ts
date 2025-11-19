import { createApp } from './app';
import { config } from './config/env';
import logger from './utils/logger';
import { createAvatarWorker } from './queues/avatarQueue';

const app = createApp();

// Start queue worker
if (config.nodeEnv !== 'test') {
  createAvatarWorker();
  logger.info('Avatar generation worker started');
}

const server = app.listen(config.port, () => {
  logger.info(`Server running on port ${config.port} in ${config.nodeEnv} mode`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(() => {
    logger.info('Process terminated');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  server.close(() => {
    logger.info('Process terminated');
    process.exit(0);
  });
});
