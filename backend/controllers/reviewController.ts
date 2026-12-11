import { Request, Response } from 'express';
import { db } from '../config/db.ts';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import { asTrimmedString } from '../utils/validators.ts';

export async function recalculateProviderRating(providerId: string): Promise<void> {
  const reviews = await db.findAll('reviews', (r) => r.providerId === providerId && !r.isHidden);
  const count = reviews.length;
  const avg = count > 0 ? Number((reviews.reduce((acc, r) => acc + r.rating, 0) / count).toFixed(1)) : 0;
  await db.updateById('providers', providerId, { rating: avg, reviewCount: count });
}

export async function createReview(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }

  const bookingId = asTrimmedString(req.body?.bookingId, 60);
  const rating = Math.round(Number(req.body?.rating));
  const comment = asTrimmedString(req.body?.comment, 1000);

  if (!bookingId || !Number.isFinite(rating) || rating < 1 || rating > 5) {
    res.status(400).json({ success: false, message: 'Please provide a rating between 1 and 5 stars.' });
    return;
  }

  if (!comment || comment.length < 5) {
    res.status(400).json({ success: false, message: 'Please write a short review comment (at least 5 characters).' });
    return;
  }

  const booking = await db.findById('bookings', bookingId);
  if (!booking) {
    res.status(404).json({ success: false, message: 'Booking not found.' });
    return;
  }

  if (booking.customerId !== req.user._id) {
    res.status(403).json({ success: false, message: 'You can only review your own bookings.' });
    return;
  }

  if (booking.bookingStatus !== 'completed') {
    res.status(400).json({ success: false, message: 'You can submit a review only after the booking is completed.' });
    return;
  }

  const existing = await db.findOne('reviews', (r) => r.bookingId === bookingId);
  if (existing) {
    res.status(409).json({ success: false, message: 'You have already submitted a review for this booking.' });
    return;
  }

  const review = await db.insertOne('reviews', {
    customerId: req.user._id,
    providerId: booking.providerId,
    bookingId: booking._id,
    rating,
    comment,
    isHidden: false,
  });

  await recalculateProviderRating(booking.providerId);

  const provider = await db.findById('providers', booking.providerId);
  if (provider) {
    await db.insertOne('notifications', {
      userId: provider.userId,
      title: 'New Customer Review',
      message: `${req.user.name} left a ${rating}-star review for ${booking.serviceName}.`,
      type: 'review',
      isRead: false,
    });
  }

  res.status(201).json({
    success: true,
    message: 'Thank you! Your review has been published.',
    review,
  });
}

export async function getProviderReviews(req: Request, res: Response): Promise<void> {
  const providerId = String(req.params.id);
  const reviews = await db.findAll('reviews', (r) => r.providerId === providerId && !r.isHidden);
  const users = await db.findAll('users');
  const bookings = await db.findAll('bookings');
  const userMap = new Map(users.map((u) => [u._id, u.name]));
  const bookingMap = new Map(bookings.map((b) => [b._id, b.serviceName]));

  const enriched = reviews
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((r) => ({
      ...r,
      customerName: userMap.get(r.customerId) || 'Customer',
      serviceName: bookingMap.get(r.bookingId) || 'Service',
    }));

  res.json({ success: true, reviews: enriched });
}

export async function getRecentReviews(_req: Request, res: Response): Promise<void> {
  const reviews = await db.findAll('reviews', (r) => !r.isHidden);
  const users = await db.findAll('users');
  const providers = await db.findAll('providers');
  const bookings = await db.findAll('bookings');

  const userMap = new Map(users.map((u) => [u._id, u.name]));
  const providerMap = new Map(providers.map((p) => [p._id, p]));
  const bookingMap = new Map(bookings.map((b) => [b._id, b.serviceName]));

  const enriched = reviews
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 6)
    .map((r) => {
      const provider = providerMap.get(r.providerId);
      const providerName = provider ? userMap.get(provider.userId) : 'Service Provider';
      return {
        ...r,
        customerName: userMap.get(r.customerId) || 'Customer',
        providerName: providerName || 'Service Provider',
        providerCategory: provider?.category || '',
        serviceName: bookingMap.get(r.bookingId) || 'Local Service',
      };
    });

  res.json({ success: true, reviews: enriched });
}

export async function getMyReviews(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }
  const reviews = await db.findAll('reviews', (r) => r.customerId === req.user!._id);
  const providers = await db.findAll('providers');
  const users = await db.findAll('users');
  const bookings = await db.findAll('bookings');
  const providerMap = new Map(providers.map((p) => [p._id, p]));
  const userMap = new Map(users.map((u) => [u._id, u.name]));
  const bookingMap = new Map(bookings.map((b) => [b._id, b.serviceName]));

  const enriched = reviews
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((r) => {
      const provider = providerMap.get(r.providerId);
      return {
        ...r,
        providerName: provider ? userMap.get(provider.userId) || 'Service Provider' : 'Service Provider',
        providerCategory: provider?.category || '',
        serviceName: bookingMap.get(r.bookingId) || 'Service',
      };
    });

  res.json({ success: true, reviews: enriched });
}
