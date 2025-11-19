import { Router } from 'express';
import authRoutes from './authRoutes';
import avatarRoutes from './avatarRoutes';
import commandRoutes from './commandRoutes';
import assetRoutes from './assetRoutes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/avatar', avatarRoutes);
router.use('/command', commandRoutes);
router.use('/assets', assetRoutes);

export default router;

