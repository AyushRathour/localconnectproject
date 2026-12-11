import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import {
  IUser,
  IProvider,
  IService,
  IBooking,
  IVerification,
  IReview,
  ISavedProvider,
  INotification,
  IContactMessage,
  UserModel,
  ProviderModel,
  ServiceModel,
  BookingModel,
  VerificationModel,
  ReviewModel,
  SavedProviderModel,
  NotificationModel,
  ContactMessageModel,
} from '../models/index.ts';

interface LocalDatabaseSchema {
  users: IUser[];
  providers: IProvider[];
  services: IService[];
  bookings: IBooking[];
  verifications: IVerification[];
  reviews: IReview[];
  savedProviders: ISavedProvider[];
  notifications: INotification[];
  contactMessages: IContactMessage[];
}

export type CollectionName = keyof LocalDatabaseSchema;

const DATA_DIR = path.resolve(process.cwd(), 'backend/data');
const DATA_FILE = path.join(DATA_DIR, 'localconnect.db.json');

let usingMongo = false;
let memoryStore: LocalDatabaseSchema = {
  users: [],
  providers: [],
  services: [],
  bookings: [],
  verifications: [],
  reviews: [],
  savedProviders: [],
  notifications: [],
  contactMessages: [],
};

const modelMap: Record<CollectionName, mongoose.Model<mongoose.Document>> = {
  users: UserModel,
  providers: ProviderModel,
  services: ServiceModel,
  bookings: BookingModel,
  verifications: VerificationModel,
  reviews: ReviewModel,
  savedProviders: SavedProviderModel,
  notifications: NotificationModel,
  contactMessages: ContactMessageModel,
};

function generateObjectId(): string {
  return crypto.randomBytes(12).toString('hex');
}

function loadLocalStore(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(DATA_FILE)) {
    try {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<LocalDatabaseSchema>;
      memoryStore = {
        users: parsed.users || [],
        providers: parsed.providers || [],
        services: parsed.services || [],
        bookings: parsed.bookings || [],
        verifications: parsed.verifications || [],
        reviews: parsed.reviews || [],
        savedProviders: parsed.savedProviders || [],
        notifications: parsed.notifications || [],
        contactMessages: parsed.contactMessages || [],
      };
    } catch {
      saveLocalStore();
    }
  } else {
    saveLocalStore();
  }
}

function saveLocalStore(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(memoryStore, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DATA_FILE);
}

function normalizeMongoDoc<T>(doc: unknown): T {
  if (!doc) return doc as T;
  const obj = typeof (doc as { toObject?: () => Record<string, unknown> }).toObject === 'function'
    ? (doc as { toObject: () => Record<string, unknown> }).toObject()
    : (doc as Record<string, unknown>);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (k === '__v') continue;
    if (v && typeof v === 'object' && '_bsontype' in (v as Record<string, unknown>)) {
      out[k] = String(v);
    } else if (v instanceof Date) {
      out[k] = v.toISOString();
    } else {
      out[k] = v;
    }
  }
  if (out._id !== undefined) out._id = String(out._id);
  return out as T;
}

export function isMongoConnected(): boolean {
  return usingMongo;
}

export async function connectDatabase(): Promise<void> {
  const mongoUri = process.env.MONGO_URI?.trim();
  if (mongoUri) {
    try {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
      usingMongo = true;
      console.log('[LocalConnect DB] Connected to MongoDB.');
    } catch (err) {
      console.warn('[LocalConnect DB] Could not connect to MONGO_URI; falling back to local persistent JSON store.', (err as Error).message);
      usingMongo = false;
      loadLocalStore();
    }
  } else {
    usingMongo = false;
    loadLocalStore();
  }

  await ensureInitialSeed();
}

export const db = {
  async findAll<K extends CollectionName>(
    collection: K,
    predicate?: (item: LocalDatabaseSchema[K][number]) => boolean
  ): Promise<LocalDatabaseSchema[K]> {
    if (usingMongo) {
      const docs = await modelMap[collection].find({}).lean();
      const normalized = docs.map((d) => normalizeMongoDoc<LocalDatabaseSchema[K][number]>(d));
      return (predicate ? normalized.filter(predicate) : normalized) as LocalDatabaseSchema[K];
    }
    const items = memoryStore[collection] as LocalDatabaseSchema[K][number][];
    const cloned = items.map((item) => structuredClone(item));
    return (predicate ? cloned.filter(predicate) : cloned) as LocalDatabaseSchema[K];
  },

  async findOne<K extends CollectionName>(
    collection: K,
    predicate: (item: LocalDatabaseSchema[K][number]) => boolean
  ): Promise<LocalDatabaseSchema[K][number] | null> {
    const all = await this.findAll(collection, predicate);
    return all[0] || null;
  },

  async findById<K extends CollectionName>(
    collection: K,
    id: string
  ): Promise<LocalDatabaseSchema[K][number] | null> {
    if (!id || typeof id !== 'string') return null;
    if (usingMongo) {
      if (!mongoose.isValidObjectId(id)) return null;
      const doc = await modelMap[collection].findById(id).lean();
      return doc ? normalizeMongoDoc<LocalDatabaseSchema[K][number]>(doc) : null;
    }
    const item = (memoryStore[collection] as Array<{ _id: string }>).find((d) => d._id === id);
    return item ? (structuredClone(item) as LocalDatabaseSchema[K][number]) : null;
  },

  async insertOne<K extends CollectionName>(
    collection: K,
    data: Omit<LocalDatabaseSchema[K][number], '_id' | 'createdAt'> & { _id?: string; createdAt?: string }
  ): Promise<LocalDatabaseSchema[K][number]> {
    const now = new Date().toISOString();
    if (usingMongo) {
      const created = await modelMap[collection].create(data);
      return normalizeMongoDoc<LocalDatabaseSchema[K][number]>(created);
    }
    const record = {
      ...data,
      _id: data._id || generateObjectId(),
      createdAt: data.createdAt || now,
    } as LocalDatabaseSchema[K][number];
    (memoryStore[collection] as LocalDatabaseSchema[K][number][]).push(structuredClone(record));
    saveLocalStore();
    return structuredClone(record);
  },

  async updateById<K extends CollectionName>(
    collection: K,
    id: string,
    updates: Partial<LocalDatabaseSchema[K][number]>
  ): Promise<LocalDatabaseSchema[K][number] | null> {
    if (!id || typeof id !== 'string') return null;
    if (usingMongo) {
      if (!mongoose.isValidObjectId(id)) return null;
      const updated = await modelMap[collection].findByIdAndUpdate(id, { $set: updates }, { new: true }).lean();
      return updated ? normalizeMongoDoc<LocalDatabaseSchema[K][number]>(updated) : null;
    }
    const arr = memoryStore[collection] as Array<{ _id: string }>;
    const idx = arr.findIndex((item) => item._id === id);
    if (idx === -1) return null;
    const merged = { ...arr[idx], ...updates, _id: id };
    arr[idx] = structuredClone(merged);
    saveLocalStore();
    return structuredClone(merged) as LocalDatabaseSchema[K][number];
  },

  async deleteById<K extends CollectionName>(collection: K, id: string): Promise<boolean> {
    if (!id || typeof id !== 'string') return false;
    if (usingMongo) {
      if (!mongoose.isValidObjectId(id)) return false;
      const res = await modelMap[collection].findByIdAndDelete(id);
      return Boolean(res);
    }
    const arr = memoryStore[collection] as Array<{ _id: string }>;
    const idx = arr.findIndex((item) => item._id === id);
    if (idx === -1) return false;
    arr.splice(idx, 1);
    saveLocalStore();
    return true;
  },
};

export const DEFAULT_SERVICES = [
  {
    name: 'Electrician',
    slug: 'electrician',
    category: 'Electrician',
    icon: 'Zap',
    description: 'Panel upgrades, circuit troubleshooting, wiring installations, lighting fixtures, and electrical safety inspections.',
    isActive: true,
  },
  {
    name: 'Plumber',
    slug: 'plumber',
    category: 'Plumber',
    icon: 'Droplets',
    description: 'Leak detection, pipe repairs, faucet and fixture installations, drain clearing, and water heater service.',
    isActive: true,
  },
  {
    name: 'Carpenter',
    slug: 'carpenter',
    category: 'Carpenter',
    icon: 'Hammer',
    description: 'Custom cabinetry, shelving installations, door framing, deck repairs, and fine residential woodwork.',
    isActive: true,
  },
  {
    name: 'Home Cleaning',
    slug: 'home-cleaning',
    category: 'Home Cleaning',
    icon: 'Sparkles',
    description: 'Deep kitchen and bathroom sanitization, move-in/move-out cleaning, and recurring residential housekeeping.',
    isActive: true,
  },
  {
    name: 'AC Repair',
    slug: 'ac-repair',
    category: 'AC Repair',
    icon: 'Wind',
    description: 'Split and central AC diagnostics, seasonal tune-ups, refrigerant checks, filter cleaning, and thermostat setup.',
    isActive: true,
  },
  {
    name: 'Painter',
    slug: 'painter',
    category: 'Painter',
    icon: 'Paintbrush',
    description: 'Interior room painting, exterior trim refinishing, drywall patching, surface priming, and wallpaper removal.',
    isActive: true,
  },
  {
    name: 'Appliance Repair',
    slug: 'appliance-repair',
    category: 'Appliance Repair',
    icon: 'Wrench',
    description: 'Diagnostics and repairs for refrigerators, washing machines, dryers, dishwashers, and kitchen ovens.',
    isActive: true,
  },
  {
    name: 'Tutor',
    slug: 'tutor',
    category: 'Tutor',
    icon: 'GraduationCap',
    description: 'In-home academic tutoring for mathematics, science, languages, and standardized exam preparation.',
    isActive: true,
  },
];

export const SAMPLE_PROVIDERS_SEED = [
  {
    name: 'Daniel Brooks',
    email: 'daniel.brooks.sample@localconnect.example',
    phone: '+1 (512) 555-0142',
    address: '214 Cedar Park Ave, Austin, TX',
    profileImage: '/src/assets/images/pro_electrician_1797005508902.jpg',
    category: 'Electrician',
    headline: 'Master Residential Electrician & Panel Specialist',
    description:
      'Licensed residential electrician with over 9 years of hands-on experience troubleshooting home circuits, upgrading 200A breaker panels, installing EV chargers, and modernizing recessed lighting safely and to code.',
    experience: 9,
    skills: ['Circuit Diagnostics', 'Panel Upgrades', 'EV Charger Setup', 'Recessed Lighting', 'GFCI Outlets'],
    serviceAreas: ['Austin', 'Round Rock', 'Cedar Park', 'Downtown'],
    startingPrice: 75,
    verificationStatus: 'approved' as const,
    servicesOffered: [
      { id: 'srv-db-1', name: 'Electrical Troubleshooting & Inspection', description: 'Full diagnostic check for faulty outlets, tripping breakers, or wiring issues.', price: 75, duration: '1 hr' },
      { id: 'srv-db-2', name: 'Ceiling Fan or Light Fixture Installation', description: 'Safe removal of existing fixture and installation of new lighting or ceiling fan.', price: 110, duration: '1.5 hrs' },
      { id: 'srv-db-3', name: '240V EV Charger Circuit Installation', description: 'Dedicated circuit installation and testing for home Level 2 electric vehicle chargers.', price: 320, duration: '3 hrs' },
    ],
    workingHours: { start: '08:00', end: '18:00', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] },
    portfolioImages: [
      '/src/assets/images/pro_electrician_1797005508902.jpg',
      '/src/assets/images/hero_service_pro_1797005508196.jpg',
    ],
  },
  {
    name: 'Hannah Morales',
    email: 'hannah.morales.sample@localconnect.example',
    phone: '+1 (512) 555-0188',
    address: '890 South Congress Ave, Austin, TX',
    profileImage: '/src/assets/images/pro_plumber_1797005510168.jpg',
    category: 'Plumber',
    headline: 'Residential Plumbing & Fixture Installation',
    description:
      'Detail-oriented residential plumber focusing on clean, durable pipe repairs, kitchen and bathroom fixture upgrades, leak diagnostics, and tankless water heater maintenance.',
    experience: 7,
    skills: ['Leak Detection', 'Faucet Installation', 'Drain Clearing', 'Water Heaters', 'Pipe Repair'],
    serviceAreas: ['Austin', 'South Austin', 'Sunset Valley', 'Westlake'],
    startingPrice: 80,
    verificationStatus: 'approved' as const,
    servicesOffered: [
      { id: 'srv-hm-1', name: 'Leak Repair & Pipe Diagnostics', description: 'Locate and repair sink, toilet, or under-counter water line leaks.', price: 80, duration: '1 hr' },
      { id: 'srv-hm-2', name: 'Kitchen or Bath Faucet Replacement', description: 'Complete removal of old hardware and leak-tested installation of new faucet.', price: 125, duration: '1.5 hrs' },
      { id: 'srv-hm-3', name: 'Water Heater Maintenance & Flush', description: 'Annual sediment flush, pressure relief valve check, and burner inspection.', price: 150, duration: '2 hrs' },
    ],
    workingHours: { start: '08:30', end: '17:30', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] },
    portfolioImages: ['/src/assets/images/pro_plumber_1797005510168.jpg'],
  },
  {
    name: 'Martin Lindqvist',
    email: 'martin.lindqvist.sample@localconnect.example',
    phone: '+1 (512) 555-0164',
    address: '412 East 11th St, Austin, TX',
    profileImage: '/src/assets/images/pro_carpenter_1797005509934.jpg',
    category: 'Carpenter',
    headline: 'Finish Carpenter & Custom Built-In Woodwork',
    description:
      'Over 12 years crafting custom shelving, interior trim, solid wood door fitting, and architectural millwork for homeowners who expect clean joinery and tidy worksites.',
    experience: 12,
    skills: ['Built-In Shelving', 'Door Alignment', 'Cabinet Repair', 'Trim & Molding', 'Deck Restoration'],
    serviceAreas: ['Austin', 'East Austin', 'Hyde Park', 'Mueller'],
    startingPrice: 90,
    verificationStatus: 'approved' as const,
    servicesOffered: [
      { id: 'srv-ml-1', name: 'Interior Door & Hardware Fitting', description: 'Plane, align, and fit sticking doors, hinges, and mortise locks.', price: 90, duration: '1.5 hrs' },
      { id: 'srv-ml-2', name: 'Custom Wall Shelving Installation', description: 'Precision mounting and custom cut floating or bracketed hardwood shelving.', price: 185, duration: '3 hrs' },
      { id: 'srv-ml-3', name: 'Kitchen Cabinet Hinge & Drawer Repair', description: 'Restore misaligned drawers, soft-close slides, and cabinet doors.', price: 110, duration: '2 hrs' },
    ],
    workingHours: { start: '09:00', end: '18:00', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] },
    portfolioImages: ['/src/assets/images/pro_carpenter_1797005509934.jpg'],
  },
  {
    name: 'Ryan Kowalski',
    email: 'ryan.kowalski.sample@localconnect.example',
    phone: '+1 (512) 555-0193',
    address: '1505 Burnet Rd, Austin, TX',
    profileImage: '/src/assets/images/pro_ac_tech_1797005511214.jpg',
    category: 'AC Repair',
    headline: 'Certified HVAC & Split AC Service Technician',
    description:
      'EPA-certified HVAC technician specializing in ductless mini-split maintenance, residential AC diagnostics, coil cleaning, and smart thermostat calibration for reliable summer cooling.',
    experience: 8,
    skills: ['AC Diagnostics', 'Split Unit Service', 'Coil Cleaning', 'Smart Thermostats', 'Airflow Balancing'],
    serviceAreas: ['Austin', 'North Austin', 'Pflugerville', 'Round Rock'],
    startingPrice: 85,
    verificationStatus: 'approved' as const,
    servicesOffered: [
      { id: 'srv-rk-1', name: 'AC Diagnostic & Cooling Check', description: 'Complete inspection of compressor, capacitor, airflow, and refrigerant levels.', price: 85, duration: '1 hr' },
      { id: 'srv-rk-2', name: 'Split AC Deep Cleaning & Tune-Up', description: 'Evaporator coil wash, drain line flush, and filter sanitization.', price: 130, duration: '2 hrs' },
      { id: 'srv-rk-3', name: 'Smart Thermostat Installation', description: 'Wiring setup, C-wire verification, and heating/cooling cycle test.', price: 115, duration: '1.5 hrs' },
    ],
    workingHours: { start: '08:00', end: '19:00', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] },
    portfolioImages: ['/src/assets/images/pro_ac_tech_1797005511214.jpg'],
  },
  {
    name: 'Claire Bennett',
    email: 'claire.bennett.sample@localconnect.example',
    phone: '+1 (512) 555-0129',
    address: '308 Barton Springs Rd, Austin, TX',
    profileImage: '/src/assets/images/pro_home_cleaning_1797005510747.jpg',
    category: 'Home Cleaning',
    headline: 'Eco-Conscious Deep Home Cleaning Specialist',
    description:
      'Thorough residential cleaning service using non-toxic, plant-derived cleaning products. Experienced in deep kitchen detailing, bathroom descaling, and move-out turnovers.',
    experience: 5,
    skills: ['Deep Kitchen Cleaning', 'Move-Out Cleaning', 'Eco Products', 'Bathroom Sanitization', 'Floor Care'],
    serviceAreas: ['Austin', 'Barton Hills', 'Downtown', 'Zilker'],
    startingPrice: 65,
    verificationStatus: 'pending' as const,
    servicesOffered: [
      { id: 'srv-cb-1', name: 'Standard Apartment Cleaning (Up to 2 Bed)', description: 'Kitchen surfaces, bathrooms, floors, dusting, and trash removal.', price: 65, duration: '2 hrs' },
      { id: 'srv-cb-2', name: 'Deep Home Sanitization', description: 'Baseboards, inside appliances, cabinet fronts, grout scrubbing, and window sills.', price: 145, duration: '4 hrs' },
    ],
    workingHours: { start: '09:00', end: '17:00', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] },
    portfolioImages: ['/src/assets/images/pro_home_cleaning_1797005510747.jpg'],
  },
  {
    name: 'Nikhil Sharma',
    email: 'nikhil.sharma.sample@localconnect.example',
    phone: '+1 (512) 555-0177',
    address: '720 Lamar Blvd, Austin, TX',
    profileImage: '',
    category: 'Appliance Repair',
    headline: 'Home Appliance Diagnostics & Repair Technician',
    description:
      'Independent technician repairing major household appliances including front-load washers, refrigerators, dishwashers, and electric ranges with transparent upfront estimates.',
    experience: 6,
    skills: ['Washer & Dryer Repair', 'Refrigerator Cooling', 'Dishwasher Pumps', 'Oven Elements'],
    serviceAreas: ['Austin', 'Cedar Park', 'Leander', 'North Austin'],
    startingPrice: 70,
    verificationStatus: 'pending' as const,
    servicesOffered: [
      { id: 'srv-ns-1', name: 'Appliance Diagnostic Visit', description: 'Fault-code analysis and repair estimate applied toward service if approved.', price: 70, duration: '1 hr' },
      { id: 'srv-ns-2', name: 'Washer / Dryer Mechanical Repair', description: 'Belt, drain pump, heating element, or door latch replacement labor.', price: 135, duration: '2 hrs' },
    ],
    workingHours: { start: '09:00', end: '18:00', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] },
    portfolioImages: [],
  },
];

export async function ensureInitialSeed(): Promise<void> {
  // 1. Seed default service categories if empty
  const existingServices = await db.findAll('services');
  if (existingServices.length === 0) {
    for (const srv of DEFAULT_SERVICES) {
      await db.insertOne('services', srv);
    }
  }

  // 2. Seed sample development providers if none exist (clearly marked isSample: true, NO fake reviews)
  const existingProviders = await db.findAll('providers');
  if (existingProviders.length === 0) {
    const samplePasswordHash = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10);
    for (const sample of SAMPLE_PROVIDERS_SEED) {
      const existingUser = await db.findOne('users', (u) => u.email === sample.email);
      if (existingUser) continue;

      const user = await db.insertOne('users', {
        name: sample.name,
        email: sample.email,
        phone: sample.phone,
        password: samplePasswordHash,
        role: 'provider',
        profileImage: sample.profileImage,
        address: sample.address,
        isActive: true,
        isSample: true,
      });

      const provider = await db.insertOne('providers', {
        userId: user._id,
        category: sample.category,
        headline: sample.headline,
        description: sample.description,
        experience: sample.experience,
        skills: sample.skills,
        serviceAreas: sample.serviceAreas,
        startingPrice: sample.startingPrice,
        servicesOffered: sample.servicesOffered,
        workingHours: sample.workingHours,
        portfolioImages: sample.portfolioImages,
        verificationStatus: sample.verificationStatus,
        rating: 0,
        reviewCount: 0,
        isSample: true,
      });

      if (sample.verificationStatus === 'pending') {
        await db.insertOne('verifications', {
          providerId: provider._id,
          legalName: sample.name,
          phone: sample.phone,
          serviceCategory: sample.category,
          experience: sample.experience,
          address: sample.address,
          documentType: 'Trade License / State ID',
          documentFileName: 'sample-verification-record.txt',
          documentStoredName: '',
          documentMimeType: 'text/plain',
          status: 'pending',
          rejectionReason: '',
        });
      }
    }
  }

  // 3. If ADMIN_EMAIL and ADMIN_PASSWORD are configured in environment, ensure admin exists and sync password
  const envAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const envAdminPassword = process.env.ADMIN_PASSWORD?.trim();
  if (envAdminEmail && envAdminPassword) {
    const hashedPassword = await bcrypt.hash(envAdminPassword, 10);
    const existingAdmin = await db.findOne('users', (u) => u.email === envAdminEmail);
    if (!existingAdmin) {
      await db.insertOne('users', {
        name: 'Platform Administrator',
        email: envAdminEmail,
        phone: '',
        password: hashedPassword,
        role: 'admin',
        profileImage: '',
        address: '',
        isActive: true,
        isSample: false,
      });
    } else {
      await db.updateById('users', existingAdmin._id, {
        role: 'admin',
        password: hashedPassword,
        isActive: true,
      });
    }
  }
}
