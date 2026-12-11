import {
  CheckCircle2,
  Clock,
  ShieldCheck,
  ShieldAlert,
  XCircle,
  PlayCircle,
  Ban,
} from 'lucide-react';
import { BookingStatus, VerificationStatus } from '../types';

export function VerificationStatusLabel({ status }: { status: VerificationStatus }) {
  if (status === 'approved') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
        <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
        <span>Verified Provider</span>
      </span>
    );
  }
  if (status === 'pending') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
        <Clock className="h-3.5 w-3.5 text-amber-600 shrink-0" />
        <span>Verification Pending</span>
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
        <ShieldAlert className="h-3.5 w-3.5 text-red-600 shrink-0" />
        <span>Verification Rejected</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
      <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
      <span>Unverified</span>
    </span>
  );
}

export function BookingStatusLabel({ status }: { status: BookingStatus }) {
  switch (status) {
    case 'pending':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
          <Clock className="h-3.5 w-3.5 text-amber-600 shrink-0" />
          <span>Pending</span>
        </span>
      );
    case 'accepted':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700">
          <CheckCircle2 className="h-3.5 w-3.5 text-blue-600 shrink-0" />
          <span>Accepted</span>
        </span>
      );
    case 'in_progress':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700">
          <PlayCircle className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
          <span>In Progress</span>
        </span>
      );
    case 'completed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
          <span>Completed</span>
        </span>
      );
    case 'rejected':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
          <XCircle className="h-3.5 w-3.5 text-red-600 shrink-0" />
          <span>Rejected</span>
        </span>
      );
    case 'cancelled':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
          <Ban className="h-3.5 w-3.5 text-slate-500 shrink-0" />
          <span>Cancelled</span>
        </span>
      );
  }
}
