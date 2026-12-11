import fs from 'fs';
import path from 'path';
import { Response } from 'express';
import { db } from '../config/db.ts';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import { PRIVATE_VERIFICATION_DIR } from '../middleware/upload.ts';
import { asTrimmedString, isValidPhone, parsePositiveNumber } from '../utils/validators.ts';

export async function submitVerification(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }

  const provider = await db.findOne('providers', (p) => p.userId === req.user!._id);
  if (!provider) {
    res.status(404).json({ success: false, message: 'Provider profile not found.' });
    return;
  }

  if (provider.verificationStatus === 'approved') {
    res.status(400).json({ success: false, message: 'Your provider account is already verified.' });
    return;
  }

  const legalName = asTrimmedString(req.body?.legalName, 120);
  const phone = asTrimmedString(req.body?.phone, 25);
  const serviceCategory = asTrimmedString(req.body?.serviceCategory, 80);
  const experience = parsePositiveNumber(req.body?.experience, 0, 60);
  const address = asTrimmedString(req.body?.address, 300);
  const documentType = asTrimmedString(req.body?.documentType, 80);

  if (!legalName || !phone || !isValidPhone(phone) || !serviceCategory || !address || !documentType) {
    res.status(400).json({ success: false, message: 'Please complete all required verification fields.' });
    return;
  }

  if (!req.file) {
    res.status(400).json({ success: false, message: 'Please upload a supporting identity or trade license document.' });
    return;
  }

  const verification = await db.insertOne('verifications', {
    providerId: provider._id,
    legalName,
    phone,
    serviceCategory,
    experience,
    address,
    documentType,
    documentFileName: req.file.originalname.slice(0, 160),
    documentStoredName: req.file.filename,
    documentMimeType: req.file.mimetype,
    status: 'pending',
    rejectionReason: '',
  });

  // Update provider status to pending (provider can never self-approve)
  await db.updateById('providers', provider._id, {
    verificationStatus: 'pending',
    category: serviceCategory,
    experience,
  });

  await db.insertOne('notifications', {
    userId: req.user._id,
    title: 'Verification Request Submitted',
    message: 'Your supporting document was received and queued for manual administrator review.',
    type: 'verification',
    isRead: false,
  });

  res.status(201).json({
    success: true,
    message: 'Verification request submitted for administrator review.',
    verification: {
      ...verification,
      documentStoredName: undefined,
      documentUrl: `/api/verification/document/${verification._id}`,
    },
  });
}

export async function getMyVerification(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }

  const provider = await db.findOne('providers', (p) => p.userId === req.user!._id);
  if (!provider) {
    res.status(404).json({ success: false, message: 'Provider profile not found.' });
    return;
  }

  const records = await db.findAll('verifications', (v) => v.providerId === provider._id);
  const sorted = records
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((v) => ({
      ...v,
      documentStoredName: undefined,
      hasUploadedFile: Boolean(v.documentStoredName),
      documentUrl: v.documentStoredName ? `/api/verification/document/${v._id}` : null,
    }));

  res.json({
    success: true,
    verificationStatus: provider.verificationStatus,
    latest: sorted[0] || null,
    history: sorted,
  });
}

export async function serveVerificationDocument(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }

  const verification = await db.findById('verifications', String(req.params.id));
  if (!verification) {
    res.status(404).json({ success: false, message: 'Verification record not found.' });
    return;
  }

  const provider = await db.findById('providers', verification.providerId);
  const isOwner = provider?.userId === req.user._id;
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isAdmin) {
    res.status(403).json({ success: false, message: 'Access to private verification documents is restricted.' });
    return;
  }

  if (!verification.documentStoredName) {
    res.status(404).json({ success: false, message: 'No uploaded document file is attached to this sample record.' });
    return;
  }

  // Path traversal defense with strict trailing path.sep confinement
  const safeBaseName = path.basename(verification.documentStoredName);
  const resolvedPath = path.resolve(PRIVATE_VERIFICATION_DIR, safeBaseName);
  if (!resolvedPath.startsWith(PRIVATE_VERIFICATION_DIR + path.sep)) {
    res.status(403).json({ success: false, message: 'Invalid document path.' });
    return;
  }

  if (!fs.existsSync(resolvedPath)) {
    res.status(404).json({ success: false, message: 'Document file is no longer available on disk.' });
    return;
  }

  res.setHeader('Content-Type', verification.documentMimeType || 'application/octet-stream');
  res.setHeader('Content-Disposition', `inline; filename="${safeBaseName}"`);
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(resolvedPath);
}
