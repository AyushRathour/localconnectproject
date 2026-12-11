import { Router } from 'express';
import {
  getAdminBookings,
  getAdminDashboard,
  getAdminProviders,
  getAdminReviews,
  getAdminUsers,
  getAdminVerifications,
  getContactMessages,
  moderateReview,
  reviewVerification,
  updateUserStatus,
} from '../controllers/adminController.ts';
import { authenticate, authorize } from '../middleware/auth.ts';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/dashboard', getAdminDashboard);
router.get('/users', getAdminUsers);
router.patch('/users/:id/status', updateUserStatus);
router.get('/providers', getAdminProviders);
router.get('/verifications', getAdminVerifications);
router.patch('/verifications/:id', reviewVerification);
router.get('/bookings', getAdminBookings);
router.get('/reviews', getAdminReviews);
router.patch('/reviews/:id/moderate', moderateReview);
router.get('/messages', getContactMessages);

export default router;
