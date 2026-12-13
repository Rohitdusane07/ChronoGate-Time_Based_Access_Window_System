import { Router } from 'express';
import { param } from 'express-validator';
import { listHistory, listUserHistory } from '../controllers/historyController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(protect);

router.get('/', listHistory);
router.get(
  '/:userId',
  [param('userId').isMongoId().withMessage('Invalid user ID.')],
  validate,
  listUserHistory
);

export default router;
