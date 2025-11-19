import { Router } from 'express';
import * as avatarController from '../controllers/avatarController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/upload-photos', authenticate, avatarController.uploadPhotos);
router.get('/:id/status', avatarController.getAvatarStatusHandler);
router.post('/:id/generate-motion', authenticate, avatarController.generateMotionHandler);

export default router;

