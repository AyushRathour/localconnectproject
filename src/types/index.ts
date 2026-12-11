export type UserRole = 'customer' | 'provider' | 'admin';
export type VerificationStatus = 'unsubmitted' | 'pending' | 'approved' | 'rejected';
export type BookingStatus = 'pending' | 'accepted' | 'rejected' | 'in_progress' | 'completed' | 'cancelled';
export type PaymentStatus = 'pending' | 'paid' | 'cancelled';

export interface User {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  profileImage: string;
  address: string;
  isActive: boolean;
  isSample?: boolean;
  createdAt: string;
  bookingsCount?: number;
}

export interface ProviderServiceItem {
  id: string;
  name: string;
  description: string;
  price: number;
  duration: string;
}

export interface WorkingHours {
  start: string;
  end: string;
  days: string[];
}

export interface Provider {
  _id: string;
  userId: string;
  category: string;
  headline: string;
  description: string;
  experience: number;
  skills: string[];
  serviceAreas: string[];
  startingPrice: number;
  servicesOffered: ProviderServiceItem[];
  workingHours: WorkingHours;
  portfolioImages: string[];
  verificationStatus: VerificationStatus;
  rating: number;
  reviewCount: number;
  isSample?: boolean;
  createdAt: string;
  savedAt?: string;
  bookingsCount?: number;
  user: {
    _id: string;
    name: string;
    email: string;
    phone: string;
    profileImage: string;
    address: string;
    isActive: boolean;
  };
}

export interface ServiceCategory {
  _id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  icon: string;
  isActive: boolean;
  providerCount?: number;
  createdAt: string;
}

export interface Booking {
  _id: string;
  bookingCode: string;
  customerId: string;
  providerId: string;
  serviceId?: string;
  serviceName: string;
  bookingDate: string;
  timeSlot: string;
  address: string;
  description: string;
  price: number;
  bookingStatus: BookingStatus;
  paymentMethod: 'cash_on_completion';
  paymentStatus: PaymentStatus;
  cancellationReason?: string;
  hasReview?: boolean;
  createdAt: string;
  updatedAt: string;
  customer?: {
    _id: string;
    name: string;
    email: string;
    phone: string;
  } | null;
  provider?: {
    _id: string;
    userId: string;
    category: string;
    verificationStatus: VerificationStatus;
    name: string;
    phone: string;
    profileImage: string;
  } | null;
  customerName?: string;
  customerEmail?: string;
  providerName?: string;
  providerCategory?: string;
}

export interface VerificationRecord {
  _id: string;
  providerId: string;
  legalName: string;
  phone: string;
  serviceCategory: string;
  experience: number;
  address: string;
  documentType: string;
  documentFileName: string;
  documentMimeType: string;
  hasUploadedFile?: boolean;
  documentUrl?: string | null;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewerName?: string | null;
  createdAt: string;
  provider?: {
    _id: string;
    category: string;
    verificationStatus: VerificationStatus;
    isSample?: boolean;
  } | null;
  user?: {
    _id: string;
    name: string;
    email: string;
    phone: string;
  } | null;
}

export interface Review {
  _id: string;
  customerId: string;
  providerId: string;
  bookingId: string;
  rating: number;
  comment: string;
  isHidden?: boolean;
  createdAt: string;
  customerName?: string;
  providerName?: string;
  providerCategory?: string;
  serviceName?: string;
}

export interface NotificationItem {
  _id: string;
  userId: string;
  title: string;
  message: string;
  type: 'booking' | 'verification' | 'review' | 'system';
  isRead: boolean;
  createdAt: string;
}
