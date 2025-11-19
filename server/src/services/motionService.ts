import axios from 'axios';
import { PrismaClient } from '@prisma/client';
import { config } from '../config/env';
import { uploadToS3, generateS3Key } from '../utils/s3';
import logger from '../utils/logger';

const prisma = new PrismaClient();

export interface MotionGenerationParams {
  action: string;
  style?: string;
  speed?: number;
  duration?: number;
  motionClip?: string; // Optional pre-defined motion clip
}

export async function generateMotion(
  avatarId: string,
  params: MotionGenerationParams
) {
  try {
    // Get avatar
    const avatar = await prisma.avatar.findUnique({
      where: { id: avatarId },
    });

    if (!avatar || avatar.status !== 'READY') {
      throw new Error('Avatar not found or not ready');
    }

    // Create motion job
    const motionJob = await prisma.motionJob.create({
      data: {
        avatarId,
        action: params.action,
        status: 'PENDING',
        metaJson: params,
      },
    });

    // Update to processing
    await prisma.motionJob.update({
      where: { id: motionJob.id },
      data: { status: 'PROCESSING' },
    });

    // Call DeepMotion API
    // Note: This is a simplified example. Actual DeepMotion API may differ
    try {
      const response = await axios.post(
        `${config.apis.motion.baseUrl}/animate`,
        {
          avatarUrl: avatar.avatarUrl,
          action: params.action,
          style: params.style || 'default',
          speed: params.speed || 1.0,
          duration: params.duration || 5,
          motionClip: params.motionClip,
        },
        {
          headers: {
            'Authorization': `Bearer ${config.apis.motion.key}`,
            'Content-Type': 'application/json',
          },
          timeout: 120000, // 2 minutes
        }
      );

      const animationUrl = response.data.animationUrl || response.data.glbUrl;
      
      if (!animationUrl) {
        throw new Error('No animation URL returned from API');
      }

      // Download animation file
      const animResponse = await axios.get(animationUrl, {
        responseType: 'arraybuffer',
      });

      // Upload to S3
      const s3Key = generateS3Key(
        `animations/${avatarId}/${motionJob.id}`,
        `${params.action}.glb`
      );
      await uploadToS3(
        s3Key,
        Buffer.from(animResponse.data),
        'model/gltf-binary',
        {
          avatarId,
          motionJobId: motionJob.id,
          action: params.action,
        }
      );

      // Update motion job
      const updatedJob = await prisma.motionJob.update({
        where: { id: motionJob.id },
        data: {
          status: 'READY',
          animationUrl: s3Key,
          completedAt: new Date(),
          metaJson: {
            ...params,
            animationUrl,
            s3Key,
            generatedAt: new Date().toISOString(),
          },
        },
      });

      return updatedJob;
    } catch (apiError: any) {
      logger.error('Motion generation API error:', apiError);
      
      await prisma.motionJob.update({
        where: { id: motionJob.id },
        data: {
          status: 'FAILED',
          metaJson: {
            ...params,
            error: apiError.message,
          },
        },
      });

      throw new Error(`Motion generation failed: ${apiError.message}`);
    }
  } catch (error: any) {
    logger.error('Motion generation error:', error);
    throw error;
  }
}

export async function getMotionJobStatus(motionJobId: string) {
  const job = await prisma.motionJob.findUnique({
    where: { id: motionJobId },
    include: {
      avatar: {
        select: {
          id: true,
          userId: true,
        },
      },
    },
  });

  if (!job) {
    throw new Error('Motion job not found');
  }

  return job;
}

