import React, { useEffect, useState, useCallback } from 'react';
import { Link, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  Bookmark,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  LayoutDashboard,
  Search,
  Settings,
  Star,
  Upload,
  User as UserIcon,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { DashboardLayout, SidebarNavItem } from '../../layouts/DashboardLayout';
import { api, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Booking, BookingStatus, NotificationItem, Provider, Review } from '../../types';
import { BookingStatusLabel } from '../../components/StatusLabel';
import { ProviderCard } from '../../components/ProviderCard';
import { ConfirmModal } from '../../components/ConfirmModal';

const CUSTOMER_NAV: SidebarNavItem[] = [
  { label: 'Overview', to: '/customer', icon: LayoutDashboard, end: true },
  { label: 'My Bookings', to: '/customer/bookings', icon: Calendar },
  { label: 'Saved Providers', to: '/customer/saved', icon: Bookmark },
  { label: 'My Reviews', to: '/customer/reviews', icon: Star },
  { label: 'My Profile', to: '/customer/profile', icon: UserIcon },
  { label: 'Settings', to: '/customer/settings', icon: Settings },
];

function BookingProgressStepper({ status }: { status: BookingStatus }) {
  if (status === 'cancelled' || status === 'rejected') {
    return (
      <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
        This booking is currently{' '}
        <span className="font-semibold text-slate-900 capitalize">{status}</span> and is no longer
        active.
      </div>
    );
  }

  const steps: Array<{ key: BookingStatus; label: string }> = [
    { key: 'pending', label: 'Requested' },
    { key: 'accepted', label: 'Accepted' },
    { key: 'in_progress', label: 'In Progress' },
    { key: 'completed', label: 'Completed' },
  ];
  const activeIdx = steps.findIndex((s) => s.key === status);

  return (
    <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Booking progress">
      {steps.map((step, idx) => {
        const isDone = idx <= activeIdx;
        const isCurrent = idx === activeIdx;
        return (
          <li
            key={step.key}
            className={`rounded-lg border px-3.5 py-2.5 text-xs ${
              isCurrent
                ? 'border-blue-600 bg-blue-50 text-blue-800 font-semibold'
                : isDone
                ? 'border-emerald-200 bg-emerald-50/60 text-emerald-800 font-medium'
                : 'border-slate-200 bg-slate-50 text-slate-500'
            }`}
          >
            <span className="font-mono text-[11px] opacity-75">0{idx + 1}</span>
            <p className="mt-0.5">{step.label}</p>
          </li>
        );
      })}
    </ol>
  );
}

function CustomerOverview() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/bookings/my'), api.get('/notifications')])
      .then(([bRes, nRes]) => {
        setBookings(bRes.data.bookings || []);
        setNotifications(nRes.data.notifications || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const upcomingCount = bookings.filter((b) =>
    ['pending', 'accepted', 'in_progress'].includes(b.bookingStatus)
  ).length;
  const completedCount = bookings.filter((b) => b.bookingStatus === 'completed').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Customer Overview</h1>
        <p className="mt-1 text-sm text-slate-600">
          Track your service appointments, upcoming visits, and account activity.
        </p>
      </div>

      {/* Stat Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Bookings</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {loading ? '—' : bookings.length}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Upcoming Bookings</p>
          <p className="mt-2 text-2xl font-bold text-blue-600 tabular-nums">
            {loading ? '—' : upcomingCount}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Completed Bookings</p>
          <p className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums">
            {loading ? '—' : completedCount}
          </p>
        </div>
      </div>

      {/* Recent Bookings + Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-7 rounded-lg border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Recent Bookings</h2>
            <Link
              to="/customer/bookings"
              className="text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              View all
            </Link>
          </div>
          {loading ? (
            <div className="space-y-3">
              <div className="h-14 animate-pulse rounded bg-slate-100" />
              <div className="h-14 animate-pulse rounded bg-slate-100" />
            </div>
          ) : bookings.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm font-medium text-slate-900">No bookings yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Explore verified local professionals and schedule your first service.
              </p>
              <Link
                to="/services"
                className="mt-4 inline-flex rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
              >
                Explore Services
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {bookings.slice(0, 5).map((booking) => (
                <Link
                  key={booking._id}
                  to={`/customer/bookings/${booking._id}`}
                  className="flex items-center justify-between gap-4 py-3.5 hover:bg-slate-50 -mx-3 px-3 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {booking.serviceName}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                      {booking.provider?.name} · {booking.bookingDate} · {booking.timeSlot}
                    </p>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <BookingStatusLabel status={booking.bookingStatus} />
                    <p className="text-xs font-semibold text-slate-900 tabular-nums">
                      ${booking.price}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2 mb-4">
            <Bell className="h-4 w-4 text-slate-500" />
            <h2 className="text-base font-semibold text-slate-900">Recent Activity</h2>
          </div>
          {notifications.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No recent notifications.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {notifications.slice(0, 6).map((notif) => (
                <div key={notif._id} className="py-3">
                  <p className="text-sm font-medium text-slate-900">{notif.title}</p>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{notif.message}</p>
                  <time className="text-[11px] text-slate-400 tabular-nums mt-1 block">
                    {new Date(notif.createdAt).toLocaleString()}
                  </time>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function CustomerBookingsList() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/bookings/my');
      setBookings(data.bookings || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleConfirmCancel = async (reason: string) => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await api.patch(`/bookings/${cancelTarget._id}/cancel`, {
        reason: reason || 'Cancelled by customer',
      });
      toast.success('Booking cancelled.');
      setCancelTarget(null);
      loadBookings();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  const q = searchTerm.trim().toLowerCase();
  const filtered = bookings.filter((b) => {
    if (filter !== 'all' && b.bookingStatus !== filter) return false;
    if (!q) return true;
    return [b.bookingCode, b.serviceName, b.provider?.name || '', b.provider?.category || '']
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Bookings</h1>
          <p className="mt-1 text-sm text-slate-600">
            View booking history, track live status, cancel eligible requests, or leave reviews.
          </p>
        </div>
        <Link
          to="/services"
          className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 whitespace-nowrap"
        >
          Book New Service
        </Link>
      </div>

      {/* Search + Status Filter Tabs */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {['all', 'pending', 'accepted', 'in_progress', 'completed', 'cancelled', 'rejected'].map(
            (status) => (
              <button
                key={status}
                type="button"
                onClick={() => setFilter(status)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize whitespace-nowrap transition-colors ${
                  filter === status
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {status.replace('_', ' ')}
              </button>
            )
          )}
        </div>

        <div className="relative w-full sm:w-64 shrink-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search booking code or provider"
            aria-label="Search bookings"
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-lg border border-slate-200 bg-white" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-900">No bookings match this view</p>
          <p className="mt-1 text-xs text-slate-500">
            {bookings.length > 0
              ? 'Try clearing your search term or selecting "All" status.'
              : 'Browse local services to schedule an appointment with a trusted provider.'}
          </p>
        </div>
      ) : (
        <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Booking</th>
                  <th className="px-4 py-3">Provider</th>
                  <th className="px-4 py-3">Schedule</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Estimate</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-900">{b.serviceName}</p>
                      <p className="font-mono text-xs text-slate-500">{b.bookingCode}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-800">{b.provider?.name}</p>
                      <p className="text-xs text-slate-500">{b.provider?.category}</p>
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-slate-700">
                      <p>{b.bookingDate}</p>
                      <p className="text-xs text-slate-500">{b.timeSlot}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <BookingStatusLabel status={b.bookingStatus} />
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold text-slate-900 tabular-nums">
                      ${b.price}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-2">
                      <Link
                        to={`/customer/bookings/${b._id}`}
                        className="inline-flex rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Details
                      </Link>
                      {['pending', 'accepted'].includes(b.bookingStatus) && (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(b)}
                          className="inline-flex rounded-md border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                        >
                          Cancel
                        </button>
                      )}
                      {b.bookingStatus === 'completed' && !b.hasReview && (
                        <Link
                          to={`/customer/bookings/${b._id}`}
                          className="inline-flex rounded-md bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700"
                        >
                          Leave Review
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Booking"
        description={
          cancelTarget
            ? `Are you sure you want to cancel booking ${cancelTarget.bookingCode} (${cancelTarget.serviceName})?`
            : ''
        }
        confirmLabel="Cancel Booking"
        tone="danger"
        withReasonInput
        reasonLabel="Cancellation reason (optional)"
        reasonPlaceholder="Let the provider know why you need to cancel..."
        busy={cancelling}
        onCancel={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
      />
    </div>
  );
}

function CustomerBookingDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadBooking = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/bookings/${id}`);
      setBooking(data.booking);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  const handleConfirmCancel = async (reason: string) => {
    if (!booking) return;
    setCancelling(true);
    try {
      await api.patch(`/bookings/${booking._id}/cancel`, {
        reason: reason || 'Cancelled by customer',
      });
      toast.success('Booking cancelled.');
      setCancelModalOpen(false);
      loadBooking();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking) return;
    if (comment.trim().length < 5) {
      toast.error('Please write at least 5 characters for your review.');
      return;
    }
    setSubmittingReview(true);
    try {
      await api.post('/reviews', {
        bookingId: booking._id,
        rating,
        comment: comment.trim(),
      });
      toast.success('Review published! Thank you for your feedback.');
      setComment('');
      loadBooking();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return <div className="h-64 animate-pulse rounded-lg border border-slate-200 bg-white" />;
  }

  if (!booking) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 text-center">
        <p className="text-sm font-medium text-slate-900">Booking not found</p>
        <button
          type="button"
          onClick={() => navigate('/customer/bookings')}
          className="mt-4 rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700"
        >
          Back to My Bookings
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        to="/customer/bookings"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to My Bookings
      </Link>

      <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <p className="font-mono text-xs text-slate-500">{booking.bookingCode}</p>
            <h1 className="mt-1 text-xl font-bold text-slate-900">{booking.serviceName}</h1>
          </div>
          <BookingStatusLabel status={booking.bookingStatus} />
        </div>

        <BookingProgressStepper status={booking.bookingStatus} />

        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
          <div>
            <dt className="text-xs text-slate-500">Service Provider</dt>
            <dd className="mt-1 font-medium text-slate-900">
              {booking.provider ? (
                <Link
                  to={`/providers/${booking.provider._id}`}
                  className="text-blue-600 hover:underline"
                >
                  {booking.provider.name}
                </Link>
              ) : (
                'Provider'
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Date & Time Slot</dt>
            <dd className="mt-1 font-medium text-slate-900 tabular-nums">
              {booking.bookingDate} · {booking.timeSlot}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Service Address</dt>
            <dd className="mt-1 text-slate-800">{booking.address}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Payment Method & Status</dt>
            <dd className="mt-1 text-slate-800">
              Cash / Pay on Completion ·{' '}
              <span className="capitalize font-medium">{booking.paymentStatus}</span> (
              <span className="font-semibold tabular-nums">${booking.price}</span>)
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs text-slate-500">Problem Description</dt>
            <dd className="mt-1 text-slate-700 leading-relaxed">{booking.description}</dd>
          </div>
          {booking.cancellationReason && (
            <div className="sm:col-span-2">
              <dt className="text-xs text-slate-500">Cancellation Note</dt>
              <dd className="mt-1 text-slate-700">{booking.cancellationReason}</dd>
            </div>
          )}
        </dl>

        {['pending', 'accepted'].includes(booking.bookingStatus) && (
          <div className="border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setCancelModalOpen(true)}
              className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
            >
              Cancel Booking
            </button>
          </div>
        )}
      </div>

      {/* Review Submission Form for Completed Bookings */}
      {booking.bookingStatus === 'completed' && !booking.hasReview && (
        <form
          onSubmit={handleReviewSubmit}
          className="rounded-lg border border-slate-200 bg-white p-6 space-y-4"
        >
          <div>
            <h2 className="text-base font-semibold text-slate-900">Rate Your Experience</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Share honest feedback about {booking.provider?.name}&apos;s work to help other local
              customers.
            </p>
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-800 mb-2">Rating</span>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={`Rate ${star} stars`}
                  className="p-1 rounded hover:bg-slate-100"
                >
                  <Star
                    className={`h-6 w-6 ${
                      star <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
              <span className="ml-2 text-sm font-medium text-slate-700 tabular-nums">
                {rating} / 5
              </span>
            </div>
          </div>

          <div>
            <label htmlFor="review-comment" className="block text-sm font-medium text-slate-800">
              Your Review
            </label>
            <textarea
              id="review-comment"
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Was the provider punctual, professional, and transparent with pricing?"
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              required
            />
          </div>

          <button
            type="submit"
            disabled={submittingReview}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {submittingReview ? 'Submitting...' : 'Submit Review'}
          </button>
        </form>
      )}

      {booking.bookingStatus === 'completed' && booking.hasReview && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 flex items-center gap-2.5 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>You have already published a review for this completed booking.</span>
        </div>
      )}

      <ConfirmModal
        open={cancelModalOpen}
        title="Cancel Booking"
        description={`Are you sure you want to cancel booking ${booking.bookingCode}? The provider will be notified immediately.`}
        confirmLabel="Cancel Booking"
        tone="danger"
        withReasonInput
        reasonLabel="Cancellation reason (optional)"
        reasonPlaceholder="e.g. Schedule changed, issue resolved..."
        busy={cancelling}
        onCancel={() => setCancelModalOpen(false)}
        onConfirm={handleConfirmCancel}
      />
    </div>
  );
}

function CustomerSavedProviders() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  const loadSaved = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/providers/saved/my');
      setProviders(data.savedProviders || []);
    } catch {
      setProviders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSaved();
  }, [loadSaved]);

  const handleUnsave = async (providerId: string) => {
    try {
      await api.post(`/providers/saved/${providerId}`);
      toast.success('Removed from saved providers.');
      loadSaved();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const q = searchTerm.trim().toLowerCase();
  const filtered = q
    ? providers.filter((p) =>
        [p.user.name, p.category, ...p.serviceAreas].join(' ').toLowerCase().includes(q)
      )
    : providers;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Saved Providers</h1>
          <p className="mt-1 text-sm text-slate-600">
            Keep track of trusted local professionals you want to hire again.
          </p>
        </div>
        {providers.length > 0 && (
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter saved providers"
              aria-label="Filter saved providers"
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <div className="h-80 animate-pulse rounded-lg border border-slate-200 bg-white" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-10 text-center">
          <Bookmark className="mx-auto h-7 w-7 text-slate-400" />
          <p className="mt-3 text-sm font-medium text-slate-900">
            {providers.length > 0 ? 'No saved providers match your search' : 'No saved providers yet'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Click &ldquo;Save Provider&rdquo; on any provider profile page to bookmark them here.
          </p>
          <Link
            to="/services"
            className="mt-4 inline-flex rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
          >
            Browse Providers
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((provider) => (
            <div key={provider._id} className="space-y-2">
              <ProviderCard provider={provider} />
              <button
                type="button"
                onClick={() => handleUnsave(provider._id)}
                className="w-full rounded-lg border border-slate-200 bg-white py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Remove from Saved
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function CustomerReviewsList() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/reviews/my')
      .then((res) => setReviews(res.data.reviews || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Reviews</h1>
        <p className="mt-1 text-sm text-slate-600">
          Reviews you have published after completing bookings.
        </p>
      </div>

      {loading ? (
        <div className="h-40 animate-pulse rounded-lg border border-slate-200 bg-white" />
      ) : reviews.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-10 text-center">
          <Clock className="mx-auto h-7 w-7 text-slate-400" />
          <p className="mt-3 text-sm font-medium text-slate-900">No reviews submitted yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Once a booking is marked completed, you can rate and review the service provider from
            your Booking Details page.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((rev) => (
            <article key={rev._id} className="rounded-lg border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">{rev.providerName}</h3>
                  <p className="text-xs text-slate-500">
                    {rev.serviceName} · {rev.providerCategory}
                  </p>
                </div>
                <time className="text-xs text-slate-400 tabular-nums">
                  {new Date(rev.createdAt).toLocaleDateString()}
                </time>
              </div>
              <div className="mt-2 flex items-center gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-4 w-4 ${
                      i < rev.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                    }`}
                  />
                ))}
              </div>
              <p className="mt-2 text-sm text-slate-700 leading-relaxed">{rev.comment}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function AccountProfileSection() {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/auth/profile', { name, phone, address });
      await refreshUser();
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('image', file);
    setUploading(true);
    try {
      await api.post('/providers/upload-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await refreshUser();
      toast.success('Profile photo updated.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Profile</h1>
        <p className="mt-1 text-sm text-slate-600">
          Keep your contact details and default service address up to date.
        </p>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-6">
        <div className="flex items-center gap-4 border-b border-slate-100 pb-5">
          {user?.profileImage ? (
            <img
              src={user.profileImage}
              alt={user.name}
              referrerPolicy="no-referrer"
              className="h-16 w-16 rounded-full object-cover border border-slate-200"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-600 border border-slate-200">
              <UserIcon className="h-6 w-6" />
            </div>
          )}
          <div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
              <Upload className="h-3.5 w-3.5" />
              <span>{uploading ? 'Uploading...' : 'Upload Photo'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handlePhotoUpload}
                disabled={uploading}
              />
            </label>
            <p className="mt-1 text-xs text-slate-500">JPG, PNG, or WEBP up to 5 MB.</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-800">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800">Email Address</label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800">Phone Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800">Address</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street, city, state"
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function AccountSettingsSection() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [saving, setSaving] = useState(false);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      await api.put('/auth/password', { currentPassword, newPassword });
      toast.success('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Account Settings</h1>
        <p className="mt-1 text-sm text-slate-600">Manage your password and account security.</p>
      </div>

      <form
        onSubmit={handlePasswordChange}
        className="rounded-lg border border-slate-200 bg-white p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Change Password</h2>
          <button
            type="button"
            onClick={() => setShowPasswords((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {showPasswords ? 'Hide' : 'Show'}
          </button>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-800">Current Password</label>
          <input
            type={showPasswords ? 'text' : 'password'}
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-800">New Password</label>
          <input
            type={showPasswords ? 'text' : 'password'}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            minLength={8}
            className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-800">Confirm New Password</label>
          <input
            type={showPasswords ? 'text' : 'password'}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {saving ? 'Updating...' : 'Update Password'}
        </button>
      </form>
    </div>
  );
}

export function CustomerDashboard() {
  return (
    <DashboardLayout portalTitle="Customer Portal" navItems={CUSTOMER_NAV}>
      <Routes>
        <Route index element={<CustomerOverview />} />
        <Route path="bookings" element={<CustomerBookingsList />} />
        <Route path="bookings/:id" element={<CustomerBookingDetails />} />
        <Route path="saved" element={<CustomerSavedProviders />} />
        <Route path="reviews" element={<CustomerReviewsList />} />
        <Route path="profile" element={<AccountProfileSection />} />
        <Route path="settings" element={<AccountSettingsSection />} />
      </Routes>
    </DashboardLayout>
  );
}
