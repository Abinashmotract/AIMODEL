import { Router } from 'express';
import * as assetController from '../controllers/assetController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/:file', authenticate, assetController.getAssetUrl);

export default router;

