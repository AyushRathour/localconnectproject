import crypto from 'crypto';
import { Request, Response } from 'express';
import { db } from '../config/db.ts';
import { AuthenticatedRequest, sanitizeUser } from '../middleware/auth.ts';
import { IProvider, IProviderServiceItem } from '../models/index.ts';
import { asTrimmedString, parsePositiveNumber } from '../utils/validators.ts';

async function enrichProvider(provider: IProvider) {
  const user = await db.findById('users', provider.userId);
  if (!user) return null;
  const safeUser = sanitizeUser(user);
  return {
    ...provider,
    user: {
      _id: safeUser._id,
      name: safeUser.name,
      email: safeUser.email,
      phone: safeUser.phone,
      profileImage: safeUser.profileImage,
      address: safeUser.address,
      isActive: safeUser.isActive,
    },
  };
}

export async function listProviders(req: Request, res: Response): Promise<void> {
  const search = asTrimmedString(req.query.search, 120).toLowerCase();
  const location = asTrimmedString(req.query.location, 120).toLowerCase();
  const category = asTrimmedString(req.query.category, 80).toLowerCase();
  const minRating = Number(req.query.minRating || 0);
  const minPrice = Number(req.query.minPrice || 0);
  const maxPrice = Number(req.query.maxPrice || 0);
  const verifiedOnly = req.query.verifiedOnly === 'true';
  const sort = asTrimmedString(req.query.sort, 40) || 'recommended';

  const providers = await db.findAll('providers');
  const users = await db.findAll('users');
  const userMap = new Map(users.map((u) => [u._id, sanitizeUser(u)]));

  let results = providers
    .map((p) => {
      const u = userMap.get(p.userId);
      if (!u || !u.isActive) return null;
      return {
        ...p,
        user: {
          _id: u._id,
          name: u.name,
          email: u.email,
          phone: u.phone,
          profileImage: u.profileImage,
          address: u.address,
          isActive: u.isActive,
        },
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  if (category && category !== 'all') {
    results = results.filter((p) => p.category.toLowerCase() === category);
  }

  if (search) {
    results = results.filter((p) => {
      const hay = [
        p.user.name,
        p.category,
        p.headline,
        p.description,
        ...p.skills,
        ...p.servicesOffered.map((s) => s.name),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(search);
    });
  }

  if (location) {
    results = results.filter((p) => {
      const locHay = [p.user.address, ...p.serviceAreas].join(' ').toLowerCase();
      return locHay.includes(location);
    });
  }

  if (Number.isFinite(minRating) && minRating > 0) {
    results = results.filter((p) => p.rating >= minRating);
  }

  if (Number.isFinite(minPrice) && minPrice > 0) {
    results = results.filter((p) => p.startingPrice >= minPrice);
  }

  if (Number.isFinite(maxPrice) && maxPrice > 0) {
    results = results.filter((p) => p.startingPrice <= maxPrice);
  }

  if (verifiedOnly) {
    results = results.filter((p) => p.verificationStatus === 'approved');
  }

  switch (sort) {
    case 'rating_desc':
      results.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
      break;
    case 'price_asc':
      results.sort((a, b) => a.startingPrice - b.startingPrice);
      break;
    case 'price_desc':
      results.sort((a, b) => b.startingPrice - a.startingPrice);
      break;
    case 'experience_desc':
      results.sort((a, b) => b.experience - a.experience);
      break;
    default:
      // Verified providers first, then highest rating, then experience
      results.sort((a, b) => {
        const aVer = a.verificationStatus === 'approved' ? 1 : 0;
        const bVer = b.verificationStatus === 'approved' ? 1 : 0;
        if (bVer !== aVer) return bVer - aVer;
        if (b.rating !== a.rating) return b.rating - a.rating;
        return b.experience - a.experience;
      });
  }

  res.json({ success: true, providers: results, total: results.length });
}

export async function getProviderById(req: AuthenticatedRequest, res: Response): Promise<void> {
  const provider = await db.findById('providers', String(req.params.id));
  if (!provider) {
    res.status(404).json({ success: false, message: 'Service provider not found.' });
    return;
  }
  const enriched = await enrichProvider(provider);
  if (!enriched || !enriched.user.isActive) {
    res.status(404).json({ success: false, message: 'Service provider is currently unavailable.' });
    return;
  }

  const reviews = await db.findAll('reviews', (r) => r.providerId === provider._id && !r.isHidden);
  const users = await db.findAll('users');
  const userMap = new Map(users.map((u) => [u._id, u.name]));
  const enrichedReviews = reviews
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((r) => ({
      ...r,
      customerName: userMap.get(r.customerId) || 'Customer',
    }));

  let isSaved = false;
  if (req.user && req.user.role === 'customer') {
    const saved = await db.findOne(
      'savedProviders',
      (s) => s.customerId === req.user!._id && s.providerId === provider._id
    );
    isSaved = Boolean(saved);
  }

  res.json({
    success: true,
    provider: enriched,
    reviews: enrichedReviews,
    isSaved,
  });
}

export async function getMyProviderProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }
  let provider = await db.findOne('providers', (p) => p.userId === req.user!._id);
  if (!provider) {
    provider = await db.insertOne('providers', {
      userId: req.user._id,
      category: 'Electrician',
      headline: '',
      description: '',
      experience: 0,
      skills: [],
      serviceAreas: [],
      startingPrice: 50,
      servicesOffered: [],
      workingHours: { start: '09:00', end: '18:00', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] },
      portfolioImages: [],
      verificationStatus: 'unsubmitted',
      rating: 0,
      reviewCount: 0,
      isSample: false,
    });
  }
  const enriched = await enrichProvider(provider);
  res.json({ success: true, provider: enriched });
}

export async function updateProviderProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }
  const provider = await db.findOne('providers', (p) => p.userId === req.user!._id);
  if (!provider) {
    res.status(404).json({ success: false, message: 'Provider profile not found.' });
    return;
  }

  // Note: verificationStatus, rating, reviewCount are intentionally NOT editable by providers
  const updates: Partial<IProvider> = {};

  if (req.body?.category !== undefined) {
    const cat = asTrimmedString(req.body.category, 80);
    if (cat) updates.category = cat;
  }
  if (req.body?.headline !== undefined) {
    updates.headline = asTrimmedString(req.body.headline, 140);
  }
  if (req.body?.description !== undefined) {
    updates.description = asTrimmedString(req.body.description, 2000);
  }
  if (req.body?.experience !== undefined) {
    updates.experience = parsePositiveNumber(req.body.experience, provider.experience, 60);
  }
  if (req.body?.startingPrice !== undefined) {
    updates.startingPrice = parsePositiveNumber(req.body.startingPrice, provider.startingPrice, 10000);
  }
  if (Array.isArray(req.body?.skills)) {
    updates.skills = req.body.skills
      .map((s: unknown) => asTrimmedString(s, 50))
      .filter(Boolean)
      .slice(0, 20);
  }
  if (Array.isArray(req.body?.serviceAreas)) {
    updates.serviceAreas = req.body.serviceAreas
      .map((s: unknown) => asTrimmedString(s, 60))
      .filter(Boolean)
      .slice(0, 20);
  }
  if (req.body?.workingHours && typeof req.body.workingHours === 'object') {
    const wh = req.body.workingHours as Record<string, unknown>;
    const allowedDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const days = Array.isArray(wh.days)
      ? wh.days.filter((d): d is string => typeof d === 'string' && allowedDays.includes(d))
      : provider.workingHours.days;
    updates.workingHours = {
      start: asTrimmedString(wh.start, 10) || provider.workingHours.start,
      end: asTrimmedString(wh.end, 10) || provider.workingHours.end,
      days,
    };
  }
  if (Array.isArray(req.body?.servicesOffered)) {
    const cleanedServices: IProviderServiceItem[] = req.body.servicesOffered
      .map((item: unknown) => {
        if (!item || typeof item !== 'object') return null;
        const obj = item as Record<string, unknown>;
        const name = asTrimmedString(obj.name, 100);
        if (!name) return null;
        return {
          id: asTrimmedString(obj.id, 40) || `srv-${crypto.randomBytes(4).toString('hex')}`,
          name,
          description: asTrimmedString(obj.description, 300),
          price: parsePositiveNumber(obj.price, 50, 50000),
          duration: asTrimmedString(obj.duration, 40) || '1 hr',
        };
      })
      .filter((s: IProviderServiceItem | null): s is IProviderServiceItem => s !== null)
      .slice(0, 25);
    updates.servicesOffered = cleanedServices;
    if (cleanedServices.length > 0 && req.body?.startingPrice === undefined) {
      updates.startingPrice = Math.min(...cleanedServices.map((s) => s.price));
    }
  }

  // Also allow updating basic user contact fields if provided
  if (req.body?.name || req.body?.phone !== undefined || req.body?.address !== undefined) {
    const userUpdates: Record<string, string> = {};
    if (req.body.name) userUpdates.name = asTrimmedString(req.body.name, 100);
    if (req.body.phone !== undefined) userUpdates.phone = asTrimmedString(req.body.phone, 25);
    if (req.body.address !== undefined) userUpdates.address = asTrimmedString(req.body.address, 300);
    await db.updateById('users', req.user._id, userUpdates);
  }

  const updated = await db.updateById('providers', provider._id, updates);
  const enriched = updated ? await enrichProvider(updated) : null;
  res.json({ success: true, message: 'Provider profile updated successfully.', provider: enriched });
}

export async function uploadProfilePhoto(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }
  if (!req.file) {
    res.status(400).json({ success: false, message: 'Please select an image file to upload.' });
    return;
  }

  const imageUrl = `/uploads/public/${req.file.filename}`;
  const updatedUser = await db.updateById('users', req.user._id, { profileImage: imageUrl });

  res.json({
    success: true,
    message: 'Profile photo uploaded.',
    profileImage: imageUrl,
    user: updatedUser ? sanitizeUser(updatedUser) : req.user,
  });
}

export async function addPortfolioImage(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }
  if (!req.file) {
    res.status(400).json({ success: false, message: 'Please choose an image file to upload.' });
    return;
  }
  const provider = await db.findOne('providers', (p) => p.userId === req.user!._id);
  if (!provider) {
    res.status(404).json({ success: false, message: 'Provider profile not found.' });
    return;
  }
  if (provider.portfolioImages.length >= 10) {
    res.status(400).json({ success: false, message: 'You can upload up to 10 portfolio images.' });
    return;
  }

  const imageUrl = `/uploads/public/${req.file.filename}`;
  const updated = await db.updateById('providers', provider._id, {
    portfolioImages: [...provider.portfolioImages, imageUrl],
  });

  res.status(201).json({
    success: true,
    message: 'Portfolio image uploaded.',
    imageUrl,
    portfolioImages: updated?.portfolioImages || [],
  });
}

export async function removePortfolioImage(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }
  const imageUrl = asTrimmedString(req.body?.imageUrl, 300);
  const provider = await db.findOne('providers', (p) => p.userId === req.user!._id);
  if (!provider) {
    res.status(404).json({ success: false, message: 'Provider profile not found.' });
    return;
  }

  const remaining = provider.portfolioImages.filter((img) => img !== imageUrl);
  await db.updateById('providers', provider._id, { portfolioImages: remaining });

  res.json({ success: true, message: 'Portfolio image removed.', portfolioImages: remaining });
}

export async function getSavedProviders(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }
  const savedRecords = await db.findAll('savedProviders', (s) => s.customerId === req.user!._id);
  const results = [];
  for (const record of savedRecords) {
    const provider = await db.findById('providers', record.providerId);
    if (!provider) continue;
    const enriched = await enrichProvider(provider);
    if (enriched && enriched.user.isActive) {
      results.push({ ...enriched, savedAt: record.createdAt });
    }
  }
  res.json({ success: true, savedProviders: results });
}

export async function toggleSavedProvider(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }
  const providerId = String(req.params.providerId);
  const provider = await db.findById('providers', providerId);
  if (!provider) {
    res.status(404).json({ success: false, message: 'Provider not found.' });
    return;
  }

  const existing = await db.findOne(
    'savedProviders',
    (s) => s.customerId === req.user!._id && s.providerId === providerId
  );

  if (existing) {
    await db.deleteById('savedProviders', existing._id);
    res.json({ success: true, saved: false, message: 'Removed from saved providers.' });
  } else {
    await db.insertOne('savedProviders', {
      customerId: req.user._id,
      providerId,
    });
    res.status(201).json({ success: true, saved: true, message: 'Provider saved to your list.' });
  }
}
