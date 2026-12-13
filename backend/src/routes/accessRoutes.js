import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createAccessWindow,
  listAllWindows,
  getMyWindows,
  getMyAccessStatus,
  getWindowById,
  updateAccessWindow,
  revokeAccessWindow,
  deleteAccessWindow,
} from '../controllers/accessController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(protect);

router.get('/my', getMyWindows);
router.get('/status', getMyAccessStatus);

router.post(
  '/',
  authorize('ADMIN'),
  [
    body('userId').isMongoId().withMessage('Valid userId is required.'),
  ],
  validate,
  createAccessWindow
);

router.get('/', authorize('ADMIN'), listAllWindows);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid access window ID.')],
  validate,
  getWindowById
);

router.put(
  '/:id',
  authorize('ADMIN'),
  [param('id').isMongoId().withMessage('Invalid access window ID.')],
  validate,
  updateAccessWindow
);

router.patch(
  '/:id/revoke',
  authorize('ADMIN'),
  [param('id').isMongoId().withMessage('Invalid access window ID.')],
  validate,
  revokeAccessWindow
);

router.delete(
  '/:id',
  authorize('ADMIN'),
  [param('id').isMongoId().withMessage('Invalid access window ID.')],
  validate,
  deleteAccessWindow
);

export default router;
