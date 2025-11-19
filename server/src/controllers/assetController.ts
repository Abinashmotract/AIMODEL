import { Request, Response } from 'express';
import { getSignedS3Url } from '../utils/s3';
import { AppError } from '../middleware/errorHandler';
import logger from '../utils/logger';

export async function getAssetUrl(req: Request, res: Response): Promise<void> {
  try {
    const { file } = req.params;
    const expiresIn = parseInt(req.query.expiresIn as string) || 3600;

    if (!file) {
      throw new AppError(400, 'File parameter is required');
    }

    // Security: Validate file path to prevent directory traversal
    if (file.includes('..') || file.startsWith('/')) {
      throw new AppError(400, 'Invalid file path');
    }

    const signedUrl = await getSignedS3Url(file, expiresIn);

    res.json({
      url: signedUrl,
      expiresIn,
    });
  } catch (error: any) {
    if (error instanceof AppError) {
      throw error;
    }
    logger.error('Get asset URL error:', error);
    throw new AppError(500, 'Failed to get asset URL');
  }
}

