import mongoose, { Schema, Document, Model } from 'mongoose';

export type UserRole = 'customer' | 'provider' | 'admin';
export type VerificationStatus = 'unsubmitted' | 'pending' | 'approved' | 'rejected';
export type BookingStatus = 'pending' | 'accepted' | 'rejected' | 'in_progress' | 'completed' | 'cancelled';
export type PaymentStatus = 'pending' | 'paid' | 'cancelled';

export interface IUser {
  _id: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  role: UserRole;
  profileImage: string;
  address: string;
  isActive: boolean;
  isSample?: boolean;
  createdAt: string;
}

export interface IProviderServiceItem {
  id: string;
  name: string;
  description: string;
  price: number;
  duration: string;
}

export interface IWorkingHours {
  start: string;
  end: string;
  days: string[];
}

export interface IProvider {
  _id: string;
  userId: string;
  category: string;
  headline: string;
  description: string;
  experience: number;
  skills: string[];
  serviceAreas: string[];
  startingPrice: number;
  servicesOffered: IProviderServiceItem[];
  workingHours: IWorkingHours;
  portfolioImages: string[];
  verificationStatus: VerificationStatus;
  rating: number;
  reviewCount: number;
  isSample?: boolean;
  createdAt: string;
}

export interface IService {
  _id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  icon: string;
  isActive: boolean;
  createdAt: string;
}

export interface IBooking {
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
  createdAt: string;
  updatedAt: string;
}

export interface IVerification {
  _id: string;
  providerId: string;
  legalName: string;
  phone: string;
  serviceCategory: string;
  experience: number;
  address: string;
  documentType: string;
  documentFileName: string;
  documentStoredName: string;
  documentMimeType: string;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface IReview {
  _id: string;
  customerId: string;
  providerId: string;
  bookingId: string;
  rating: number;
  comment: string;
  isHidden?: boolean;
  createdAt: string;
}

export interface ISavedProvider {
  _id: string;
  customerId: string;
  providerId: string;
  createdAt: string;
}

export interface INotification {
  _id: string;
  userId: string;
  title: string;
  message: string;
  type: 'booking' | 'verification' | 'review' | 'system';
  isRead: boolean;
  createdAt: string;
}

export interface IContactMessage {
  _id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

// ============================================================
// Mongoose Schemas (Used when MONGO_URI is configured)
// ============================================================

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    phone: { type: String, default: '', trim: true, maxlength: 30 },
    password: { type: String, required: true },
    role: { type: String, enum: ['customer', 'provider', 'admin'], default: 'customer', index: true },
    profileImage: { type: String, default: '' },
    address: { type: String, default: '', maxlength: 300 },
    isActive: { type: Boolean, default: true },
    isSample: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const ProviderSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    category: { type: String, required: true, index: true },
    headline: { type: String, default: '' },
    description: { type: String, default: '', maxlength: 2000 },
    experience: { type: Number, default: 0, min: 0, max: 60 },
    skills: [{ type: String }],
    serviceAreas: [{ type: String, index: true }],
    startingPrice: { type: Number, default: 0, min: 0 },
    servicesOffered: [
      {
        id: String,
        name: String,
        description: String,
        price: Number,
        duration: String,
      },
    ],
    workingHours: {
      start: { type: String, default: '09:00' },
      end: { type: String, default: '18:00' },
      days: { type: [String], default: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] },
    },
    portfolioImages: [{ type: String }],
    verificationStatus: {
      type: String,
      enum: ['unsubmitted', 'pending', 'approved', 'rejected'],
      default: 'unsubmitted',
      index: true,
    },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    isSample: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const ServiceSchema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: '' },
    category: { type: String, required: true, index: true },
    icon: { type: String, default: 'Wrench' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const BookingSchema = new Schema(
  {
    bookingCode: { type: String, required: true, unique: true, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    providerId: { type: Schema.Types.ObjectId, ref: 'Provider', required: true, index: true },
    serviceId: { type: Schema.Types.ObjectId, ref: 'Service' },
    serviceName: { type: String, required: true },
    bookingDate: { type: String, required: true, index: true },
    timeSlot: { type: String, required: true },
    address: { type: String, required: true, maxlength: 400 },
    description: { type: String, required: true, maxlength: 1500 },
    price: { type: Number, required: true, min: 0 },
    bookingStatus: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'in_progress', 'completed', 'cancelled'],
      default: 'pending',
      index: true,
    },
    paymentMethod: { type: String, enum: ['cash_on_completion'], default: 'cash_on_completion' },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'cancelled'], default: 'pending' },
    cancellationReason: { type: String, default: '' },
  },
  { timestamps: true }
);

BookingSchema.index({ providerId: 1, bookingDate: 1, timeSlot: 1 });

const VerificationSchema = new Schema(
  {
    providerId: { type: Schema.Types.ObjectId, ref: 'Provider', required: true, index: true },
    legalName: { type: String, required: true },
    phone: { type: String, required: true },
    serviceCategory: { type: String, required: true },
    experience: { type: Number, required: true, min: 0 },
    address: { type: String, required: true },
    documentType: { type: String, required: true },
    documentFileName: { type: String, required: true },
    documentStoredName: { type: String, required: true },
    documentMimeType: { type: String, required: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
    rejectionReason: { type: String, default: '' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

const ReviewSchema = new Schema(
  {
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    providerId: { type: Schema.Types.ObjectId, ref: 'Provider', required: true, index: true },
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, maxlength: 1000 },
    isHidden: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const SavedProviderSchema = new Schema(
  {
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    providerId: { type: Schema.Types.ObjectId, ref: 'Provider', required: true },
  },
  { timestamps: true }
);
SavedProviderSchema.index({ customerId: 1, providerId: 1 }, { unique: true });

const NotificationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: { type: String, enum: ['booking', 'verification', 'review', 'system'], default: 'system' },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const ContactMessageSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    subject: { type: String, required: true },
    message: { type: String, required: true },
  },
  { timestamps: true }
);

export const UserModel: Model<Document> = mongoose.models.User || mongoose.model('User', UserSchema);
export const ProviderModel: Model<Document> = mongoose.models.Provider || mongoose.model('Provider', ProviderSchema);
export const ServiceModel: Model<Document> = mongoose.models.Service || mongoose.model('Service', ServiceSchema);
export const BookingModel: Model<Document> = mongoose.models.Booking || mongoose.model('Booking', BookingSchema);
export const VerificationModel: Model<Document> = mongoose.models.Verification || mongoose.model('Verification', VerificationSchema);
export const ReviewModel: Model<Document> = mongoose.models.Review || mongoose.model('Review', ReviewSchema);
export const SavedProviderModel: Model<Document> = mongoose.models.SavedProvider || mongoose.model('SavedProvider', SavedProviderSchema);
export const NotificationModel: Model<Document> = mongoose.models.Notification || mongoose.model('Notification', NotificationSchema);
export const ContactMessageModel: Model<Document> = mongoose.models.ContactMessage || mongoose.model('ContactMessage', ContactMessageSchema);
