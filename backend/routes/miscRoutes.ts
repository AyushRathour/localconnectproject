import { Router, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { db } from '../config/db.ts';
import { authenticate, AuthenticatedRequest } from '../middleware/auth.ts';
import { asTrimmedString, isValidEmail } from '../utils/validators.ts';

const router = Router();

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many inquiries submitted. Please try again later.' },
});

router.get('/notifications', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  const items = await db.findAll('notifications', (n) => n.userId === req.user!._id);
  const sorted = items.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 30);
  res.json({ success: true, notifications: sorted });
});

router.patch('/notifications/:id/read', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  const notif = await db.findById('notifications', String(req.params.id));
  if (!notif || notif.userId !== req.user!._id) {
    res.status(404).json({ success: false, message: 'Notification not found.' });
    return;
  }
  await db.updateById('notifications', notif._id, { isRead: true });
  res.json({ success: true });
});

router.patch('/notifications/read-all', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  const items = await db.findAll('notifications', (n) => n.userId === req.user!._id && !n.isRead);
  for (const item of items) {
    await db.updateById('notifications', item._id, { isRead: true });
  }
  res.json({ success: true });
});

router.post('/contact', contactLimiter, async (req: Request, res: Response) => {
  const name = asTrimmedString(req.body?.name, 100);
  const email = asTrimmedString(req.body?.email, 160).toLowerCase();
  const subject = asTrimmedString(req.body?.subject, 160);
  const message = asTrimmedString(req.body?.message, 2000);

  if (!name || name.length < 2) {
    res.status(400).json({ success: false, message: 'Please enter your name.' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    return;
  }
  if (!subject || !message || message.length < 10) {
    res.status(400).json({ success: false, message: 'Please include a subject and message (at least 10 characters).' });
    return;
  }

  await db.insertOne('contactMessages', { name, email, subject, message });
  res.status(201).json({
    success: true,
    message: 'Your message has been received. Our support team will follow up via email.',
  });
});

export default router;
