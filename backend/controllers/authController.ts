import bcrypt from 'bcryptjs';
import { Request, Response } from 'express';
import { db } from '../config/db.ts';
import {
  AuthenticatedRequest,
  clearAuthCookie,
  sanitizeUser,
  setAuthCookie,
  signAuthToken,
} from '../middleware/auth.ts';
import { asTrimmedString, isValidEmail, isValidPhone } from '../utils/validators.ts';

export async function register(req: Request, res: Response): Promise<void> {
  const name = asTrimmedString(req.body?.name, 100);
  const email = asTrimmedString(req.body?.email, 160).toLowerCase();
  const phone = asTrimmedString(req.body?.phone, 25);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const roleInput = asTrimmedString(req.body?.role, 20).toLowerCase();
  const category = asTrimmedString(req.body?.category, 80) || 'Electrician';

  if (!name || name.length < 2) {
    res.status(400).json({ success: false, message: 'Please provide your full name (at least 2 characters).' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    return;
  }
  if (!phone || !isValidPhone(phone)) {
    res.status(400).json({ success: false, message: 'Please provide a valid phone number.' });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ success: false, message: 'Password must be at least 8 characters long.' });
    return;
  }
  // Security rule: Never allow self-registration as admin
  if (roleInput !== 'customer' && roleInput !== 'provider') {
    res.status(400).json({ success: false, message: 'Account type must be either Customer or Service Provider.' });
    return;
  }

  const existing = await db.findOne('users', (u) => u.email === email);
  if (existing) {
    res.status(409).json({ success: false, message: 'An account with this email address already exists.' });
    return;
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await db.insertOne('users', {
    name,
    email,
    phone,
    password: hashedPassword,
    role: roleInput,
    profileImage: '',
    address: '',
    isActive: true,
    isSample: false,
  });

  if (roleInput === 'provider') {
    await db.insertOne('providers', {
      userId: user._id,
      category,
      headline: `${category} Services`,
      description: '',
      experience: 0,
      skills: [],
      serviceAreas: [],
      startingPrice: 50,
      servicesOffered: [],
      workingHours: { start: '09:00', end: '18:00', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] },
      portfolioImages: [],
      verificationStatus: 'unsubmitted',
      rating: 0,
      reviewCount: 0,
      isSample: false,
    });
  }

  await db.insertOne('notifications', {
    userId: user._id,
    title: 'Welcome to LocalConnect',
    message:
      roleInput === 'provider'
        ? 'Complete your provider profile and submit verification documents to earn the Verified badge.'
        : 'Browse verified local professionals and book services with transparent pricing.',
    type: 'system',
    isRead: false,
  });

  const token = signAuthToken(user);
  setAuthCookie(res, token);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    token,
    user: sanitizeUser(user),
  });
}

export async function login(req: Request, res: Response): Promise<void> {
  const email = asTrimmedString(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!isValidEmail(email) || !password) {
    res.status(400).json({ success: false, message: 'Please enter both a valid email address and password.' });
    return;
  }

  const user = await db.findOne('users', (u) => u.email === email);
  if (!user) {
    res.status(401).json({ success: false, message: 'Invalid email or password.' });
    return;
  }

  if (!user.isActive) {
    res.status(403).json({ success: false, message: 'This account has been suspended. Please contact support.' });
    return;
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    res.status(401).json({ success: false, message: 'Invalid email or password.' });
    return;
  }

  const token = signAuthToken(user);
  setAuthCookie(res, token);

  res.json({
    success: true,
    message: 'Signed in successfully.',
    token,
    user: sanitizeUser(user),
  });
}

export async function logout(_req: Request, res: Response): Promise<void> {
  clearAuthCookie(res);
  res.json({ success: true, message: 'Signed out successfully.' });
}

export async function getMe(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Not authenticated.' });
    return;
  }
  const providerProfile =
    req.user.role === 'provider'
      ? await db.findOne('providers', (p) => p.userId === req.user!._id)
      : null;

  res.json({
    success: true,
    user: req.user,
    providerProfile,
  });
}

export async function updateMyProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }
  const name = asTrimmedString(req.body?.name, 100);
  const phone = asTrimmedString(req.body?.phone, 25);
  const address = asTrimmedString(req.body?.address, 300);

  if (!name || name.length < 2) {
    res.status(400).json({ success: false, message: 'Full name must be at least 2 characters.' });
    return;
  }
  if (!isValidPhone(phone)) {
    res.status(400).json({ success: false, message: 'Please provide a valid phone number.' });
    return;
  }

  const updated = await db.updateById('users', req.user._id, { name, phone, address });
  if (!updated) {
    res.status(404).json({ success: false, message: 'User not found.' });
    return;
  }

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user: sanitizeUser(updated),
  });
}

export async function changePassword(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }
  const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

  if (newPassword.length < 8) {
    res.status(400).json({ success: false, message: 'New password must be at least 8 characters long.' });
    return;
  }

  const fullUser = await db.findById('users', req.user._id);
  if (!fullUser) {
    res.status(404).json({ success: false, message: 'User not found.' });
    return;
  }

  const valid = await bcrypt.compare(currentPassword, fullUser.password);
  if (!valid) {
    res.status(400).json({ success: false, message: 'Current password is incorrect.' });
    return;
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);
  await db.updateById('users', fullUser._id, { password: hashedPassword });

  res.json({ success: true, message: 'Password updated successfully.' });
}

export async function getAdminSetupStatus(_req: Request, res: Response): Promise<void> {
  const existingAdmin = await db.findOne('users', (u) => u.role === 'admin');
  const envConfigured = Boolean(process.env.ADMIN_EMAIL?.trim() && process.env.ADMIN_PASSWORD?.trim());
  res.json({
    success: true,
    adminConfigured: Boolean(existingAdmin) || envConfigured,
    canClaimInitialAdmin: !existingAdmin && !envConfigured,
  });
}

let adminClaimInFlight = false;

export async function setupInitialAdmin(req: Request, res: Response): Promise<void> {
  if (adminClaimInFlight) {
    res.status(409).json({ success: false, message: 'Admin setup is currently in progress.' });
    return;
  }

  const envConfigured = Boolean(process.env.ADMIN_EMAIL?.trim() && process.env.ADMIN_PASSWORD?.trim());
  if (envConfigured) {
    res.status(403).json({ success: false, message: 'Administrator credentials are already configured via environment variables.' });
    return;
  }

  const existingAdmin = await db.findOne('users', (u) => u.role === 'admin');
  if (existingAdmin) {
    res.status(403).json({ success: false, message: 'An administrator account has already been set up.' });
    return;
  }

  const name = asTrimmedString(req.body?.name, 100) || 'Platform Administrator';
  const email = asTrimmedString(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!isValidEmail(email)) {
    res.status(400).json({ success: false, message: 'Please enter a valid administrator email address.' });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ success: false, message: 'Administrator password must be at least 8 characters long.' });
    return;
  }

  const emailTaken = await db.findOne('users', (u) => u.email === email);
  if (emailTaken) {
    res.status(409).json({ success: false, message: 'That email is already registered to another account.' });
    return;
  }

  adminClaimInFlight = true;
  try {
    const doubleCheck = await db.findOne('users', (u) => u.role === 'admin');
    if (doubleCheck) {
      res.status(403).json({ success: false, message: 'An administrator account already exists.' });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const adminUser = await db.insertOne('users', {
      name,
      email,
      phone: '',
      password: hashedPassword,
      role: 'admin',
      profileImage: '',
      address: '',
      isActive: true,
      isSample: false,
    });

    const token = signAuthToken(adminUser);
    setAuthCookie(res, token);

    res.status(201).json({
      success: true,
      message: 'Initial administrator account created and signed in.',
      token,
      user: sanitizeUser(adminUser),
    });
  } finally {
    adminClaimInFlight = false;
  }
}
