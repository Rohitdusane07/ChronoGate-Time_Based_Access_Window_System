import { Router } from 'express';
import { listResources, accessResource } from '../controllers/resourceController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.get('/', listResources);
router.get('/:id', accessResource);

export default router;
