import { Router } from 'express';
import {
  getMyVerification,
  serveVerificationDocument,
  submitVerification,
} from '../controllers/verificationController.ts';
import { authenticate, authorize } from '../middleware/auth.ts';
import { uploadVerificationDoc } from '../middleware/upload.ts';

const router = Router();

router.post(
  '/',
  authenticate,
  authorize('provider'),
  uploadVerificationDoc.single('document'),
  submitVerification
);
router.get('/me', authenticate, authorize('provider'), getMyVerification);
router.get('/document/:id', authenticate, serveVerificationDocument);

export default router;
