import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  MessageSquare,
  Phone,
  Share2,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Provider, Review } from '../../types';
import { VerificationStatusLabel } from '../../components/StatusLabel';

export function ProviderProfilePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [provider, setProvider] = useState<Provider | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isSaved, setIsSaved] = useState(false);
  const [savingBookmark, setSavingBookmark] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [imgError, setImgError] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    async function loadProvider() {
      if (!id) return;
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/providers/${id}`);
        if (!active) return;
        setProvider(data.provider);
        setReviews(data.reviews || []);
        setIsSaved(Boolean(data.isSaved));
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Provider profile could not be loaded.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProvider();
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (lightboxIdx === null || !provider) return;
    const total = provider.portfolioImages.length;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') setLightboxIdx((i) => (i === null ? null : (i + 1) % total));
      if (e.key === 'ArrowLeft') setLightboxIdx((i) => (i === null ? null : (i - 1 + total) % total));
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxIdx, provider]);

  const handleToggleSave = async () => {
    if (!user) {
      toast.error('Please log in as a customer to save providers.');
      navigate(`/login?redirect=${encodeURIComponent(`/providers/${id}`)}`);
      return;
    }
    if (user.role !== 'customer') {
      toast.error('Only customer accounts can save providers.');
      return;
    }
    if (!provider) return;

    setSavingBookmark(true);
    try {
      const { data } = await api.post(`/providers/saved/${provider._id}`);
      setIsSaved(Boolean(data.saved));
      toast.success(data.message);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSavingBookmark(false);
    }
  };

  const handleShareProfile = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Profile link copied to clipboard.');
    } catch {
      toast.error('Could not copy profile link.');
    }
  };

  const handleBookNow = (serviceName?: string) => {
    if (!provider) return;
    const targetUrl = `/book/${provider._id}${
      serviceName ? `?service=${encodeURIComponent(serviceName)}` : ''
    }`;
    if (!user) {
      toast('Please log in to book this service.');
      navigate(`/login?redirect=${encodeURIComponent(targetUrl)}`);
      return;
    }
    if (user.role !== 'customer') {
      toast.error('Please sign in with a customer account to book services.');
      return;
    }
    navigate(targetUrl);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-8 w-40 animate-pulse rounded bg-slate-200 mb-6" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-6">
            <div className="h-56 animate-pulse rounded-lg border border-slate-200 bg-slate-50" />
            <div className="h-64 animate-pulse rounded-lg border border-slate-200 bg-slate-50" />
          </div>
          <div className="lg:col-span-4 h-72 animate-pulse rounded-lg border border-slate-200 bg-slate-50" />
        </div>
      </div>
    );
  }

  if (error || !provider) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-xl font-semibold text-slate-900">Provider Not Found</h1>
        <p className="mt-2 text-sm text-slate-600">{error || 'This provider profile does not exist.'}</p>
        <Link
          to="/services"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Services
        </Link>
      </div>
    );
  }

  const initials = provider.user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)] pb-16">
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <Link
            to="/services"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to all services
          </Link>
          <button
            type="button"
            onClick={handleShareProfile}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>Copy Profile Link</span>
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Main Column */}
          <div className="lg:col-span-8 space-y-6">
            {/* Profile Summary Card */}
            <section className="rounded-lg border border-slate-200 bg-white p-6">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                  {provider.user.profileImage && !imgError ? (
                    <img
                      src={provider.user.profileImage}
                      alt={provider.user.name}
                      referrerPolicy="no-referrer"
                      onError={() => setImgError(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xl font-semibold text-slate-700">
                      {initials}
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h1 className="text-2xl font-bold text-slate-900">{provider.user.name}</h1>
                    <VerificationStatusLabel status={provider.verificationStatus} />
                  </div>

                  <p className="mt-1 text-sm font-medium text-slate-700">
                    {provider.headline || `${provider.category} Specialist`}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                      {provider.category} ·{' '}
                      <span className="tabular-nums">
                        {provider.experience} {provider.experience === 1 ? 'year' : 'years'} experience
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Star
                        className={`h-3.5 w-3.5 ${
                          provider.reviewCount > 0 ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                        }`}
                      />
                      {provider.reviewCount > 0 ? (
                        <span className="tabular-nums">
                          {provider.rating.toFixed(1)} ({provider.reviewCount}{' '}
                          {provider.reviewCount === 1 ? 'review' : 'reviews'})
                        </span>
                      ) : (
                        <span>No reviews yet</span>
                      )}
                    </span>
                  </div>

                  {provider.isSample && (
                    <p className="mt-3 text-xs text-slate-500">
                      Sample development listing — supports full booking and review testing.
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-5">
                <h2 className="text-sm font-semibold text-slate-900">About</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 whitespace-pre-line">
                  {provider.description ||
                    'This service provider has not added a detailed biography yet.'}
                </p>
              </div>

              {provider.skills.length > 0 && (
                <div className="mt-6 border-t border-slate-100 pt-5">
                  <h2 className="text-sm font-semibold text-slate-900">Skills & Specialties</h2>
                  <p className="mt-2 text-sm text-slate-600">
                    {provider.skills.join('  ·  ')}
                  </p>
                </div>
              )}
            </section>

            {/* Service Pricing Menu */}
            <section className="rounded-lg border border-slate-200 bg-white p-6">
              <h2 className="text-base font-semibold text-slate-900">Services & Pricing</h2>
              <p className="mt-1 text-xs text-slate-500">
                Estimated rates — paid upon service completion.
              </p>

              {provider.servicesOffered.length === 0 ? (
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      Standard {provider.category} Visit
                    </p>
                    <p className="text-xs text-slate-500">Diagnostic and base service call</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-semibold text-slate-900 tabular-nums">
                      ${provider.startingPrice}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleBookNow(`Standard ${provider.category} Visit`)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-800 hover:border-blue-600 hover:text-blue-600"
                    >
                      Select
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 divide-y divide-slate-100">
                  {provider.servicesOffered.map((srv) => (
                    <div
                      key={srv.id}
                      className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">{srv.name}</h3>
                        {srv.description && (
                          <p className="mt-0.5 text-xs text-slate-600">{srv.description}</p>
                        )}
                        <p className="mt-1 text-xs text-slate-500">Est. duration: {srv.duration}</p>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <span className="text-base font-semibold text-slate-900 tabular-nums">
                          ${srv.price}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleBookNow(srv.name)}
                          className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-800 hover:border-blue-600 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                        >
                          Book Service
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Portfolio Images */}
            <section className="rounded-lg border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">Portfolio & Work Samples</h2>
                {provider.portfolioImages.length > 0 && (
                  <span className="text-xs text-slate-500">Click any photo to enlarge</span>
                )}
              </div>
              {provider.portfolioImages.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">
                  No portfolio photographs uploaded yet.
                </p>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {provider.portfolioImages.map((imgUrl, idx) => (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setLightboxIdx(idx)}
                      className="group relative aspect-[4/3] overflow-hidden rounded-lg border border-slate-200 bg-slate-100 text-left focus-visible:ring-2 focus-visible:ring-blue-600"
                    >
                      <img
                        src={imgUrl}
                        alt={`${provider.user.name} work sample ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Customer Reviews */}
            <section className="rounded-lg border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">
                  Customer Reviews{' '}
                  <span className="font-normal text-slate-500 tabular-nums">({reviews.length})</span>
                </h2>
                {provider.reviewCount > 0 && (
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 tabular-nums">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    <span>{provider.rating.toFixed(1)} / 5.0</span>
                  </div>
                )}
              </div>

              {reviews.length === 0 ? (
                <div className="mt-4 rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
                  <MessageSquare className="mx-auto h-6 w-6 text-slate-400" />
                  <p className="mt-2 text-sm font-medium text-slate-800">No reviews yet</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Customers can leave a verified review after completing a booking with{' '}
                    {provider.user.name}.
                  </p>
                </div>
              ) : (
                <div className="mt-4 divide-y divide-slate-100">
                  {reviews.map((rev) => (
                    <article key={rev._id} className="py-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900">{rev.customerName}</p>
                        <time className="text-xs text-slate-500 tabular-nums">
                          {new Date(rev.createdAt).toLocaleDateString()}
                        </time>
                      </div>
                      <div className="mt-1 flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3.5 w-3.5 ${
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
            </section>
          </div>

          {/* Right Action & Info Column */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="sticky top-24 rounded-lg border border-slate-200 bg-white p-6 space-y-5">
              <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
                <div>
                  <span className="text-xs text-slate-500 block">Starting from</span>
                  <span className="text-2xl font-bold text-slate-900 tabular-nums">
                    ${provider.startingPrice}
                  </span>
                </div>
                <span className="text-xs text-slate-500">Pay on completion</span>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => handleBookNow()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
                >
                  <Calendar className="h-4 w-4" />
                  Book Now
                </button>

                <button
                  type="button"
                  disabled={savingBookmark}
                  onClick={handleToggleSave}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors disabled:opacity-60"
                >
                  {isSaved ? (
                    <>
                      <BookmarkCheck className="h-4 w-4 text-blue-600" />
                      <span>Saved Provider</span>
                    </>
                  ) : (
                    <>
                      <Bookmark className="h-4 w-4 text-slate-500" />
                      <span>Save Provider</span>
                    </>
                  )}
                </button>
              </div>

              <div className="space-y-4 border-t border-slate-100 pt-4 text-sm">
                <div className="flex items-start gap-2.5">
                  <Clock className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-slate-900">Working Hours</p>
                    <p className="text-xs text-slate-600 tabular-nums mt-0.5">
                      {provider.workingHours.start} – {provider.workingHours.end}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {provider.workingHours.days.join(', ')}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <MapPin className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-slate-900">Service Areas</p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {provider.serviceAreas.length > 0
                        ? provider.serviceAreas.join(', ')
                        : provider.user.address || 'Local metropolitan area'}
                    </p>
                  </div>
                </div>

                {provider.user.phone && (
                  <div className="flex items-start gap-2.5">
                    <Phone className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-slate-900">Contact</p>
                      <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                        {provider.user.phone}
                      </p>
                    </div>
                  </div>
                )}

                {provider.verificationStatus === 'approved' && (
                  <div className="flex items-start gap-2.5 border-t border-slate-100 pt-4">
                    <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <p className="text-xs text-slate-600 leading-relaxed">
                      This provider&apos;s identity and supporting documentation have been reviewed
                      and approved by a LocalConnect administrator.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Portfolio Lightbox Modal */}
      {lightboxIdx !== null && provider.portfolioImages[lightboxIdx] && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Portfolio photo viewer"
          onClick={() => setLightboxIdx(null)}
        >
          <div
            className="relative max-w-4xl w-full flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex w-full items-center justify-between text-white text-sm">
              <span className="tabular-nums">
                {provider.user.name} · Photo {lightboxIdx + 1} of {provider.portfolioImages.length}
              </span>
              <button
                type="button"
                onClick={() => setLightboxIdx(null)}
                aria-label="Close viewer"
                className="rounded-lg bg-white/10 p-2 text-white hover:bg-white/20"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative w-full flex items-center justify-center">
              {provider.portfolioImages.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIdx(
                      (lightboxIdx - 1 + provider.portfolioImages.length) %
                        provider.portfolioImages.length
                    )
                  }
                  aria-label="Previous photo"
                  className="absolute left-2 rounded-lg bg-slate-900/70 p-2 text-white hover:bg-slate-900"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}

              <img
                src={provider.portfolioImages[lightboxIdx]}
                alt={`${provider.user.name} work sample ${lightboxIdx + 1}`}
                referrerPolicy="no-referrer"
                className="max-h-[75vh] w-auto rounded-lg object-contain"
              />

              {provider.portfolioImages.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIdx((lightboxIdx + 1) % provider.portfolioImages.length)
                  }
                  aria-label="Next photo"
                  className="absolute right-2 rounded-lg bg-slate-900/70 p-2 text-white hover:bg-slate-900"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
