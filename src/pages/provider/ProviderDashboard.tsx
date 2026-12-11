import React, { useEffect, useState, useCallback } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import {
  Briefcase,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  LayoutDashboard,
  Pencil,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  User as UserIcon,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { DashboardLayout, SidebarNavItem } from '../../layouts/DashboardLayout';
import { api, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  Booking,
  Provider,
  ProviderServiceItem,
  Review,
  ServiceCategory,
  VerificationRecord,
  VerificationStatus,
} from '../../types';
import { BookingStatusLabel, VerificationStatusLabel } from '../../components/StatusLabel';
import { ConfirmModal } from '../../components/ConfirmModal';
import { AccountSettingsSection } from '../customer/CustomerDashboard';

const PROVIDER_NAV: SidebarNavItem[] = [
  { label: 'Overview', to: '/provider', icon: LayoutDashboard, end: true },
  { label: 'My Profile', to: '/provider/profile', icon: UserIcon },
  { label: 'Manage Services', to: '/provider/services', icon: Briefcase },
  { label: 'Booking Requests', to: '/provider/requests', icon: ClipboardList },
  { label: 'My Bookings', to: '/provider/bookings', icon: Calendar },
  { label: 'Availability', to: '/provider/availability', icon: CalendarClock },
  { label: 'Verification', to: '/provider/verification', icon: ShieldCheck },
  { label: 'Reviews', to: '/provider/reviews', icon: Star },
  { label: 'Settings', to: '/provider/settings', icon: Settings },
];

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function ProviderOverview() {
  const [provider, setProvider] = useState<Provider | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/providers/me'), api.get('/bookings/provider')])
      .then(([pRes, bRes]) => {
        setProvider(pRes.data.provider);
        setBookings(bRes.data.bookings || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const pendingRequests = bookings.filter((b) => b.bookingStatus === 'pending');
  const activeJobs = bookings.filter((b) => ['accepted', 'in_progress'].includes(b.bookingStatus));
  const completedJobs = bookings.filter((b) => b.bookingStatus === 'completed');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Provider Overview</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage incoming service requests, pricing, availability, and verification status.
          </p>
        </div>
        {provider && (
          <Link
            to={`/providers/${provider._id}`}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            View Public Profile
          </Link>
        )}
      </div>

      {provider && provider.verificationStatus !== 'approved' && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-900">
                Verification status:{' '}
                <span className="capitalize">{provider.verificationStatus}</span>
              </p>
              <p className="text-xs text-amber-800 mt-0.5">
                {provider.verificationStatus === 'pending'
                  ? 'Your verification submission is awaiting manual administrator review.'
                  : 'Submit your identity or trade documentation to earn the Verified Provider badge.'}
              </p>
            </div>
          </div>
          <Link
            to="/provider/verification"
            className="inline-flex rounded-lg bg-amber-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-amber-800 whitespace-nowrap shrink-0"
          >
            Manage Verification
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Pending Requests</p>
          <p className="mt-2 text-2xl font-bold text-amber-600 tabular-nums">
            {loading ? '—' : pendingRequests.length}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Active Bookings</p>
          <p className="mt-2 text-2xl font-bold text-blue-600 tabular-nums">
            {loading ? '—' : activeJobs.length}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Completed Jobs</p>
          <p className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums">
            {loading ? '—' : completedJobs.length}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Average Rating</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {loading ? '—' : provider && provider.reviewCount > 0 ? provider.rating.toFixed(1) : 'N/A'}
          </p>
        </div>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-900">Latest Booking Requests</h2>
          <Link to="/provider/requests" className="text-xs font-medium text-blue-600 hover:text-blue-700">
            Manage requests
          </Link>
        </div>
        {pendingRequests.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            No pending booking requests at the moment.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {pendingRequests.slice(0, 5).map((b) => (
              <div key={b._id} className="flex items-center justify-between gap-4 py-3.5">
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    {b.serviceName} — {b.customer?.name}
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                    {b.bookingDate} · {b.timeSlot} · {b.address}
                  </p>
                </div>
                <Link
                  to="/provider/requests"
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  Review
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function ProviderProfileEditor() {
  const { refreshUser } = useAuth();
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [provider, setProvider] = useState<Provider | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingPortfolio, setUploadingPortfolio] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [category, setCategory] = useState('Electrician');
  const [headline, setHeadline] = useState('');
  const [description, setDescription] = useState('');
  const [experience, setExperience] = useState(0);
  const [startingPrice, setStartingPrice] = useState(50);
  const [skillsText, setSkillsText] = useState('');
  const [areasText, setAreasText] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, cRes] = await Promise.all([api.get('/providers/me'), api.get('/services')]);
      const p: Provider = pRes.data.provider;
      setProvider(p);
      setCategories(cRes.data.services || []);
      setName(p.user.name || '');
      setPhone(p.user.phone || '');
      setAddress(p.user.address || '');
      setCategory(p.category || 'Electrician');
      setHeadline(p.headline || '');
      setDescription(p.description || '');
      setExperience(p.experience || 0);
      setStartingPrice(p.startingPrice || 50);
      setSkillsText((p.skills || []).join(', '));
      setAreasText((p.serviceAreas || []).join(', '));
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/providers/profile', {
        name,
        phone,
        address,
        category,
        headline,
        description,
        experience: Number(experience),
        startingPrice: Number(startingPrice),
        skills: skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        serviceAreas: areasText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      await refreshUser();
      await loadData();
      toast.success('Provider profile saved.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleProfilePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    setUploadingPhoto(true);
    try {
      await api.post('/providers/upload-image', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await refreshUser();
      await loadData();
      toast.success('Profile photo updated.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handlePortfolioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    setUploadingPortfolio(true);
    try {
      await api.post('/providers/portfolio', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await loadData();
      toast.success('Portfolio image added.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setUploadingPortfolio(false);
    }
  };

  const handleRemovePortfolio = async (imageUrl: string) => {
    try {
      await api.delete('/providers/portfolio', { data: { imageUrl } });
      await loadData();
      toast.success('Portfolio image removed.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  if (loading || !provider) {
    return <div className="h-96 animate-pulse rounded-lg border border-slate-200 bg-white" />;
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Provider Profile</h1>
          <p className="mt-1 text-sm text-slate-600">
            Information shown to customers on your public LocalConnect profile.
          </p>
        </div>
        <VerificationStatusLabel status={provider.verificationStatus} />
      </div>

      {/* Photo & Basic Info */}
      <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-6">
        <div className="flex items-center gap-4 border-b border-slate-100 pb-5">
          {provider.user.profileImage ? (
            <img
              src={provider.user.profileImage}
              alt={provider.user.name}
              referrerPolicy="no-referrer"
              className="h-16 w-16 rounded-lg object-cover border border-slate-200"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-slate-100 text-slate-500 border border-slate-200">
              <UserIcon className="h-6 w-6" />
            </div>
          )}
          <div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
              <Upload className="h-3.5 w-3.5" />
              <span>{uploadingPhoto ? 'Uploading...' : 'Upload Profile Photo'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleProfilePhoto}
                disabled={uploadingPhoto}
              />
            </label>
            <p className="mt-1 text-xs text-slate-500">JPG, PNG, or WEBP up to 5 MB.</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-800">Display Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-800">Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-slate-800">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c._id} value={c.category}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-800">Experience (Years)</label>
              <input
                type="number"
                min="0"
                max="60"
                value={experience}
                onChange={(e) => setExperience(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-800">Starting Price ($)</label>
              <input
                type="number"
                min="0"
                value={startingPrice}
                onChange={(e) => setStartingPrice(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800">Professional Headline</label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g. Licensed Residential Electrician & Panel Specialist"
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800">Bio & Description</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your training, certifications, and the types of jobs you handle."
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800">
              Skills (comma-separated)
            </label>
            <input
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="Circuit Diagnostics, Panel Upgrades, Recessed Lighting"
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-800">
                Service Areas (comma-separated)
              </label>
              <input
                type="text"
                value={areasText}
                onChange={(e) => setAreasText(e.target.value)}
                placeholder="Austin, Round Rock, Cedar Park"
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-800">Business Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </form>
      </div>

      {/* Portfolio Management */}
      <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Portfolio Photos</h2>
            <p className="text-xs text-slate-500">
              Showcase completed projects on your public profile (up to 10 photos).
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
            <Upload className="h-3.5 w-3.5" />
            <span>{uploadingPortfolio ? 'Uploading...' : 'Add Photo'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handlePortfolioUpload}
              disabled={uploadingPortfolio}
            />
          </label>
        </div>

        {provider.portfolioImages.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">No portfolio images uploaded yet.</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {provider.portfolioImages.map((img) => (
              <div
                key={img}
                className="relative group overflow-hidden rounded-lg border border-slate-200 aspect-[4/3] bg-slate-100"
              >
                <img
                  src={img}
                  alt="Portfolio item"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => handleRemovePortfolio(img)}
                  aria-label="Remove portfolio photo"
                  className="absolute right-2 top-2 rounded-md bg-white/95 p-1.5 text-red-600 shadow-sm hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ProviderManageServices() {
  const [services, setServices] = useState<ProviderServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPrice, setNewPrice] = useState('85');
  const [newDuration, setNewDuration] = useState('1 hr');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState({ name: '', description: '', price: '', duration: '' });

  useEffect(() => {
    api
      .get('/providers/me')
      .then((res) => setServices(res.data.provider?.servicesOffered || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const persistServices = async (nextList: ProviderServiceItem[], successMsg = 'Service menu updated.') => {
    setSaving(true);
    try {
      const { data } = await api.put('/providers/profile', { servicesOffered: nextList });
      setServices(data.provider?.servicesOffered || nextList);
      toast.success(successMsg);
      return true;
    } catch (err) {
      toast.error(getApiErrorMessage(err));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      toast.error('Enter a service title.');
      return;
    }
    const item: ProviderServiceItem = {
      id: `srv-${Date.now()}`,
      name: newName.trim(),
      description: newDesc.trim(),
      price: Math.max(0, Number(newPrice) || 0),
      duration: newDuration.trim() || '1 hr',
    };
    const ok = await persistServices([...services, item], 'Service added to your menu.');
    if (ok) {
      setNewName('');
      setNewDesc('');
      setNewPrice('85');
      setNewDuration('1 hr');
    }
  };

  const startEdit = (srv: ProviderServiceItem) => {
    setEditingId(srv.id);
    setEditDraft({
      name: srv.name,
      description: srv.description,
      price: String(srv.price),
      duration: srv.duration,
    });
  };

  const handleSaveEdit = async (id: string) => {
    if (!editDraft.name.trim()) {
      toast.error('Service name cannot be empty.');
      return;
    }
    const nextList = services.map((s) =>
      s.id === id
        ? {
            ...s,
            name: editDraft.name.trim(),
            description: editDraft.description.trim(),
            price: Math.max(0, Number(editDraft.price) || 0),
            duration: editDraft.duration.trim() || '1 hr',
          }
        : s
    );
    const ok = await persistServices(nextList, 'Service updated.');
    if (ok) setEditingId(null);
  };

  const handleDelete = async (id: string) => {
    await persistServices(
      services.filter((s) => s.id !== id),
      'Service removed.'
    );
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Manage Services & Pricing</h1>
        <p className="mt-1 text-sm text-slate-600">
          Add, edit, or remove specific service offerings and transparent upfront prices customers
          can select when booking.
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="rounded-lg border border-slate-200 bg-white p-6 space-y-4"
      >
        <h2 className="text-base font-semibold text-slate-900">Add a Service Offering</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700">Service Name</label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Circuit Breaker Replacement"
              required
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Price ($)</label>
            <input
              type="number"
              min="0"
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              required
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700">Short Description</label>
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="What is included in this service estimate?"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Est. Duration</label>
            <input
              type="text"
              value={newDuration}
              onChange={(e) => setNewDuration(e.target.value)}
              placeholder="1.5 hrs"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          Add Service
        </button>
      </form>

      <div className="rounded-lg border border-slate-200 bg-white divide-y divide-slate-100">
        {loading ? (
          <div className="p-6 h-24 animate-pulse" />
        ) : services.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No custom services added yet. Customers will see your base starting price until you add
            items above.
          </div>
        ) : (
          services.map((srv) => (
            <div key={srv.id} className="p-5">
              {editingId === srv.id ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <input
                      type="text"
                      value={editDraft.name}
                      onChange={(e) => setEditDraft((d) => ({ ...d, name: e.target.value }))}
                      placeholder="Service name"
                      className="sm:col-span-2 rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                    <input
                      type="number"
                      min="0"
                      value={editDraft.price}
                      onChange={(e) => setEditDraft((d) => ({ ...d, price: e.target.value }))}
                      placeholder="Price"
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <input
                      type="text"
                      value={editDraft.description}
                      onChange={(e) => setEditDraft((d) => ({ ...d, description: e.target.value }))}
                      placeholder="Description"
                      className="sm:col-span-2 rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={editDraft.duration}
                      onChange={(e) => setEditDraft((d) => ({ ...d, duration: e.target.value }))}
                      placeholder="Duration"
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleSaveEdit(srv.id)}
                      className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{srv.name}</p>
                    {srv.description && (
                      <p className="text-xs text-slate-600 mt-0.5">{srv.description}</p>
                    )}
                    <p className="text-xs text-slate-500 mt-1">Duration: {srv.duration}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-base font-semibold text-slate-900 tabular-nums">
                      ${srv.price}
                    </span>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => startEdit(srv)}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      aria-label={`Edit ${srv.name}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleDelete(srv.id)}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      aria-label={`Remove ${srv.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function ProviderBookingsManager({ pendingOnly = false }: { pendingOnly?: boolean }) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/bookings/provider');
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

  const handleStatusChange = async (id: string, status: string) => {
    setUpdatingId(id);
    try {
      await api.patch(`/bookings/${id}/status`, { status });
      toast.success(`Booking marked as ${status.replace('_', ' ')}.`);
      loadBookings();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirmCancel = async (reason: string) => {
    if (!cancelTarget) return;
    setUpdatingId(cancelTarget._id);
    try {
      await api.patch(`/bookings/${cancelTarget._id}/cancel`, {
        reason: reason || 'Cancelled by service provider',
      });
      toast.success('Booking cancelled.');
      setCancelTarget(null);
      loadBookings();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setUpdatingId(null);
    }
  };

  const q = searchTerm.trim().toLowerCase();
  const list = bookings.filter((b) => {
    if (pendingOnly) {
      if (b.bookingStatus !== 'pending') return false;
    } else if (statusFilter !== 'all' && b.bookingStatus !== statusFilter) {
      return false;
    }
    if (!q) return true;
    return [b.bookingCode, b.serviceName, b.customer?.name || '', b.address]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {pendingOnly ? 'Booking Requests' : 'My Bookings'}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {pendingOnly
            ? 'Review new customer requests and accept or decline appointments.'
            : 'Track all scheduled jobs and update work progress through completion.'}
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {!pendingOnly && (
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
        )}

        <div className="relative w-full sm:w-64 shrink-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search customer, service, or code"
            aria-label="Search provider bookings"
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="h-48 animate-pulse rounded-lg border border-slate-200 bg-white" />
      ) : list.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-900">
            {pendingOnly ? 'No pending requests' : 'No bookings match this view'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            New bookings from customers will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {list.map((b) => (
            <article key={b._id} className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-500">{b.bookingCode}</span>
                    <span className="text-slate-300">·</span>
                    <BookingStatusLabel status={b.bookingStatus} />
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-slate-900">{b.serviceName}</h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Customer: <span className="font-medium text-slate-900">{b.customer?.name}</span>{' '}
                    {b.customer?.phone ? `(${b.customer.phone})` : ''}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-slate-900 tabular-nums">${b.price}</p>
                  <p className="text-xs text-slate-500">Pay on completion ({b.paymentStatus})</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs text-slate-600 border-t border-slate-100 pt-3">
                <p className="tabular-nums">
                  <strong className="text-slate-800">Schedule:</strong> {b.bookingDate} ·{' '}
                  {b.timeSlot}
                </p>
                <p>
                  <strong className="text-slate-800">Address:</strong> {b.address}
                </p>
                <p className="sm:col-span-2">
                  <strong className="text-slate-800">Problem Details:</strong> {b.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                {b.bookingStatus === 'pending' && (
                  <>
                    <button
                      type="button"
                      disabled={updatingId === b._id}
                      onClick={() => handleStatusChange(b._id, 'accepted')}
                      className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                      Accept Request
                    </button>
                    <button
                      type="button"
                      disabled={updatingId === b._id}
                      onClick={() => handleStatusChange(b._id, 'rejected')}
                      className="rounded-lg border border-red-200 px-3.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
                    >
                      Decline
                    </button>
                  </>
                )}
                {b.bookingStatus === 'accepted' && (
                  <>
                    <button
                      type="button"
                      disabled={updatingId === b._id}
                      onClick={() => handleStatusChange(b._id, 'in_progress')}
                      className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                      Mark In Progress
                    </button>
                    <button
                      type="button"
                      disabled={updatingId === b._id}
                      onClick={() => handleStatusChange(b._id, 'completed')}
                      className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      Mark Completed
                    </button>
                    <button
                      type="button"
                      disabled={updatingId === b._id}
                      onClick={() => setCancelTarget(b)}
                      className="rounded-lg border border-red-200 px-3.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
                    >
                      Cancel
                    </button>
                  </>
                )}
                {b.bookingStatus === 'in_progress' && (
                  <button
                    type="button"
                    disabled={updatingId === b._id}
                    onClick={() => handleStatusChange(b._id, 'completed')}
                    className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    Mark Completed & Paid
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Accepted Booking"
        description={
          cancelTarget
            ? `Are you sure you want to cancel booking ${cancelTarget.bookingCode} for ${cancelTarget.customer?.name}?`
            : ''
        }
        confirmLabel="Cancel Booking"
        tone="danger"
        withReasonInput
        reasonLabel="Reason for cancellation"
        reasonPlaceholder="Explain why you need to cancel so the customer can rebook..."
        reasonRequired
        busy={Boolean(updatingId)}
        onCancel={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
      />
    </div>
  );
}

function ProviderAvailability() {
  const [start, setStart] = useState('09:00');
  const [end, setEnd] = useState('18:00');
  const [days, setDays] = useState<string[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  const [areas, setAreas] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/providers/me').then((res) => {
      const p: Provider = res.data.provider;
      if (p) {
        setStart(p.workingHours.start);
        setEnd(p.workingHours.end);
        setDays(p.workingHours.days);
        setAreas((p.serviceAreas || []).join(', '));
      }
    });
  }, []);

  const toggleDay = (day: string) => {
    setDays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/providers/profile', {
        workingHours: { start, end, days },
        serviceAreas: areas
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      toast.success('Availability & service locations saved.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Availability & Locations</h1>
        <p className="mt-1 text-sm text-slate-600">
          Set your working hours, operating days, and neighborhoods you serve.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-lg border border-slate-200 bg-white p-6 space-y-5"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-800">Start Time</label>
            <input
              type="time"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-800">End Time</label>
            <input
              type="time"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <span className="block text-sm font-medium text-slate-800 mb-2">Working Days</span>
          <div className="flex flex-wrap gap-2">
            {WEEK_DAYS.map((day) => {
              const active = days.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleDay(day)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-800">
            Service Locations / Neighborhoods (comma-separated)
          </label>
          <input
            type="text"
            value={areas}
            onChange={(e) => setAreas(e.target.value)}
            placeholder="Downtown, North Austin, Round Rock"
            className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save Schedule'}
        </button>
      </form>
    </div>
  );
}

function ProviderVerificationPage() {
  const { user } = useAuth();
  const [status, setStatus] = useState<VerificationStatus>('unsubmitted');
  const [latest, setLatest] = useState<VerificationRecord | null>(null);
  const [history, setHistory] = useState<VerificationRecord[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<{ url: string; mime: string; name: string } | null>(
    null
  );

  const [legalName, setLegalName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [serviceCategory, setServiceCategory] = useState('Electrician');
  const [experience, setExperience] = useState('2');
  const [address, setAddress] = useState(user?.address || '');
  const [documentType, setDocumentType] = useState('Government Photo ID');
  const [documentFile, setDocumentFile] = useState<File | null>(null);

  const loadVerification = useCallback(async () => {
    setLoading(true);
    try {
      const [vRes, cRes, pRes] = await Promise.all([
        api.get('/verification/me'),
        api.get('/services'),
        api.get('/providers/me'),
      ]);
      setStatus(vRes.data.verificationStatus);
      setLatest(vRes.data.latest || null);
      setHistory(vRes.data.history || []);
      setCategories(cRes.data.services || []);
      if (pRes.data.provider) {
        setServiceCategory(pRes.data.provider.category || 'Electrician');
        setExperience(String(pRes.data.provider.experience || 0));
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVerification();
  }, [loadVerification]);

  useEffect(() => {
    return () => {
      if (previewDoc) URL.revokeObjectURL(previewDoc.url);
    };
  }, [previewDoc]);

  const handlePreviewOwnDoc = async (rec: VerificationRecord) => {
    if (!rec.hasUploadedFile) {
      toast('No file attached to this record.');
      return;
    }
    try {
      const res = await api.get(`/verification/document/${rec._id}`, { responseType: 'blob' });
      const blobUrl = URL.createObjectURL(res.data);
      if (previewDoc) URL.revokeObjectURL(previewDoc.url);
      setPreviewDoc({ url: blobUrl, mime: rec.documentMimeType, name: rec.documentFileName });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not load document.'));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!documentFile) {
      toast.error('Please attach a supporting identity or license document (PDF, JPG, PNG, or WEBP).');
      return;
    }
    const formData = new FormData();
    formData.append('legalName', legalName);
    formData.append('phone', phone);
    formData.append('serviceCategory', serviceCategory);
    formData.append('experience', experience);
    formData.append('address', address);
    formData.append('documentType', documentType);
    formData.append('document', documentFile);

    setSubmitting(true);
    try {
      await api.post('/verification', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Verification documents submitted for manual administrator review.');
      setDocumentFile(null);
      await loadVerification();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="h-64 animate-pulse rounded-lg border border-slate-200 bg-white" />;
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Provider Verification</h1>
        <p className="mt-1 text-sm text-slate-600">
          Submit your identity and professional credentials for administrator review. Uploaded
          documents are stored privately and never exposed publicly.
        </p>
      </div>

      {/* Status Card */}
      <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-600">Current Verification Status</span>
          <VerificationStatusLabel status={status} />
        </div>

        {status === 'approved' && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 flex items-start gap-3 text-sm text-emerald-800">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Approved by Administrator</p>
              <p className="text-xs mt-0.5">
                Your profile now displays the Verified Provider badge across the LocalConnect
                marketplace.
              </p>
            </div>
          </div>
        )}

        {status === 'pending' && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-sm text-amber-900">
            <Clock className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Pending Administrator Review</p>
              <p className="text-xs mt-0.5">
                Your document ({latest?.documentFileName}) has been received and stored securely.
                An administrator must review and approve your request before the Verified badge is
                displayed.
              </p>
            </div>
          </div>
        )}

        {status === 'rejected' && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 flex items-start gap-3 text-sm text-red-900">
            <ShieldAlert className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Verification Rejected</p>
              <p className="text-xs mt-1">
                <strong>Reason:</strong> {latest?.rejectionReason || 'Documentation was incomplete.'}
              </p>
              <p className="text-xs mt-1">You may submit updated documentation below.</p>
            </div>
          </div>
        )}
      </div>

      {/* Submission Form (shown if unsubmitted or rejected) */}
      {(status === 'unsubmitted' || status === 'rejected') && (
        <form
          onSubmit={handleSubmit}
          className="rounded-lg border border-slate-200 bg-white p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900">Submit Verification Details</h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-800">Full Legal Name</label>
              <input
                type="text"
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                required
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-800">Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-800">Service Category</label>
              <select
                value={serviceCategory}
                onChange={(e) => setServiceCategory(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c._id} value={c.category}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-800">Years of Experience</label>
              <input
                type="number"
                min="0"
                max="60"
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                required
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800">Business / Home Address</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
              placeholder="Full residential or workshop address"
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800">Identity Document Type</label>
            <select
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              <option value="Government Photo ID">
                Government Photo ID (Driver&apos;s License / National ID)
              </option>
              <option value="Trade License">State Trade / Contractor License</option>
              <option value="Business Registration">Business Registration Certificate</option>
              <option value="Professional Certification">Professional Certification / Diploma</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800">
              Supporting Document Upload
            </label>
            <div className="mt-1.5 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="h-5 w-5 text-slate-400 shrink-0" />
                  <span className="text-xs text-slate-700 truncate">
                    {documentFile ? documentFile.name : 'PDF, JPG, PNG, or WEBP (max 5 MB)'}
                  </span>
                </div>
                <label className="cursor-pointer rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0">
                  Choose File
                  <input
                    type="file"
                    accept="application/pdf,image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => setDocumentFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              Uploading a document starts manual review; it does not automatically verify your
              account.
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {submitting ? 'Submitting...' : 'Submit for Verification'}
          </button>
        </form>
      )}

      {/* Submission History */}
      {history.length > 0 && (
        <section className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Submission History</h2>
          <div className="divide-y divide-slate-100">
            {history.map((rec) => (
              <div
                key={rec._id}
                className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    {rec.documentType}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      ({rec.documentFileName})
                    </span>
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                    Submitted {new Date(rec.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <VerificationStatusLabel status={rec.status} />
                  {rec.hasUploadedFile && (
                    <button
                      type="button"
                      onClick={() => handlePreviewOwnDoc(rec)}
                      className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      View File
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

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

function ProviderReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/providers/me')
      .then((res) => {
        const providerId = res.data.provider?._id;
        if (!providerId) return [];
        return api.get(`/reviews/provider/${providerId}`).then((r) => r.data.reviews || []);
      })
      .then((list) => setReviews(list))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Customer Reviews</h1>
        <p className="mt-1 text-sm text-slate-600">
          Verified reviews posted by customers after completed jobs.
        </p>
      </div>

      {loading ? (
        <div className="h-40 animate-pulse rounded-lg border border-slate-200 bg-white" />
      ) : reviews.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-900">No customer reviews yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Completed bookings give customers the option to publish a rating and review here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((rev) => (
            <article key={rev._id} className="rounded-lg border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-900">{rev.customerName}</p>
                <time className="text-xs text-slate-400 tabular-nums">
                  {new Date(rev.createdAt).toLocaleDateString()}
                </time>
              </div>
              <div className="mt-1 flex items-center gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-4 w-4 ${
                      i < rev.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                    }`}
                  />
                ))}
              </div>
              <p className="mt-2 text-sm text-slate-700">{rev.comment}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProviderDashboard() {
  return (
    <DashboardLayout portalTitle="Provider Studio" navItems={PROVIDER_NAV}>
      <Routes>
        <Route index element={<ProviderOverview />} />
        <Route path="profile" element={<ProviderProfileEditor />} />
        <Route path="services" element={<ProviderManageServices />} />
        <Route path="requests" element={<ProviderBookingsManager pendingOnly />} />
        <Route path="bookings" element={<ProviderBookingsManager />} />
        <Route path="availability" element={<ProviderAvailability />} />
        <Route path="verification" element={<ProviderVerificationPage />} />
        <Route path="reviews" element={<ProviderReviewsPage />} />
        <Route path="settings" element={<AccountSettingsSection />} />
      </Routes>
    </DashboardLayout>
  );
}
