import React, { useEffect, useState, useCallback } from 'react';
import { Route, Routes } from 'react-router-dom';
import {
  BarChart3,
  Briefcase,
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  LayoutDashboard,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { DashboardLayout, SidebarNavItem } from '../../layouts/DashboardLayout';
import { api, getApiErrorMessage } from '../../services/api';
import {
  Booking,
  Provider,
  Review,
  ServiceCategory,
  User,
  VerificationRecord,
} from '../../types';
import { BookingStatusLabel, VerificationStatusLabel } from '../../components/StatusLabel';
import { ConfirmModal } from '../../components/ConfirmModal';
import { AccountProfileSection, AccountSettingsSection } from '../customer/CustomerDashboard';

const ADMIN_NAV: SidebarNavItem[] = [
  { label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Customers', to: '/admin/customers', icon: Users },
  { label: 'Service Providers', to: '/admin/providers', icon: Briefcase },
  { label: 'Provider Verification', to: '/admin/verifications', icon: ShieldCheck },
  { label: 'Services & Categories', to: '/admin/categories', icon: FolderKanban },
  { label: 'Bookings', to: '/admin/bookings', icon: Calendar },
  { label: 'Reviews', to: '/admin/reviews', icon: MessageSquare },
  { label: 'Reports', to: '/admin/reports', icon: BarChart3 },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
];

interface AdminDashboardData {
  stats: {
    totalCustomers: number;
    totalProviders: number;
    verifiedProviders: number;
    pendingVerifications: number;
    totalBookings: number;
    activeBookings: number;
    completedBookings: number;
    totalReviews: number;
    totalCategories: number;
    contactMessagesCount: number;
    completedVolume: number;
  };
  databaseMode: string;
  categoryBreakdown: Array<{ category: string; providers: number; bookings: number }>;
}

function AdminOverview() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const s = data?.stats;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Admin Overview</h1>
        <p className="mt-1 text-sm text-slate-600">
          Live platform metrics, provider verification queue, and booking operations.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Customers</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {loading ? '—' : s?.totalCustomers ?? 0}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Providers</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {loading ? '—' : s?.totalProviders ?? 0}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Verified Providers</p>
          <p className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums">
            {loading ? '—' : s?.verifiedProviders ?? 0}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Pending Verifications</p>
          <p className="mt-2 text-2xl font-bold text-amber-600 tabular-nums">
            {loading ? '—' : s?.pendingVerifications ?? 0}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Bookings</p>
          <p className="mt-2 text-2xl font-bold text-blue-600 tabular-nums">
            {loading ? '—' : s?.totalBookings ?? 0}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Completed Bookings</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {loading ? '—' : s?.completedBookings ?? 0}
          </p>
        </div>
      </div>

      {data && (
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Category Supply & Demand</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-2.5">Category</th>
                  <th className="px-4 py-2.5 text-right">Listed Providers</th>
                  <th className="px-4 py-2.5 text-right">Total Bookings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.categoryBreakdown.map((row) => (
                  <tr key={row.category}>
                    <td className="px-4 py-2.5 font-medium text-slate-900">{row.category}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">
                      {row.providers}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">
                      {row.bookings}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function AdminCustomersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const [loading, setLoading] = useState(true);
  const [confirmUser, setConfirmUser] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/users', { params: { role: 'customer' } });
      setUsers(data.users || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleConfirmToggle = async () => {
    if (!confirmUser) return;
    setBusy(true);
    try {
      await api.patch(`/admin/users/${confirmUser._id}/status`, { isActive: !confirmUser.isActive });
      toast.success(
        confirmUser.isActive ? 'Customer account suspended.' : 'Customer account activated.'
      );
      setConfirmUser(null);
      loadUsers();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const q = searchTerm.trim().toLowerCase();
  const filtered = users.filter((u) => {
    if (statusFilter === 'active' && !u.isActive) return false;
    if (statusFilter === 'suspended' && u.isActive) return false;
    if (!q) return true;
    return [u.name, u.email, u.phone || ''].join(' ').toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Customers</h1>
        <p className="mt-1 text-sm text-slate-600">
          Search registered customer accounts and manage account access.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1.5">
          {(['all', 'active', 'suspended'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                statusFilter === st
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search name, email, or phone"
            aria-label="Search customers"
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        {loading ? (
          <div className="p-8 h-32 animate-pulse" />
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No customer accounts match this view.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3 text-right">Bookings</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700 tabular-nums">{u.phone || '—'}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                      {u.bookingsCount ?? 0}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium">
                      <span className={u.isActive ? 'text-emerald-700' : 'text-red-700'}>
                        {u.isActive ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setConfirmUser(u)}
                        className={`rounded-md border px-3 py-1 text-xs font-medium ${
                          u.isActive
                            ? 'border-red-200 text-red-700 hover:bg-red-50'
                            : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                        }`}
                      >
                        {u.isActive ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(confirmUser)}
        title={confirmUser?.isActive ? 'Suspend Customer Account' : 'Activate Customer Account'}
        description={
          confirmUser
            ? confirmUser.isActive
              ? `Suspend ${confirmUser.name} (${confirmUser.email})? They will be unable to sign in or book services until reactivated.`
              : `Reactivate ${confirmUser.name} (${confirmUser.email})?`
            : ''
        }
        confirmLabel={confirmUser?.isActive ? 'Suspend Account' : 'Activate Account'}
        tone={confirmUser?.isActive ? 'danger' : 'primary'}
        busy={busy}
        onCancel={() => setConfirmUser(null)}
        onConfirm={handleConfirmToggle}
      />
    </div>
  );
}

function AdminProvidersPage() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [verificationFilter, setVerificationFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [confirmProvider, setConfirmProvider] = useState<Provider | null>(null);
  const [busy, setBusy] = useState(false);

  const loadProviders = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/providers');
      setProviders(data.providers || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProviders();
  }, [loadProviders]);

  const handleConfirmToggle = async () => {
    if (!confirmProvider?.user) return;
    setBusy(true);
    try {
      await api.patch(`/admin/users/${confirmProvider.user._id}/status`, {
        isActive: !confirmProvider.user.isActive,
      });
      toast.success(
        confirmProvider.user.isActive
          ? 'Provider account suspended.'
          : 'Provider account activated.'
      );
      setConfirmProvider(null);
      loadProviders();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const q = searchTerm.trim().toLowerCase();
  const filtered = providers.filter((p) => {
    if (verificationFilter !== 'all' && p.verificationStatus !== verificationFilter) return false;
    if (!q) return true;
    return [p.user?.name || '', p.user?.email || '', p.category]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Service Providers</h1>
        <p className="mt-1 text-sm text-slate-600">
          Review registered professionals, verification status, and account activity.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {['all', 'approved', 'pending', 'unsubmitted', 'rejected'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setVerificationFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize whitespace-nowrap transition-colors ${
                verificationFilter === st
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search provider or category"
            aria-label="Search providers"
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        {loading ? (
          <div className="p-8 h-32 animate-pulse" />
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No providers match this filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Provider</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Verification</th>
                  <th className="px-4 py-3 text-right">Bookings</th>
                  <th className="px-4 py-3">Account</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">
                        {p.user?.name}{' '}
                        {p.isSample && (
                          <span className="text-xs font-normal text-slate-400">(Sample)</span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500">{p.user?.email}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{p.category}</td>
                    <td className="px-4 py-3">
                      <VerificationStatusLabel status={p.verificationStatus} />
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                      {p.bookingsCount ?? 0}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium">
                      <span className={p.user?.isActive ? 'text-emerald-700' : 'text-red-700'}>
                        {p.user?.isActive ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setConfirmProvider(p)}
                        className={`rounded-md border px-3 py-1 text-xs font-medium ${
                          p.user?.isActive
                            ? 'border-red-200 text-red-700 hover:bg-red-50'
                            : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                        }`}
                      >
                        {p.user?.isActive ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(confirmProvider)}
        title={
          confirmProvider?.user?.isActive ? 'Suspend Provider Account' : 'Activate Provider Account'
        }
        description={
          confirmProvider
            ? confirmProvider.user?.isActive
              ? `Suspend ${confirmProvider.user.name}? Their profile will be hidden from public search until reactivated.`
              : `Reactivate ${confirmProvider.user?.name}? Their profile will become visible again.`
            : ''
        }
        confirmLabel={confirmProvider?.user?.isActive ? 'Suspend Provider' : 'Activate Provider'}
        tone={confirmProvider?.user?.isActive ? 'danger' : 'primary'}
        busy={busy}
        onCancel={() => setConfirmProvider(null)}
        onConfirm={handleConfirmToggle}
      />
    </div>
  );
}

function AdminVerificationsPage() {
  const [records, setRecords] = useState<VerificationRecord[]>([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [previewDoc, setPreviewDoc] = useState<{ url: string; mime: string; name: string } | null>(
    null
  );

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/verifications', { params: { status: filter } });
      setRecords(data.verifications || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  useEffect(() => {
    return () => {
      if (previewDoc) URL.revokeObjectURL(previewDoc.url);
    };
  }, [previewDoc]);

  const handleViewDocument = async (record: VerificationRecord) => {
    if (!record.hasUploadedFile) {
      toast('This sample development record does not have an uploaded file attached.');
      return;
    }
    try {
      const response = await api.get(`/verification/document/${record._id}`, {
        responseType: 'blob',
      });
      const blobUrl = URL.createObjectURL(response.data);
      if (previewDoc) URL.revokeObjectURL(previewDoc.url);
      setPreviewDoc({
        url: blobUrl,
        mime: record.documentMimeType,
        name: record.documentFileName,
      });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to load private verification document.'));
    }
  };

  const handleApprove = async (id: string) => {
    try {
      await api.patch(`/admin/verifications/${id}`, { status: 'approved' });
      toast.success('Provider verification approved. Verified badge is now active.');
      loadRecords();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleRejectSubmit = async (id: string) => {
    if (!rejectionReason.trim()) {
      toast.error('Please enter a reason for rejection.');
      return;
    }
    try {
      await api.patch(`/admin/verifications/${id}`, {
        status: 'rejected',
        rejectionReason: rejectionReason.trim(),
      });
      toast.success('Verification request rejected with feedback.');
      setRejectingId(null);
      setRejectionReason('');
      loadRecords();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Provider Verification Queue
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Inspect submitted provider details and private supporting documents before approving or
          rejecting verified status.
        </p>
      </div>

      <div className="flex items-center gap-1.5">
        {['all', 'pending', 'approved', 'rejected'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilter(st)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-medium capitalize transition-colors ${
              filter === st
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-48 animate-pulse rounded-lg border border-slate-200 bg-white" />
      ) : records.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No verification submissions match this filter.
        </div>
      ) : (
        <div className="space-y-4">
          {records.map((rec) => (
            <article key={rec._id} className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {rec.legalName}{' '}
                    {rec.provider?.isSample && (
                      <span className="text-xs font-normal text-slate-400">(Sample)</span>
                    )}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {rec.serviceCategory} · {rec.experience} yrs exp · {rec.user?.email} ·{' '}
                    {rec.phone}
                  </p>
                </div>
                <VerificationStatusLabel status={rec.status} />
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs text-slate-600 border-t border-slate-100 pt-3">
                <p>
                  <strong className="text-slate-800">Address:</strong> {rec.address}
                </p>
                <p>
                  <strong className="text-slate-800">Document Type:</strong> {rec.documentType} (
                  {rec.documentFileName})
                </p>
                {rec.rejectionReason && (
                  <p className="sm:col-span-2 text-red-700">
                    <strong>Rejection Reason:</strong> {rec.rejectionReason}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => handleViewDocument(rec)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <FileText className="h-3.5 w-3.5" />
                  View Supporting Document
                </button>

                {rec.status !== 'approved' && (
                  <button
                    type="button"
                    onClick={() => handleApprove(rec._id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve Provider
                  </button>
                )}

                {rec.status !== 'rejected' && (
                  <button
                    type="button"
                    onClick={() => {
                      setRejectingId(rejectingId === rec._id ? null : rec._id);
                      setRejectionReason('');
                    }}
                    className="rounded-lg border border-red-200 px-3.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    Reject
                  </button>
                )}
              </div>

              {rejectingId === rec._id && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <label className="block text-xs font-medium text-slate-700">
                    Rejection Reason (shown to the provider)
                  </label>
                  <input
                    type="text"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="e.g. Uploaded ID image is blurry; please re-upload a clear copy."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleRejectSubmit(rec._id)}
                      className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                    >
                      Confirm Rejection
                    </button>
                    <button
                      type="button"
                      onClick={() => setRejectingId(null)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Secure Document Preview Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-3xl rounded-lg bg-white border border-slate-200 overflow-hidden shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <p className="text-sm font-semibold text-slate-900 truncate">{previewDoc.name}</p>
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(previewDoc.url);
                  setPreviewDoc(null);
                }}
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
                aria-label="Close document preview"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-4 bg-slate-50 max-h-[75vh] overflow-auto flex justify-center">
              {previewDoc.mime === 'application/pdf' ? (
                <iframe
                  src={previewDoc.url}
                  title={previewDoc.name}
                  className="h-[65vh] w-full rounded border border-slate-200 bg-white"
                />
              ) : (
                <img
                  src={previewDoc.url}
                  alt={previewDoc.name}
                  className="max-h-[65vh] rounded border border-slate-200 object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AdminCategoriesPage() {
  const [services, setServices] = useState<ServiceCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ServiceCategory | null>(null);

  const loadServices = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/services', { params: { includeInactive: 'true' } });
      setServices(data.services || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    try {
      await api.post('/services', {
        name: name.trim(),
        category: name.trim(),
        description: description.trim(),
      });
      toast.success('Service category created.');
      setName('');
      setDescription('');
      loadServices();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (srv: ServiceCategory) => {
    setEditingId(srv._id);
    setEditName(srv.name);
    setEditDesc(srv.description);
  };

  const handleSaveEdit = async (id: string) => {
    if (!editName.trim()) {
      toast.error('Category name is required.');
      return;
    }
    setSavingEdit(true);
    try {
      await api.put(`/services/${id}`, {
        name: editName.trim(),
        category: editName.trim(),
        description: editDesc.trim(),
      });
      toast.success('Category updated.');
      setEditingId(null);
      loadServices();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleActive = async (srv: ServiceCategory) => {
    try {
      await api.put(`/services/${srv._id}`, { isActive: !srv.isActive });
      toast.success(srv.isActive ? 'Category hidden.' : 'Category activated.');
      loadServices();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/services/${deleteTarget._id}`);
      toast.success('Service category deleted.');
      setDeleteTarget(null);
      loadServices();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Services & Categories</h1>
        <p className="mt-1 text-sm text-slate-600">
          Add, edit, activate, deactivate, or remove marketplace service categories.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="rounded-lg border border-slate-200 bg-white p-5 grid grid-cols-1 gap-3 sm:grid-cols-12 items-end"
      >
        <div className="sm:col-span-4">
          <label className="block text-xs font-medium text-slate-700">Category Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Locksmith"
            required
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>
        <div className="sm:col-span-6">
          <label className="block text-xs font-medium text-slate-700">Description</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short summary of services in this category"
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={creating}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
        </div>
      </form>

      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        {loading ? (
          <div className="p-8 h-32 animate-pulse" />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3 text-right">Providers</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {services.map((srv) => (
                  <tr key={srv._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      {editingId === srv._id ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full rounded border border-slate-200 px-2.5 py-1 text-sm text-slate-900"
                          />
                          <input
                            type="text"
                            value={editDesc}
                            onChange={(e) => setEditDesc(e.target.value)}
                            className="w-full rounded border border-slate-200 px-2.5 py-1 text-xs text-slate-700"
                          />
                        </div>
                      ) : (
                        <>
                          <p className="font-medium text-slate-900">{srv.name}</p>
                          <p className="text-xs text-slate-500 line-clamp-1">{srv.description}</p>
                        </>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                      {srv.providerCount ?? 0}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium">
                      <span className={srv.isActive ? 'text-emerald-700' : 'text-slate-500'}>
                        {srv.isActive ? 'Active' : 'Hidden'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                      {editingId === srv._id ? (
                        <>
                          <button
                            type="button"
                            disabled={savingEdit}
                            onClick={() => handleSaveEdit(srv._id)}
                            className="rounded-md bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => startEdit(srv)}
                            className="inline-flex rounded-md border border-slate-200 p-1 text-slate-600 hover:bg-slate-100"
                            aria-label={`Edit ${srv.name}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(srv)}
                            className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            {srv.isActive ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(srv)}
                            className="inline-flex rounded-md border border-red-200 p-1 text-red-600 hover:bg-red-50"
                            aria-label={`Delete ${srv.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Service Category"
        description={
          deleteTarget
            ? `Permanently delete the "${deleteTarget.name}" category? Existing provider profiles will keep their category text, but it will no longer appear in the category filter list.`
            : ''
        }
        confirmLabel="Delete Category"
        tone="danger"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

function AdminBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/bookings');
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

  const handleStatusUpdate = async (id: string, status: string) => {
    setUpdatingId(id);
    try {
      await api.patch(`/bookings/${id}/status`, { status });
      toast.success(`Booking status updated to ${status.replace('_', ' ')}.`);
      loadBookings();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setUpdatingId(null);
    }
  };

  const q = searchTerm.trim().toLowerCase();
  const filtered = bookings.filter((b) => {
    if (statusFilter !== 'all' && b.bookingStatus !== statusFilter) return false;
    if (!q) return true;
    return [b.bookingCode, b.serviceName, b.customerName || '', b.providerName || '']
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">All Bookings</h1>
        <p className="mt-1 text-sm text-slate-600">
          Platform-wide booking ledger across all customers and providers.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {['all', 'pending', 'accepted', 'in_progress', 'completed', 'cancelled', 'rejected'].map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize whitespace-nowrap transition-colors ${
                  statusFilter === st
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {st.replace('_', ' ')}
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
            placeholder="Search booking, customer, provider"
            aria-label="Search bookings"
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        {loading ? (
          <div className="p-8 h-32 animate-pulse" />
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No bookings match this filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Booking</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Provider</th>
                  <th className="px-4 py-3">Schedule</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-right">Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{b.serviceName}</p>
                      <p className="font-mono text-xs text-slate-500">{b.bookingCode}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{b.customerName}</td>
                    <td className="px-4 py-3 text-slate-700">{b.providerName}</td>
                    <td className="px-4 py-3 text-xs tabular-nums text-slate-600">
                      {b.bookingDate} · {b.timeSlot}
                    </td>
                    <td className="px-4 py-3">
                      <BookingStatusLabel status={b.bookingStatus} />
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900">
                      ${b.price}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <select
                        value={b.bookingStatus}
                        disabled={updatingId === b._id}
                        aria-label={`Change status for ${b.bookingCode}`}
                        onChange={(e) => handleStatusUpdate(b._id, e.target.value)}
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-blue-600 focus:outline-none"
                      >
                        <option value="pending">Pending</option>
                        <option value="accepted">Accepted</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="rejected">Rejected</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/reviews');
      setReviews(data.reviews || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const toggleModerate = async (rev: Review) => {
    try {
      await api.patch(`/admin/reviews/${rev._id}/moderate`, { isHidden: !rev.isHidden });
      toast.success(rev.isHidden ? 'Review restored.' : 'Review hidden from public listings.');
      loadReviews();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Review Moderation</h1>
        <p className="mt-1 text-sm text-slate-600">
          Review customer feedback and hide abusive or policy-violating entries.
        </p>
      </div>

      {loading ? (
        <div className="h-32 animate-pulse rounded-lg border border-slate-200 bg-white" />
      ) : reviews.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No customer reviews have been published yet.
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((rev) => (
            <div
              key={rev._id}
              className="rounded-lg border border-slate-200 bg-white p-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
            >
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {rev.customerName} → {rev.providerName}{' '}
                  <span className="font-normal text-slate-500">({rev.rating}/5)</span>
                </p>
                <p className="mt-1 text-sm text-slate-700">{rev.comment}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {rev.serviceName} · {new Date(rev.createdAt).toLocaleDateString()} ·{' '}
                  {rev.isHidden ? 'Hidden' : 'Visible'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleModerate(rev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 shrink-0"
              >
                {rev.isHidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                {rev.isHidden ? 'Restore' : 'Hide Review'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AdminReportsPage() {
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [messages, setMessages] = useState<
    Array<{ _id: string; name: string; email: string; subject: string; message: string; createdAt: string }>
  >([]);

  useEffect(() => {
    Promise.all([api.get('/admin/dashboard'), api.get('/admin/messages')])
      .then(([dRes, mRes]) => {
        setDashboard(dRes.data);
        setMessages(mRes.data.messages || []);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Reports & Support Inbox</h1>
        <p className="mt-1 text-sm text-slate-600">
          Platform summary metrics and customer inquiries submitted via the Contact page.
        </p>
      </div>

      {dashboard && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">Completed Booking Volume</p>
            <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
              ${dashboard.stats.completedVolume}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">Active Bookings</p>
            <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
              {dashboard.stats.activeBookings}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">Storage Backend</p>
            <p className="mt-2 text-sm font-semibold text-slate-900">
              {dashboard.databaseMode === 'mongodb'
                ? 'MongoDB (Mongoose)'
                : 'Local Persistent Store (Set MONGO_URI for MongoDB)'}
            </p>
          </div>
        </div>
      )}

      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900 mb-4">Contact Support Inquiries</h2>
        {messages.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">No support inquiries received yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {messages.map((m) => (
              <div key={m._id} className="py-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">{m.subject}</p>
                  <time className="text-xs text-slate-400 tabular-nums">
                    {new Date(m.createdAt).toLocaleString()}
                  </time>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  From {m.name} ({m.email})
                </p>
                <p className="mt-2 text-sm text-slate-700">{m.message}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function AdminSettingsPage() {
  return (
    <div className="space-y-10">
      <AccountProfileSection />
      <AccountSettingsSection />
    </div>
  );
}

export function AdminDashboard() {
  return (
    <DashboardLayout portalTitle="Admin Console" navItems={ADMIN_NAV}>
      <Routes>
        <Route index element={<AdminOverview />} />
        <Route path="customers" element={<AdminCustomersPage />} />
        <Route path="providers" element={<AdminProvidersPage />} />
        <Route path="verifications" element={<AdminVerificationsPage />} />
        <Route path="categories" element={<AdminCategoriesPage />} />
        <Route path="bookings" element={<AdminBookingsPage />} />
        <Route path="reviews" element={<AdminReviewsPage />} />
        <Route path="reports" element={<AdminReportsPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
      </Routes>
    </DashboardLayout>
  );
}
