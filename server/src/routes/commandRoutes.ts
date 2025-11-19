import { Router } from 'express';
import * as commandController from '../controllers/commandController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/', authenticate, commandController.processCommandHandler);

export default router;

