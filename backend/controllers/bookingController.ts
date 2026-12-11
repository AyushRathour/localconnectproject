import crypto from 'crypto';
import { Response } from 'express';
import { db } from '../config/db.ts';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import { BookingStatus, IBooking } from '../models/index.ts';
import { asTrimmedString, isValidDateYMD } from '../utils/validators.ts';

const ALLOWED_TIME_SLOTS = [
  '08:00 AM - 10:00 AM',
  '10:00 AM - 12:00 PM',
  '12:00 PM - 02:00 PM',
  '02:00 PM - 04:00 PM',
  '04:00 PM - 06:00 PM',
  '06:00 PM - 08:00 PM',
];

async function enrichBookings(bookings: IBooking[]) {
  const users = await db.findAll('users');
  const providers = await db.findAll('providers');
  const reviews = await db.findAll('reviews');
  const userMap = new Map(users.map((u) => [u._id, u]));
  const providerMap = new Map(providers.map((p) => [p._id, p]));
  const reviewedBookingIds = new Set(reviews.map((r) => r.bookingId));

  return bookings
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((booking) => {
      const customer = userMap.get(booking.customerId);
      const provider = providerMap.get(booking.providerId);
      const providerUser = provider ? userMap.get(provider.userId) : null;
      return {
        ...booking,
        hasReview: reviewedBookingIds.has(booking._id),
        customer: customer
          ? { _id: customer._id, name: customer.name, email: customer.email, phone: customer.phone }
          : null,
        provider: provider
          ? {
              _id: provider._id,
              userId: provider.userId,
              category: provider.category,
              verificationStatus: provider.verificationStatus,
              name: providerUser?.name || 'Service Provider',
              phone: providerUser?.phone || '',
              profileImage: providerUser?.profileImage || '',
            }
          : null,
      };
    });
}

export async function createBooking(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }

  const providerId = asTrimmedString(req.body?.providerId, 60);
  const serviceName = asTrimmedString(req.body?.serviceName, 120);
  const bookingDate = asTrimmedString(req.body?.bookingDate, 20);
  const timeSlot = asTrimmedString(req.body?.timeSlot, 40);
  const address = asTrimmedString(req.body?.address, 400);
  const description = asTrimmedString(req.body?.description, 1500);

  if (!providerId || !serviceName || !bookingDate || !timeSlot || !address || !description) {
    res.status(400).json({ success: false, message: 'Please complete all required booking fields.' });
    return;
  }

  if (!isValidDateYMD(bookingDate)) {
    res.status(400).json({ success: false, message: 'Please choose a valid booking date (YYYY-MM-DD).' });
    return;
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  if (bookingDate < todayStr) {
    res.status(400).json({ success: false, message: 'Booking date cannot be in the past.' });
    return;
  }

  if (!ALLOWED_TIME_SLOTS.includes(timeSlot)) {
    res.status(400).json({ success: false, message: 'Please select a valid available time slot.' });
    return;
  }

  const provider = await db.findById('providers', providerId);
  if (!provider) {
    res.status(404).json({ success: false, message: 'Selected service provider was not found.' });
    return;
  }

  const providerUser = await db.findById('users', provider.userId);
  if (!providerUser || !providerUser.isActive) {
    res.status(400).json({ success: false, message: 'This provider is not currently accepting bookings.' });
    return;
  }

  if (provider.userId === req.user._id) {
    res.status(400).json({ success: false, message: 'You cannot book your own service listing.' });
    return;
  }

  // Prevent conflicting active bookings for the same provider, date, and time slot
  const conflict = await db.findOne(
    'bookings',
    (b) =>
      b.providerId === providerId &&
      b.bookingDate === bookingDate &&
      b.timeSlot === timeSlot &&
      ['pending', 'accepted', 'in_progress'].includes(b.bookingStatus)
  );
  if (conflict) {
    res.status(409).json({
      success: false,
      message: 'This time slot is already booked for this provider. Please select another date or time slot.',
    });
    return;
  }

  // Derive authoritative price from the provider's configured service menu (never blindly trust arbitrary negative/0 client prices)
  const matchedService = provider.servicesOffered.find(
    (s) => s.name.toLowerCase() === serviceName.toLowerCase()
  );
  const price = matchedService ? matchedService.price : provider.startingPrice || 50;

  const serviceCat = await db.findOne(
    'services',
    (s) => s.category.toLowerCase() === provider.category.toLowerCase()
  );

  const now = new Date().toISOString();
  const bookingCode = `LC-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  const booking = await db.insertOne('bookings', {
    bookingCode,
    customerId: req.user._id,
    providerId: provider._id,
    serviceId: serviceCat?._id,
    serviceName: matchedService ? matchedService.name : serviceName,
    bookingDate,
    timeSlot,
    address,
    description,
    price,
    bookingStatus: 'pending',
    paymentMethod: 'cash_on_completion',
    paymentStatus: 'pending',
    cancellationReason: '',
    updatedAt: now,
  });

  await db.insertOne('notifications', {
    userId: provider.userId,
    title: 'New Booking Request',
    message: `${req.user.name} requested ${booking.serviceName} on ${bookingDate} (${timeSlot}).`,
    type: 'booking',
    isRead: false,
  });

  await db.insertOne('notifications', {
    userId: req.user._id,
    title: 'Booking Submitted',
    message: `Booking ${bookingCode} with ${providerUser.name} is pending confirmation.`,
    type: 'booking',
    isRead: false,
  });

  const [enriched] = await enrichBookings([booking]);
  res.status(201).json({
    success: true,
    message: 'Booking request submitted successfully.',
    booking: enriched,
  });
}

export async function getMyBookings(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }
  const bookings = await db.findAll('bookings', (b) => b.customerId === req.user!._id);
  const enriched = await enrichBookings(bookings);
  res.json({ success: true, bookings: enriched });
}

export async function getProviderBookings(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }
  const provider = await db.findOne('providers', (p) => p.userId === req.user!._id);
  if (!provider) {
    res.json({ success: true, bookings: [] });
    return;
  }
  const bookings = await db.findAll('bookings', (b) => b.providerId === provider._id);
  const enriched = await enrichBookings(bookings);
  res.json({ success: true, bookings: enriched });
}

export async function getBookingById(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }
  const booking = await db.findById('bookings', String(req.params.id));
  if (!booking) {
    res.status(404).json({ success: false, message: 'Booking not found.' });
    return;
  }

  const provider = await db.findById('providers', booking.providerId);
  const isOwner = booking.customerId === req.user._id;
  const isAssignedProvider = provider?.userId === req.user._id;
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isAssignedProvider && !isAdmin) {
    res.status(403).json({ success: false, message: 'You do not have permission to view this booking.' });
    return;
  }

  const [enriched] = await enrichBookings([booking]);
  res.json({ success: true, booking: enriched });
}

export async function updateBookingStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }
  const id = String(req.params.id);
  const nextStatus = asTrimmedString(req.body?.status, 30) as BookingStatus;
  const paymentStatusInput = asTrimmedString(req.body?.paymentStatus, 20);

  const booking = await db.findById('bookings', id);
  if (!booking) {
    res.status(404).json({ success: false, message: 'Booking not found.' });
    return;
  }

  const provider = await db.findById('providers', booking.providerId);
  const isAssignedProvider = provider?.userId === req.user._id;
  const isAdmin = req.user.role === 'admin';

  if (!isAssignedProvider && !isAdmin) {
    res.status(403).json({ success: false, message: 'Only the assigned provider or an administrator can update booking status.' });
    return;
  }

  const allowedTransitions: Record<BookingStatus, BookingStatus[]> = {
    pending: ['accepted', 'rejected'],
    accepted: ['in_progress', 'completed', 'cancelled'],
    in_progress: ['completed', 'cancelled'],
    completed: [],
    rejected: [],
    cancelled: [],
  };

  if (!isAdmin && !allowedTransitions[booking.bookingStatus].includes(nextStatus)) {
    res.status(400).json({
      success: false,
      message: `Cannot change booking from "${booking.bookingStatus}" to "${nextStatus}".`,
    });
    return;
  }

  let paymentStatus = booking.paymentStatus;
  if (nextStatus === 'completed') {
    paymentStatus = paymentStatusInput === 'pending' ? 'pending' : 'paid';
  } else if (nextStatus === 'rejected' || nextStatus === 'cancelled') {
    paymentStatus = 'cancelled';
  }

  const updated = await db.updateById('bookings', id, {
    bookingStatus: nextStatus,
    paymentStatus,
    updatedAt: new Date().toISOString(),
  });

  await db.insertOne('notifications', {
    userId: booking.customerId,
    title: 'Booking Status Updated',
    message: `Your booking ${booking.bookingCode} is now marked as ${nextStatus.replace('_', ' ')}.`,
    type: 'booking',
    isRead: false,
  });

  const [enriched] = updated ? await enrichBookings([updated]) : [null];
  res.json({
    success: true,
    message: `Booking status updated to ${nextStatus.replace('_', ' ')}.`,
    booking: enriched,
  });
}

export async function cancelBooking(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }
  const id = String(req.params.id);
  const reason = asTrimmedString(req.body?.reason, 300);

  const booking = await db.findById('bookings', id);
  if (!booking) {
    res.status(404).json({ success: false, message: 'Booking not found.' });
    return;
  }

  const provider = await db.findById('providers', booking.providerId);
  const isOwner = booking.customerId === req.user._id;
  const isAssignedProvider = provider?.userId === req.user._id;
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isAssignedProvider && !isAdmin) {
    res.status(403).json({ success: false, message: 'You do not have permission to cancel this booking.' });
    return;
  }

  if (!['pending', 'accepted'].includes(booking.bookingStatus)) {
    res.status(400).json({
      success: false,
      message: 'Only pending or accepted bookings can be cancelled.',
    });
    return;
  }

  const updated = await db.updateById('bookings', id, {
    bookingStatus: 'cancelled',
    paymentStatus: 'cancelled',
    cancellationReason: reason || 'Cancelled by user',
    updatedAt: new Date().toISOString(),
  });

  const notifyUserId = isOwner && provider ? provider.userId : booking.customerId;
  await db.insertOne('notifications', {
    userId: notifyUserId,
    title: 'Booking Cancelled',
    message: `Booking ${booking.bookingCode} was cancelled.${reason ? ` Reason: ${reason}` : ''}`,
    type: 'booking',
    isRead: false,
  });

  const [enriched] = updated ? await enrichBookings([updated]) : [null];
  res.json({ success: true, message: 'Booking cancelled successfully.', booking: enriched });
}

export async function getBookedSlots(req: AuthenticatedRequest, res: Response): Promise<void> {
  const providerId = asTrimmedString(req.query.providerId, 60);
  const bookingDate = asTrimmedString(req.query.bookingDate, 20);
  if (!providerId || !isValidDateYMD(bookingDate)) {
    res.json({ success: true, bookedSlots: [], availableSlots: ALLOWED_TIME_SLOTS });
    return;
  }
  const active = await db.findAll(
    'bookings',
    (b) =>
      b.providerId === providerId &&
      b.bookingDate === bookingDate &&
      ['pending', 'accepted', 'in_progress'].includes(b.bookingStatus)
  );
  const bookedSlots = active.map((b) => b.timeSlot);
  res.json({
    success: true,
    bookedSlots,
    availableSlots: ALLOWED_TIME_SLOTS,
  });
}
