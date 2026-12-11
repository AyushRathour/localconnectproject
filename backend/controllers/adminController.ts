import { Response } from 'express';
import { db, isMongoConnected } from '../config/db.ts';
import { AuthenticatedRequest, sanitizeUser } from '../middleware/auth.ts';
import { recalculateProviderRating } from './reviewController.ts';
import { asTrimmedString } from '../utils/validators.ts';

export async function getAdminDashboard(_req: AuthenticatedRequest, res: Response): Promise<void> {
  const [users, providers, bookings, verifications, reviews, services, contactMessages] = await Promise.all([
    db.findAll('users'),
    db.findAll('providers'),
    db.findAll('bookings'),
    db.findAll('verifications'),
    db.findAll('reviews'),
    db.findAll('services'),
    db.findAll('contactMessages'),
  ]);

  const customers = users.filter((u) => u.role === 'customer');
  const verifiedProviders = providers.filter((p) => p.verificationStatus === 'approved');
  const pendingVerifications = verifications.filter((v) => v.status === 'pending');
  const completedBookings = bookings.filter((b) => b.bookingStatus === 'completed');
  const activeBookings = bookings.filter((b) => ['pending', 'accepted', 'in_progress'].includes(b.bookingStatus));
  const completedRevenue = completedBookings.reduce((sum, b) => sum + b.price, 0);

  const categoryBreakdown = services.map((srv) => {
    const provIds = new Set(
      providers.filter((p) => p.category.toLowerCase() === srv.category.toLowerCase()).map((p) => p._id)
    );
    const bookingCount = bookings.filter((b) => provIds.has(b.providerId)).length;
    return {
      category: srv.name,
      providers: provIds.size,
      bookings: bookingCount,
    };
  });

  res.json({
    success: true,
    stats: {
      totalCustomers: customers.length,
      totalProviders: providers.length,
      verifiedProviders: verifiedProviders.length,
      pendingVerifications: pendingVerifications.length,
      totalBookings: bookings.length,
      activeBookings: activeBookings.length,
      completedBookings: completedBookings.length,
      totalReviews: reviews.length,
      totalCategories: services.length,
      contactMessagesCount: contactMessages.length,
      completedVolume: completedRevenue,
    },
    databaseMode: isMongoConnected() ? 'mongodb' : 'local_persistent_store',
    categoryBreakdown,
  });
}

export async function getAdminUsers(req: AuthenticatedRequest, res: Response): Promise<void> {
  const roleFilter = asTrimmedString(req.query.role, 20);
  const users = await db.findAll('users', (u) => (roleFilter ? u.role === roleFilter : true));
  const bookings = await db.findAll('bookings');

  const safeUsers = users
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((u) => ({
      ...sanitizeUser(u),
      bookingsCount: bookings.filter((b) => b.customerId === u._id).length,
    }));

  res.json({ success: true, users: safeUsers });
}

export async function updateUserStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
  const id = String(req.params.id);
  const isActive = req.body?.isActive;

  if (typeof isActive !== 'boolean') {
    res.status(400).json({ success: false, message: 'isActive boolean value is required.' });
    return;
  }

  const target = await db.findById('users', id);
  if (!target) {
    res.status(404).json({ success: false, message: 'User not found.' });
    return;
  }

  if (target._id === req.user?._id) {
    res.status(400).json({ success: false, message: 'You cannot suspend your own administrator account.' });
    return;
  }

  const updated = await db.updateById('users', id, { isActive });
  res.json({
    success: true,
    message: isActive ? 'Account activated successfully.' : 'Account suspended successfully.',
    user: updated ? sanitizeUser(updated) : null,
  });
}

export async function getAdminProviders(_req: AuthenticatedRequest, res: Response): Promise<void> {
  const [providers, users, bookings] = await Promise.all([
    db.findAll('providers'),
    db.findAll('users'),
    db.findAll('bookings'),
  ]);
  const userMap = new Map(users.map((u) => [u._id, sanitizeUser(u)]));

  const enriched = providers
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((p) => ({
      ...p,
      user: userMap.get(p.userId) || null,
      bookingsCount: bookings.filter((b) => b.providerId === p._id).length,
    }));

  res.json({ success: true, providers: enriched });
}

export async function getAdminVerifications(req: AuthenticatedRequest, res: Response): Promise<void> {
  const statusFilter = asTrimmedString(req.query.status, 20);
  const [verifications, providers, users] = await Promise.all([
    db.findAll('verifications', (v) => (statusFilter && statusFilter !== 'all' ? v.status === statusFilter : true)),
    db.findAll('providers'),
    db.findAll('users'),
  ]);

  const providerMap = new Map(providers.map((p) => [p._id, p]));
  const userMap = new Map(users.map((u) => [u._id, sanitizeUser(u)]));

  const enriched = verifications
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((v) => {
      const provider = providerMap.get(v.providerId);
      const user = provider ? userMap.get(provider.userId) : null;
      const reviewer = v.reviewedBy ? userMap.get(v.reviewedBy) : null;
      return {
        ...v,
        documentStoredName: undefined,
        hasUploadedFile: Boolean(v.documentStoredName),
        documentUrl: v.documentStoredName ? `/api/verification/document/${v._id}` : null,
        provider: provider
          ? {
              _id: provider._id,
              category: provider.category,
              verificationStatus: provider.verificationStatus,
              isSample: provider.isSample,
            }
          : null,
        user: user ? { _id: user._id, name: user.name, email: user.email, phone: user.phone } : null,
        reviewerName: reviewer?.name || null,
      };
    });

  res.json({ success: true, verifications: enriched });
}

export async function reviewVerification(req: AuthenticatedRequest, res: Response): Promise<void> {
  const id = String(req.params.id);
  const decision = asTrimmedString(req.body?.status, 20);
  const rejectionReason = asTrimmedString(req.body?.rejectionReason, 400);

  if (decision !== 'approved' && decision !== 'rejected') {
    res.status(400).json({ success: false, message: 'Decision must be either "approved" or "rejected".' });
    return;
  }

  if (decision === 'rejected' && !rejectionReason) {
    res.status(400).json({ success: false, message: 'Please provide a clear rejection reason for the provider.' });
    return;
  }

  const verification = await db.findById('verifications', id);
  if (!verification) {
    res.status(404).json({ success: false, message: 'Verification request not found.' });
    return;
  }

  const updatedVerification = await db.updateById('verifications', id, {
    status: decision,
    rejectionReason: decision === 'rejected' ? rejectionReason : '',
    reviewedBy: req.user?._id,
    reviewedAt: new Date().toISOString(),
  });

  const provider = await db.findById('providers', verification.providerId);
  if (provider) {
    await db.updateById('providers', provider._id, {
      verificationStatus: decision,
    });

    await db.insertOne('notifications', {
      userId: provider.userId,
      title: decision === 'approved' ? 'Verification Approved' : 'Verification Request Rejected',
      message:
        decision === 'approved'
          ? 'Your provider profile has been approved by an administrator and now displays the Verified badge.'
          : `Your verification request was rejected. Reason: ${rejectionReason}`,
      type: 'verification',
      isRead: false,
    });
  }

  res.json({
    success: true,
    message:
      decision === 'approved'
        ? 'Provider verification approved.'
        : 'Provider verification rejected with feedback.',
    verification: updatedVerification,
  });
}

export async function getAdminBookings(_req: AuthenticatedRequest, res: Response): Promise<void> {
  const [bookings, users, providers] = await Promise.all([
    db.findAll('bookings'),
    db.findAll('users'),
    db.findAll('providers'),
  ]);
  const userMap = new Map(users.map((u) => [u._id, u]));
  const providerMap = new Map(providers.map((p) => [p._id, p]));

  const enriched = bookings
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((b) => {
      const customer = userMap.get(b.customerId);
      const provider = providerMap.get(b.providerId);
      const providerUser = provider ? userMap.get(provider.userId) : null;
      return {
        ...b,
        customerName: customer?.name || 'Customer',
        customerEmail: customer?.email || '',
        providerName: providerUser?.name || 'Provider',
        providerCategory: provider?.category || '',
      };
    });

  res.json({ success: true, bookings: enriched });
}

export async function getAdminReviews(_req: AuthenticatedRequest, res: Response): Promise<void> {
  const [reviews, users, providers, bookings] = await Promise.all([
    db.findAll('reviews'),
    db.findAll('users'),
    db.findAll('providers'),
    db.findAll('bookings'),
  ]);
  const userMap = new Map(users.map((u) => [u._id, u.name]));
  const providerMap = new Map(providers.map((p) => [p._id, p]));
  const bookingMap = new Map(bookings.map((b) => [b._id, b.serviceName]));

  const enriched = reviews
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((r) => {
      const provider = providerMap.get(r.providerId);
      return {
        ...r,
        customerName: userMap.get(r.customerId) || 'Customer',
        providerName: provider ? userMap.get(provider.userId) || 'Provider' : 'Provider',
        serviceName: bookingMap.get(r.bookingId) || 'Service',
      };
    });

  res.json({ success: true, reviews: enriched });
}

export async function moderateReview(req: AuthenticatedRequest, res: Response): Promise<void> {
  const id = String(req.params.id);
  const isHidden = req.body?.isHidden;
  if (typeof isHidden !== 'boolean') {
    res.status(400).json({ success: false, message: 'isHidden boolean flag is required.' });
    return;
  }

  const review = await db.findById('reviews', id);
  if (!review) {
    res.status(404).json({ success: false, message: 'Review not found.' });
    return;
  }

  const updated = await db.updateById('reviews', id, { isHidden });
  await recalculateProviderRating(review.providerId);

  res.json({
    success: true,
    message: isHidden ? 'Review hidden from public listings.' : 'Review restored to public listings.',
    review: updated,
  });
}

export async function getContactMessages(_req: AuthenticatedRequest, res: Response): Promise<void> {
  const messages = await db.findAll('contactMessages');
  res.json({
    success: true,
    messages: messages.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  });
}
