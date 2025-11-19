import { Response } from 'express';
import { processCommand } from '../services/commandService';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';
import logger from '../utils/logger';
import { getSignedS3Url } from '../utils/s3';

export async function processCommandHandler(
  req: AuthRequest,
  res: Response
): Promise<void> {
  try {
    const userId = req.userId!;
    const { type, payload, avatarId } = req.body;

    if (!type || !payload) {
      throw new AppError(400, 'Type and payload are required');
    }

    if (type !== 'voice' && type !== 'text') {
      throw new AppError(400, 'Type must be "voice" or "text"');
    }

    // Process command
    const result = await processCommand(
      userId,
      avatarId || null,
      type,
      payload
    );

    // Get signed URL for animation if available
    let animationUrl: string | null = null;
    if (result.result?.animationUrl) {
      animationUrl = await getSignedS3Url(result.result.animationUrl, 3600);
    }

    res.json({
      commandId: result.commandId,
      commandText: result.commandText,
      parsedAction: result.parsedAction,
      animationUrl,
      motionJobId: result.result?.motionJobId,
      status: result.result?.status,
    });
  } catch (error: any) {
    if (error instanceof AppError) {
      throw error;
    }
    logger.error('Process command error:', error);
    throw new AppError(500, 'Failed to process command');
  }
}

