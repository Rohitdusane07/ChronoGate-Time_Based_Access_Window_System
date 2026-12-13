import { Router } from 'express';
import { getAdminDashboard, getUserDashboard } from '../controllers/dashboardController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.get('/admin', authorize('ADMIN'), getAdminDashboard);
router.get('/user', getUserDashboard);

export default router;
