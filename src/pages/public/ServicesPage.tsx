import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MapPin, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { api } from '../../services/api';
import { Provider, ServiceCategory } from '../../types';
import { ProviderCard } from '../../components/ProviderCard';

export function ServicesPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [minRating, setMinRating] = useState(searchParams.get('minRating') || '');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [verifiedOnly, setVerifiedOnly] = useState(searchParams.get('verifiedOnly') === 'true');
  const [sort, setSort] = useState(searchParams.get('sort') || 'recommended');

  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Keep local filter state synced when URL params change via external links (e.g. footer category clicks)
  const urlParamKey = searchParams.toString();
  useEffect(() => {
    const nextSearch = searchParams.get('search') || '';
    const nextLocation = searchParams.get('location') || '';
    const nextCategory = searchParams.get('category') || 'all';
    const nextMinRating = searchParams.get('minRating') || '';
    const nextMinPrice = searchParams.get('minPrice') || '';
    const nextMaxPrice = searchParams.get('maxPrice') || '';
    const nextVerified = searchParams.get('verifiedOnly') === 'true';
    const nextSort = searchParams.get('sort') || 'recommended';

    setSearch((prev) => (prev === nextSearch ? prev : nextSearch));
    setLocation((prev) => (prev === nextLocation ? prev : nextLocation));
    setCategory((prev) => (prev === nextCategory ? prev : nextCategory));
    setMinRating((prev) => (prev === nextMinRating ? prev : nextMinRating));
    setMinPrice((prev) => (prev === nextMinPrice ? prev : nextMinPrice));
    setMaxPrice((prev) => (prev === nextMaxPrice ? prev : nextMaxPrice));
    setVerifiedOnly((prev) => (prev === nextVerified ? prev : nextVerified));
    setSort((prev) => (prev === nextSort ? prev : nextSort));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlParamKey]);

  useEffect(() => {
    api
      .get('/services')
      .then((res) => setCategories(res.data.services || []))
      .catch(() => {});
  }, []);

  const fetchProviders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params: Record<string, string> = {};
      if (search.trim()) params.search = search.trim();
      if (location.trim()) params.location = location.trim();
      if (category && category !== 'all') params.category = category;
      if (minRating) params.minRating = minRating;
      if (minPrice) params.minPrice = minPrice;
      if (maxPrice) params.maxPrice = maxPrice;
      if (verifiedOnly) params.verifiedOnly = 'true';
      if (sort) params.sort = sort;

      const { data } = await api.get('/providers', { params });
      setProviders(data.providers || []);
    } catch {
      setError('Unable to load service providers. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [search, location, category, minRating, minPrice, maxPrice, verifiedOnly, sort]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const next = new URLSearchParams();
      if (search.trim()) next.set('search', search.trim());
      if (location.trim()) next.set('location', location.trim());
      if (category && category !== 'all') next.set('category', category);
      if (minRating) next.set('minRating', minRating);
      if (minPrice) next.set('minPrice', minPrice);
      if (maxPrice) next.set('maxPrice', maxPrice);
      if (verifiedOnly) next.set('verifiedOnly', 'true');
      if (sort && sort !== 'recommended') next.set('sort', sort);
      if (next.toString() !== searchParams.toString()) {
        setSearchParams(next, { replace: true });
      }
      fetchProviders();
    }, 180);

    return () => clearTimeout(timer);
  }, [search, location, category, minRating, minPrice, maxPrice, verifiedOnly, sort, fetchProviders, setSearchParams, searchParams]);

  const handleReset = () => {
    setSearch('');
    setLocation('');
    setCategory('all');
    setMinRating('');
    setMinPrice('');
    setMaxPrice('');
    setVerifiedOnly(false);
    setSort('recommended');
  };

  const activeFilterCount =
    (search.trim() ? 1 : 0) +
    (location.trim() ? 1 : 0) +
    (category !== 'all' ? 1 : 0) +
    (minRating ? 1 : 0) +
    (minPrice ? 1 : 0) +
    (maxPrice ? 1 : 0) +
    (verifiedOnly ? 1 : 0);

  const hasActiveFilters = activeFilterCount > 0;

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)]">
      {/* Page Header & Search Bar */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Explore Local Services
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                Search and compare service providers by category, location, rating, and upfront
                pricing.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              className="lg:hidden inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 self-start sm:self-auto"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>
                {mobileFiltersOpen ? 'Hide Filters' : 'Filters'}
                {activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
              </span>
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by service, skill, or provider name"
                aria-label="Search services"
                className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="relative md:col-span-4">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Filter by city or service area"
                aria-label="Filter by location"
                className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label="Sort providers"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                <option value="recommended">Sort: Recommended</option>
                <option value="rating_desc">Sort: Highest Rating</option>
                <option value="price_asc">Sort: Price Low to High</option>
                <option value="price_desc">Sort: Price High to Low</option>
                <option value="experience_desc">Sort: Most Experienced</option>
              </select>
            </div>
          </div>

          {/* Interactive Category Filter Bar */}
          <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setCategory('all')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                category === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                type="button"
                onClick={() => setCategory(cat.category)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  category.toLowerCase() === cat.category.toLowerCase()
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Main Content: Filters Sidebar + Results Grid */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Sidebar Filters */}
          <aside className={`${mobileFiltersOpen ? 'block' : 'hidden'} lg:block lg:col-span-3`}>
            <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <SlidersHorizontal className="h-4 w-4 text-slate-500" />
                  <span>Filters</span>
                </div>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Minimum Rating
                </label>
                <select
                  value={minRating}
                  onChange={(e) => setMinRating(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value="">Any rating</option>
                  <option value="4.5">4.5 stars & up</option>
                  <option value="4">4.0 stars & up</option>
                  <option value="3">3.0 stars & up</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Starting Price Range ($)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min="0"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    placeholder="Min"
                    aria-label="Minimum price"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                  <input
                    type="number"
                    min="0"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    placeholder="Max"
                    aria-label="Maximum price"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={verifiedOnly}
                    onChange={(e) => setVerifiedOnly(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                  />
                  <div>
                    <span className="block text-sm font-medium text-slate-900">
                      Verified providers only
                    </span>
                    <span className="block text-xs text-slate-500">
                      Only show admin-approved providers
                    </span>
                  </div>
                </label>
              </div>
            </div>
          </aside>

          {/* Listings */}
          <div className="lg:col-span-9">
            <div className="mb-4 flex items-center justify-between text-sm text-slate-600">
              <p className="tabular-nums">
                {loading
                  ? 'Searching providers...'
                  : `${providers.length} ${providers.length === 1 ? 'provider' : 'providers'} found`}
              </p>
            </div>

            {error && (
              <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-96 animate-pulse rounded-lg border border-slate-200 bg-white"
                  />
                ))}
              </div>
            ) : providers.length === 0 ? (
              <div className="rounded-lg border border-slate-200 bg-white p-12 text-center">
                <h2 className="text-base font-semibold text-slate-900">
                  No matching providers found
                </h2>
                <p className="mt-1.5 text-sm text-slate-600">
                  Try adjusting your category, price range, or location filter to see more
                  professionals.
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Clear all filters
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {providers.map((provider) => (
                  <ProviderCard key={provider._id} provider={provider} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
