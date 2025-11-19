import { Request, Response } from 'express';
import multer from 'multer';
import { PrismaClient } from '@prisma/client';
import { uploadToS3, generateS3Key, getSignedS3Url } from '../utils/s3';
import { generateAvatarFromPhotos, getAvatarStatus } from '../services/avatarService';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';
import logger from '../utils/logger';
import { Queue } from 'bullmq';
import { config } from '../config/env';

const prisma = new PrismaClient();

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB per file
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, and WebP are allowed.'));
    }
  },
});

// Initialize queue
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

const avatarQueue = new Queue('avatar-generation', {
  connection: parseRedisUrl(config.redis.url),
});

export const uploadPhotos = [
  upload.array('photos', 5),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.userId!;
      const files = req.files as Express.Multer.File[];

      if (!files || files.length < 4) {
        throw new AppError(400, 'At least 4 photos are required');
      }

      if (files.length > 5) {
        throw new AppError(400, 'Maximum 5 photos allowed');
      }

      // Validate images (basic checks)
      for (const file of files) {
        if (file.size < 10000) {
          throw new AppError(400, 'Image too small. Please upload higher resolution photos.');
        }
        // Check aspect ratio (rough full-body check)
        // This is a simplified check - in production, use image analysis
      }

      // Upload photos to S3
      const photoUrls: string[] = [];
      for (const file of files) {
        const s3Key = generateS3Key(`photos/${userId}`, file.originalname);
        await uploadToS3(s3Key, file.buffer, file.mimetype, {
          userId,
          originalName: file.originalname,
        });
        photoUrls.push(s3Key);
      }

      // Create avatar record
      const avatar = await prisma.avatar.create({
        data: {
          userId,
          status: 'PENDING',
          metaJson: {
            photoCount: files.length,
            photoUrls,
            uploadedAt: new Date().toISOString(),
          },
        },
      });

      // Add job to queue for async processing
      await avatarQueue.add('generate-avatar', {
        avatarId: avatar.id,
        userId,
        photoUrls,
      });

      res.status(202).json({
        avatarId: avatar.id,
        status: 'PENDING',
        message: 'Photos uploaded. Avatar generation started.',
      });
    } catch (error: any) {
      if (error instanceof AppError) {
        throw error;
      }
      logger.error('Upload photos error:', error);
      throw new AppError(500, 'Failed to upload photos');
    }
  },
];

export async function getAvatarStatusHandler(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { id } = req.params;
    const avatar = await getAvatarStatus(id);

    // Get signed URL for avatar if ready
    let avatarUrl: string | null = null;
    if (avatar.avatarUrl && avatar.status === 'READY') {
      avatarUrl = await getSignedS3Url(avatar.avatarUrl, 3600);
    }

    res.json({
      id: avatar.id,
      status: avatar.status,
      avatarUrl,
      createdAt: avatar.createdAt,
      updatedAt: avatar.updatedAt,
      meta: avatar.metaJson,
    });
  } catch (error: any) {
    if (error.message === 'Avatar not found') {
      throw new AppError(404, 'Avatar not found');
    }
    logger.error('Get avatar status error:', error);
    throw new AppError(500, 'Failed to get avatar status');
  }
}

export async function generateMotionHandler(
  req: AuthRequest,
  res: Response
): Promise<void> {
  try {
    const { id } = req.params;
    const { action, style, speed, duration, motionClip } = req.body;

    if (!action) {
      throw new AppError(400, 'Action is required');
    }

    const { generateMotion } = await import('../services/motionService');
    const motionJob = await generateMotion(id, {
      action,
      style,
      speed,
      duration,
      motionClip,
    });

    // Get signed URL
    let animationUrl: string | null = null;
    if (motionJob.animationUrl) {
      animationUrl = await getSignedS3Url(motionJob.animationUrl, 3600);
    }

    res.json({
      motionJobId: motionJob.id,
      status: motionJob.status,
      animationUrl,
      action: motionJob.action,
      createdAt: motionJob.createdAt,
    });
  } catch (error: any) {
    if (error.message.includes('not found') || error.message.includes('not ready')) {
      throw new AppError(400, error.message);
    }
    logger.error('Generate motion error:', error);
    throw new AppError(500, 'Failed to generate motion');
  }
}

