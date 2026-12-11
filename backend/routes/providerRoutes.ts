import { Router } from 'express';
import {
  addPortfolioImage,
  getMyProviderProfile,
  getProviderById,
  getSavedProviders,
  listProviders,
  removePortfolioImage,
  toggleSavedProvider,
  updateProviderProfile,
  uploadProfilePhoto,
} from '../controllers/providerController.ts';
import { authenticate, authorize, optionalAuth } from '../middleware/auth.ts';
import { uploadPublicImage } from '../middleware/upload.ts';

const router = Router();

router.get('/', listProviders);
router.get('/me', authenticate, authorize('provider'), getMyProviderProfile);
router.put('/profile', authenticate, authorize('provider'), updateProviderProfile);
router.post('/upload-image', authenticate, uploadPublicImage.single('image'), uploadProfilePhoto);
router.post('/portfolio', authenticate, authorize('provider'), uploadPublicImage.single('image'), addPortfolioImage);
router.delete('/portfolio', authenticate, authorize('provider'), removePortfolioImage);
router.get('/saved/my', authenticate, authorize('customer'), getSavedProviders);
router.post('/saved/:providerId', authenticate, authorize('customer'), toggleSavedProvider);
router.get('/:id', optionalAuth, getProviderById);

export default router;
