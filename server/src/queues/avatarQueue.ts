import { Worker, Job } from 'bullmq';
import { config } from '../config/env';
import { generateAvatarFromPhotos } from '../services/avatarService';
import logger from '../utils/logger';

function parseRedisUrl(url: string): { host: string; port: number } {
  try {
    const urlObj = new URL(url);
    return {
      host: urlObj.hostname,
      port: parseInt(urlObj.port || '6379'),
    };
  } catch {
    return { host: 'localhost', port: 6379 };
  }
}

export function createAvatarWorker() {
  const redisConfig = parseRedisUrl(config.redis.url);
  
  const worker = new Worker(
    'avatar-generation',
    async (job: Job) => {
      const { avatarId, userId, photoUrls } = job.data;
      
      logger.info(`Processing avatar generation job ${job.id} for avatar ${avatarId}`);
      
      try {
        const result = await generateAvatarFromPhotos(userId, photoUrls);
        logger.info(`Avatar generation completed for ${avatarId}: ${result.status}`);
        return result;
      } catch (error: any) {
        logger.error(`Avatar generation failed for ${avatarId}:`, error);
        throw error;
      }
    },
    {
      connection: redisConfig,
      concurrency: 2, // Process 2 jobs at a time
    }
  );

  worker.on('completed', (job) => {
    logger.info(`Job ${job.id} completed`);
  });

  worker.on('failed', (job, err) => {
    logger.error(`Job ${job?.id} failed:`, err);
  });

  return worker;
}

