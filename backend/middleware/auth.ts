import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';
import { db } from '../config/db.ts';
import { IUser, UserRole } from '../models/index.ts';

// Use configured JWT_SECRET or generate a cryptographically strong ephemeral runtime secret
const RUNTIME_JWT_SECRET = process.env.JWT_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
export const AUTH_COOKIE_NAME = 'lc_session';

export interface AuthenticatedRequest extends Request {
  user?: Omit<IUser, 'password'>;
  authSource?: 'bearer' | 'cookie';
}

export function sanitizeUser(user: IUser): Omit<IUser, 'password'> {
  const { password: _password, ...safe } = user;
  return safe;
}

export function signAuthToken(user: Pick<IUser, '_id' | 'role'>): string {
  return jwt.sign({ id: user._id, role: user.role }, RUNTIME_JWT_SECRET, {
    expiresIn: '7d',
  });
}

export function setAuthCookie(res: Response, token: string): void {
  const maxAgeSeconds = 7 * 24 * 60 * 60;
  // Set iframe-compatible partitioned HttpOnly cookie for HTTPS preview & production
  const isHttps = process.env.NODE_ENV === 'production' || Boolean(process.env.APP_URL?.startsWith('https://'));
  const parts = [
    `${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${maxAgeSeconds}`,
    'HttpOnly',
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isHttps) {
    parts.push('Secure', 'Partitioned');
  }
  res.append('Set-Cookie', parts.join('; '));
}

export function clearAuthCookie(res: Response): void {
  const isHttps = process.env.NODE_ENV === 'production' || Boolean(process.env.APP_URL?.startsWith('https://'));
  const parts = [
    `${AUTH_COOKIE_NAME}=`,
    'Path=/',
    'Max-Age=0',
    'HttpOnly',
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isHttps) {
    parts.push('Secure', 'Partitioned');
  }
  res.append('Set-Cookie', parts.join('; '));
}

function extractToken(req: Request): { token: string | null; source: 'bearer' | 'cookie' | null } {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return { token, source: 'bearer' };
  }
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken.trim()) {
    return { token: cookieToken.trim(), source: 'cookie' };
  }
  return { token: null, source: null };
}

function verifyCsrfForCookieMutation(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) return true;
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') return true;

  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host;
  if (origin && host) {
    try {
      const parsed = new URL(origin);
      if (parsed.host === host) return true;
    } catch {
      return false;
    }
  }
  return false;
}

export async function authenticate(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { token, source } = extractToken(req);
    if (!token || !source) {
      res.status(401).json({ success: false, message: 'Authentication required. Please log in.' });
      return;
    }

    if (source === 'cookie' && !verifyCsrfForCookieMutation(req)) {
      res.status(403).json({ success: false, message: 'Request origin verification failed.' });
      return;
    }

    const decoded = jwt.verify(token, RUNTIME_JWT_SECRET) as { id?: string; role?: UserRole };
    if (!decoded?.id || typeof decoded.id !== 'string') {
      res.status(401).json({ success: false, message: 'Invalid session token.' });
      return;
    }

    const user = await db.findById('users', decoded.id);
    if (!user) {
      res.status(401).json({ success: false, message: 'Account no longer exists.' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ success: false, message: 'This account has been suspended by an administrator.' });
      return;
    }

    req.user = sanitizeUser(user);
    req.authSource = source;
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Session expired or invalid. Please log in again.' });
  }
}

export async function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { token, source } = extractToken(req);
    if (token && source) {
      const decoded = jwt.verify(token, RUNTIME_JWT_SECRET) as { id?: string };
      if (decoded?.id) {
        const user = await db.findById('users', decoded.id);
        if (user && user.isActive) {
          req.user = sanitizeUser(user);
          req.authSource = source;
        }
      }
    }
  } catch {
    // Ignore invalid optional auth tokens
  }
  next();
}

export function authorize(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ success: false, message: 'You do not have permission to access this resource.' });
      return;
    }
    next();
  };
}

export function errorHandler(
  err: Error & { statusCode?: number; code?: string },
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err.code === 'LIMIT_FILE_SIZE') {
    res.status(400).json({ success: false, message: 'File size exceeds the 5 MB upload limit.' });
    return;
  }
  const status = err.statusCode && err.statusCode >= 400 && err.statusCode < 600 ? err.statusCode : 500;
  res.status(status).json({
    success: false,
    message: status === 500 ? 'An unexpected server error occurred.' : err.message,
  });
}
