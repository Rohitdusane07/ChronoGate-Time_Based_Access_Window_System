import { Router } from 'express';
import { body, param } from 'express-validator';
import { listUsers, getUserById, updateUser, updateUserStatus } from '../controllers/userController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(protect);

router.get('/', authorize('ADMIN'), listUsers);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid user ID.')],
  validate,
  getUserById
);

router.patch(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid user ID.'),
    body('fullName').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Full name must be 2 to 100 characters.'),
    body('email').optional().trim().isEmail().withMessage('Invalid email address.'),
    body('role').optional().isIn(['USER', 'ADMIN']).withMessage('Role must be USER or ADMIN.'),
    body('accountStatus').optional().isIn(['ACTIVE', 'SUSPENDED', 'INACTIVE']).withMessage('Invalid account status.'),
  ],
  validate,
  updateUser
);

router.patch(
  '/:id/status',
  authorize('ADMIN'),
  [
    param('id').isMongoId().withMessage('Invalid user ID.'),
    body('accountStatus').isIn(['ACTIVE', 'SUSPENDED', 'INACTIVE']).withMessage('Account status must be ACTIVE, SUSPENDED, or INACTIVE.'),
  ],
  validate,
  updateUserStatus
);

export default router;
