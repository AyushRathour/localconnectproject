import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Droplets,
  GraduationCap,
  Hammer,
  MapPin,
  MessageSquare,
  Paintbrush,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Wallet,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';
import { api } from '../../services/api';
import { Provider, Review, ServiceCategory } from '../../types';
import { ProviderCard } from '../../components/ProviderCard';

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Zap,
  Droplets,
  Hammer,
  Sparkles,
  Wind,
  Paintbrush,
  Wrench,
  GraduationCap,
};

export function HomePage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');

  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadHomeData() {
      try {
        const [srvRes, provRes, revRes] = await Promise.all([
          api.get('/services'),
          api.get('/providers'),
          api.get('/reviews/recent'),
        ]);
        if (!active) return;
        setCategories(srvRes.data.services || []);
        setProviders((provRes.data.providers || []).slice(0, 6));
        setReviews(revRes.data.reviews || []);
      } catch {
        // Handled cleanly by empty state UI
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('search', searchQuery.trim());
    if (locationQuery.trim()) params.set('location', locationQuery.trim());
    navigate(`/services${params.toString() ? `?${params.toString()}` : ''}`);
  };

  return (
    <div>
      {/* SECTION 1 – HERO */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-[2.75rem] lg:leading-[1.15]">
                Find Trusted Local Services Near You
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Connect with verified local professionals for your everyday needs. Book reliable
                services with confidence.
              </p>

              <form
                onSubmit={handleHeroSearch}
                className="mt-8 rounded-lg border border-slate-200 bg-white p-2 shadow-sm"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="What service do you need? (e.g. Electrician)"
                      aria-label="Search for a service"
                      className="w-full rounded-md py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-slate-50 focus:outline-none"
                    />
                  </div>
                  <div className="hidden sm:block h-6 w-px bg-slate-200" aria-hidden="true" />
                  <div className="relative flex-1">
                    <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={locationQuery}
                      onChange={(e) => setLocationQuery(e.target.value)}
                      placeholder="Neighborhood or city (e.g. Austin)"
                      aria-label="Location"
                      className="w-full rounded-md py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-slate-50 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center rounded-md bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
                  >
                    Search
                  </button>
                </div>
              </form>

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
                <span>Popular:</span>
                {['Electrician', 'Plumber', 'AC Repair', 'Home Cleaning'].map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => navigate(`/services?category=${encodeURIComponent(term)}`)}
                    className="font-medium text-slate-700 hover:text-blue-600 transition-colors"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                <img
                  src="/src/assets/images/hero_service_pro_1797005508196.jpg"
                  alt="Licensed residential service technician inspecting a home electrical panel"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2 – POPULAR CATEGORIES */}
      <section className="border-b border-slate-200 bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Popular Categories
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Browse essential home and personal services available in your neighborhood.
              </p>
            </div>
            <Link
              to="/services"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
            >
              <span>View all services</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {loading
              ? Array.from({ length: 8 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-28 animate-pulse rounded-lg border border-slate-200 bg-white p-5"
                  />
                ))
              : categories.slice(0, 8).map((cat) => {
                  const Icon = CATEGORY_ICONS[cat.icon] || Wrench;
                  return (
                    <Link
                      key={cat._id}
                      to={`/services?category=${encodeURIComponent(cat.category)}`}
                      className="group flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 transition-colors hover:border-blue-300"
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="mt-4">
                        <h3 className="text-sm font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                          {cat.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                          {cat.providerCount ?? 0}{' '}
                          {(cat.providerCount ?? 0) === 1 ? 'provider' : 'providers'} listed
                        </p>
                      </div>
                    </Link>
                  );
                })}
          </div>
        </div>
      </section>

      {/* SECTION 3 – FEATURED PROFESSIONALS */}
      <section className="border-b border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Featured Professionals
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Compare experience, upfront pricing, and admin-reviewed verification status.
              </p>
            </div>
            <Link
              to="/services"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
            >
              <span>Browse all providers</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="h-96 animate-pulse rounded-lg border border-slate-200 bg-slate-50"
                />
              ))}
            </div>
          ) : providers.length === 0 ? (
            <div className="mt-8 rounded-lg border border-slate-200 bg-slate-50 p-10 text-center">
              <p className="text-sm font-medium text-slate-900">No service providers listed yet</p>
              <p className="mt-1 text-sm text-slate-600">
                Professionals can register and create a profile to appear in the marketplace.
              </p>
              <Link
                to="/register"
                className="mt-4 inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Register as a Provider
              </Link>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {providers.map((provider) => (
                <ProviderCard key={provider._id} provider={provider} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 4 – HOW LOCALCONNECT WORKS */}
      <section className="border-b border-slate-200 bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              How LocalConnect Works
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              A straightforward booking workflow built around clear pricing and verified local pros.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
            <div className="border-t border-slate-300 pt-5">
              <p className="font-mono text-xs font-medium text-blue-600 tabular-nums">01</p>
              <h3 className="mt-2 text-base font-semibold text-slate-900">Search for a service</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Filter professionals by trade category, neighborhood, starting rate, and customer
                ratings to find the right match for your job.
              </p>
            </div>

            <div className="border-t border-slate-300 pt-5">
              <p className="font-mono text-xs font-medium text-blue-600 tabular-nums">02</p>
              <h3 className="mt-2 text-base font-semibold text-slate-900">
                Choose a trusted professional
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Review each provider&apos;s experience, service list, working hours, portfolio photos,
                and admin-approved verification badge before deciding.
              </p>
            </div>

            <div className="border-t border-slate-300 pt-5">
              <p className="font-mono text-xs font-medium text-blue-600 tabular-nums">03</p>
              <h3 className="mt-2 text-base font-semibold text-slate-900">Book your service</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Pick an open date and time slot, describe the issue, and track confirmation in your
                dashboard. Pay directly upon service completion.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5 – WHY CHOOSE LOCALCONNECT */}
      <section className="border-b border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Why Choose LocalConnect
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Built to take the guesswork out of hiring independent tradespeople and home service
                specialists in your community.
              </p>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="flex items-start gap-3.5">
                <ShieldCheck className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Verified professionals</h3>
                  <p className="mt-1 text-sm text-slate-600">
                    The Verified badge is granted only after an administrator reviews the
                    provider&apos;s submitted identity or trade credentials.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <CalendarCheck className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Easy booking</h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Select real available time slots with conflict prevention and live status updates
                    from request to completion.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Wallet className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Transparent pricing</h3>
                  <p className="mt-1 text-sm text-slate-600">
                    View service estimates before you book and settle directly via cash or
                    payment-on-completion once the work is done.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <CheckCircle2 className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Customer reviews</h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Reviews can only be submitted by customers after a completed booking—no anonymous
                    or fabricated ratings.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 sm:col-span-2">
                <MapPin className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Local service discovery</h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Search providers by specific neighborhoods and service areas so you connect with
                    professionals who actually work near your home.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6 – CUSTOMER REVIEWS (Genuine DB reviews only; honest empty state when none exist) */}
      <section className="border-b border-slate-200 bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Customer Reviews</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Verified feedback submitted by customers after completed LocalConnect bookings.
            </p>
          </div>

          {loading ? (
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-40 animate-pulse rounded-lg border border-slate-200 bg-white" />
              ))}
            </div>
          ) : reviews.length === 0 ? (
            <div className="mt-8 rounded-lg border border-slate-200 bg-white p-10 text-center">
              <MessageSquare className="mx-auto h-8 w-8 text-slate-400" />
              <h3 className="mt-3 text-base font-semibold text-slate-900">
                No customer reviews published yet
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
                LocalConnect only displays genuine reviews submitted by customers after a completed
                booking. Once bookings are completed and reviewed, they will appear here.
              </p>
              <Link
                to="/services"
                className="mt-5 inline-flex items-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                Explore Services
              </Link>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {reviews.map((review) => (
                <article
                  key={review._id}
                  className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-6"
                >
                  <div>
                    <div className="flex items-center gap-1" aria-label={`${review.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`h-4 w-4 ${
                            idx < review.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-slate-700">
                      &ldquo;{review.comment}&rdquo;
                    </p>
                  </div>

                  <div className="mt-5 border-t border-slate-100 pt-3.5 text-xs text-slate-500">
                    <p className="font-semibold text-slate-900">{review.customerName}</p>
                    <p className="mt-0.5">
                      {review.serviceName} · {review.providerName}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 7 – CALL TO ACTION */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 rounded-lg border border-slate-200 bg-slate-900 px-6 py-10 text-white sm:px-10 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="text-2xl font-bold tracking-tight text-white">
                Need a Reliable Professional?
              </h2>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                Search local electricians, plumbers, carpenters, cleaners, and technicians ready to
                help with your next project.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/services"
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
              >
                <span>Explore Services</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/register?role=provider"
                className="inline-flex items-center rounded-lg border border-slate-700 px-5 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                Become a Provider
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
