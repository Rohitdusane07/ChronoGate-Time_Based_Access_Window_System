import { Router } from 'express';
import { listAllLogs, listMyLogs } from '../controllers/logController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.get('/my', listMyLogs);
router.get('/', authorize('ADMIN'), listAllLogs);

export default router;
