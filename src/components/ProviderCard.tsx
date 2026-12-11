import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ShieldCheck, Star } from 'lucide-react';
import { Provider } from '../types';

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

export function ProviderCard({ provider }: { provider: Provider }) {
  const [imgError, setImgError] = useState(false);
  const showImage = Boolean(provider.user.profileImage) && !imgError;

  return (
    <article className="flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white transition-shadow duration-150 hover:shadow-md">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        {showImage ? (
          <img
            src={provider.user.profileImage}
            alt={`${provider.user.name} — ${provider.category}`}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-600">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-xl font-semibold text-slate-800 border border-slate-200">
              {getInitials(provider.user.name)}
            </span>
            <span className="mt-2.5 text-xs font-medium text-slate-500">{provider.category}</span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900 leading-snug">
              {provider.user.name}
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
              <span className="font-medium text-slate-700">{provider.category}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {provider.experience} {provider.experience === 1 ? 'yr' : 'yrs'} experience
              </span>
            </div>
          </div>

          {provider.verificationStatus === 'approved' && (
            <span
              title="Identity and credentials reviewed and approved by LocalConnect admin"
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 shrink-0"
            >
              <ShieldCheck className="h-4 w-4 text-blue-600" />
              <span>Verified</span>
            </span>
          )}
        </div>

        <p className="mt-3 line-clamp-2 text-sm text-slate-600 leading-relaxed">
          {provider.headline || provider.description || `Professional ${provider.category.toLowerCase()} services in your area.`}
        </p>

        {provider.serviceAreas.length > 0 && (
          <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
            <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{provider.serviceAreas.slice(0, 3).join(', ')}</span>
          </div>
        )}

        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between border-t border-slate-100 pt-3.5">
            <div className="flex items-center gap-1.5 text-sm">
              <Star
                className={`h-4 w-4 ${
                  provider.reviewCount > 0 ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                }`}
              />
              {provider.reviewCount > 0 ? (
                <span className="font-medium text-slate-900 tabular-nums">
                  {provider.rating.toFixed(1)}{' '}
                  <span className="font-normal text-slate-500">({provider.reviewCount})</span>
                </span>
              ) : (
                <span className="text-xs text-slate-500">No reviews yet</span>
              )}
            </div>

            <div className="text-right">
              <span className="text-xs text-slate-500">From </span>
              <span className="text-base font-semibold text-slate-900 tabular-nums">
                ${provider.startingPrice}
              </span>
            </div>
          </div>

          <Link
            to={`/providers/${provider._id}`}
            className="mt-4 inline-flex w-full items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-900 hover:border-blue-600 hover:bg-blue-600 hover:text-white transition-colors"
          >
            View Profile
          </Link>
        </div>
      </div>
    </article>
  );
}
