import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';

export const PUBLIC_UPLOAD_DIR = path.resolve(process.cwd(), 'backend/uploads/public');
export const PRIVATE_VERIFICATION_DIR = path.resolve(process.cwd(), 'backend/uploads/private');

for (const dir of [PUBLIC_UPLOAD_DIR, PRIVATE_VERIFICATION_DIR]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

const IMAGE_MIME_MAP: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const VERIFICATION_MIME_MAP: Record<string, string> = {
  ...IMAGE_MIME_MAP,
  'application/pdf': '.pdf',
};

const publicStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, PUBLIC_UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = IMAGE_MIME_MAP[file.mimetype] || '.jpg';
    cb(null, `${Date.now()}-${crypto.randomBytes(10).toString('hex')}${ext}`);
  },
});

const privateStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, PRIVATE_VERIFICATION_DIR),
  filename: (_req, file, cb) => {
    const ext = VERIFICATION_MIME_MAP[file.mimetype] || '.pdf';
    cb(null, `ver-${Date.now()}-${crypto.randomBytes(12).toString('hex')}${ext}`);
  },
});

export const uploadPublicImage = multer({
  storage: publicStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (IMAGE_MIME_MAP[file.mimetype]) {
      cb(null, true);
    } else {
      const err = new Error('Only JPG, PNG, and WEBP image files are allowed.') as Error & { statusCode?: number };
      err.statusCode = 400;
      cb(err);
    }
  },
});

export const uploadVerificationDoc = multer({
  storage: privateStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (VERIFICATION_MIME_MAP[file.mimetype]) {
      cb(null, true);
    } else {
      const err = new Error('Only PDF, JPG, PNG, and WEBP files are allowed for verification documents.') as Error & { statusCode?: number };
      err.statusCode = 400;
      cb(err);
    }
  },
});
