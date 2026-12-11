import { Router } from 'express';
import {
  cancelBooking,
  createBooking,
  getBookedSlots,
  getBookingById,
  getMyBookings,
  getProviderBookings,
  updateBookingStatus,
} from '../controllers/bookingController.ts';
import { authenticate, authorize } from '../middleware/auth.ts';

const router = Router();

router.get('/slots', getBookedSlots);
router.post('/', authenticate, authorize('customer'), createBooking);
router.get('/my', authenticate, authorize('customer'), getMyBookings);
router.get('/provider', authenticate, authorize('provider'), getProviderBookings);
router.get('/:id', authenticate, getBookingById);
router.patch('/:id/status', authenticate, authorize('provider', 'admin'), updateBookingStatus);
router.patch('/:id/cancel', authenticate, cancelBooking);

export default router;
