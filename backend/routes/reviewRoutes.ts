import { Router } from 'express';
import {
  createReview,
  getMyReviews,
  getProviderReviews,
  getRecentReviews,
} from '../controllers/reviewController.ts';
import { authenticate, authorize } from '../middleware/auth.ts';

const router = Router();

router.get('/recent', getRecentReviews);
router.get('/my', authenticate, authorize('customer'), getMyReviews);
router.get('/provider/:id', getProviderReviews);
router.post('/', authenticate, authorize('customer'), createReview);

export default router;
