import axios from 'axios';
import { PrismaClient } from '@prisma/client';
import { config } from '../config/env';
import { uploadToS3, generateS3Key } from '../utils/s3';
import logger from '../utils/logger';

const prisma = new PrismaClient();

export interface AvatarGenerationResult {
  avatarId: string;
  status: 'PENDING' | 'PROCESSING' | 'READY' | 'FAILED';
  avatarUrl?: string;
}

export async function generateAvatarFromPhotos(
  userId: string,
  photoUrls: string[]
): Promise<AvatarGenerationResult> {
  try {
    // Create avatar record
    const avatar = await prisma.avatar.create({
      data: {
        userId,
        status: 'PENDING',
        metaJson: {
          photoCount: photoUrls.length,
          photoUrls,
        },
      },
    });

    // Update status to processing
    await prisma.avatar.update({
      where: { id: avatar.id },
      data: { status: 'PROCESSING' },
    });

    // Call Ready Player Me API
    // Note: This is a simplified example. Actual Ready Player Me API may differ
    try {
      const response = await axios.post(
        `${config.apis.avatar.baseUrl}/avatars`,
        {
          photos: photoUrls,
        },
        {
          headers: {
            'Authorization': `Bearer ${config.apis.avatar.key}`,
            'Content-Type': 'application/json',
          },
          timeout: 60000, // 60 seconds
        }
      );

      const glbUrl = response.data.avatarUrl || response.data.glbUrl;
      
      if (!glbUrl) {
        throw new Error('No avatar URL returned from API');
      }

      // Download GLB file
      const glbResponse = await axios.get(glbUrl, {
        responseType: 'arraybuffer',
      });

      // Upload to S3
      const s3Key = generateS3Key(`avatars/${avatar.id}`, 'avatar.glb');
      await uploadToS3(
        s3Key,
        Buffer.from(glbResponse.data),
        'model/gltf-binary',
        {
          userId,
          avatarId: avatar.id,
        }
      );

      // Update avatar record
      const updatedAvatar = await prisma.avatar.update({
        where: { id: avatar.id },
        data: {
          status: 'READY',
          avatarUrl: s3Key,
          metaJson: {
            ...(avatar.metaJson as object),
            glbUrl,
            s3Key,
            generatedAt: new Date().toISOString(),
          },
        },
      });

      return {
        avatarId: updatedAvatar.id,
        status: 'READY',
        avatarUrl: s3Key,
      };
    } catch (apiError: any) {
      logger.error('Avatar generation API error:', apiError);
      
      await prisma.avatar.update({
        where: { id: avatar.id },
        data: {
          status: 'FAILED',
          metaJson: {
            ...(avatar.metaJson as object),
            error: apiError.message,
          },
        },
      });

      throw new Error(`Avatar generation failed: ${apiError.message}`);
    }
  } catch (error: any) {
    logger.error('Avatar generation error:', error);
    throw error;
  }
}

export async function getAvatarStatus(avatarId: string) {
  const avatar = await prisma.avatar.findUnique({
    where: { id: avatarId },
    include: {
      user: {
        select: {
          id: true,
          email: true,
        },
      },
    },
  });

  if (!avatar) {
    throw new Error('Avatar not found');
  }

  return avatar;
}

