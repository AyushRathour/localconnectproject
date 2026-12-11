import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  changePassword,
  getAdminSetupStatus,
  getMe,
  login,
  logout,
  register,
  setupInitialAdmin,
  updateMyProfile,
} from '../controllers/authController.ts';
import { authenticate } from '../middleware/auth.ts';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Please try again shortly.' },
});

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/logout', logout);
router.get('/me', authenticate, getMe);
router.put('/profile', authenticate, updateMyProfile);
router.put('/password', authenticate, changePassword);
router.get('/admin-status', getAdminSetupStatus);
router.post('/setup-admin', authLimiter, setupInitialAdmin);

export default router;
