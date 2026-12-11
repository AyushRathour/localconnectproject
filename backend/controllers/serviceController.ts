import { Request, Response } from 'express';
import { db } from '../config/db.ts';
import { asTrimmedString, slugify } from '../utils/validators.ts';

export async function getServices(req: Request, res: Response): Promise<void> {
  const includeInactive = req.query.includeInactive === 'true';
  const services = await db.findAll('services', (s) => (includeInactive ? true : s.isActive));
  const providers = await db.findAll('providers');
  const users = await db.findAll('users');
  const activeUserIds = new Set(users.filter((u) => u.isActive).map((u) => u._id));

  const enriched = services.map((service) => {
    const providerCount = providers.filter(
      (p) => p.category.toLowerCase() === service.category.toLowerCase() && activeUserIds.has(p.userId)
    ).length;
    return { ...service, providerCount };
  });

  res.json({ success: true, services: enriched });
}

export async function getServiceById(req: Request, res: Response): Promise<void> {
  const service = await db.findById('services', String(req.params.id));
  if (!service) {
    res.status(404).json({ success: false, message: 'Service category not found.' });
    return;
  }
  res.json({ success: true, service });
}

export async function createService(req: Request, res: Response): Promise<void> {
  const name = asTrimmedString(req.body?.name, 80);
  const category = asTrimmedString(req.body?.category, 80) || name;
  const description = asTrimmedString(req.body?.description, 400);
  const icon = asTrimmedString(req.body?.icon, 40) || 'Wrench';

  if (!name || name.length < 2) {
    res.status(400).json({ success: false, message: 'Service name must be at least 2 characters.' });
    return;
  }

  const slug = slugify(name);
  const duplicate = await db.findOne(
    'services',
    (s) => s.slug === slug || s.name.toLowerCase() === name.toLowerCase()
  );
  if (duplicate) {
    res.status(409).json({ success: false, message: 'A service category with this name already exists.' });
    return;
  }

  const service = await db.insertOne('services', {
    name,
    slug,
    category,
    description,
    icon,
    isActive: true,
  });

  res.status(201).json({ success: true, message: 'Service category created.', service });
}

export async function updateService(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id);
  const existing = await db.findById('services', id);
  if (!existing) {
    res.status(404).json({ success: false, message: 'Service category not found.' });
    return;
  }

  const name = req.body?.name !== undefined ? asTrimmedString(req.body.name, 80) : existing.name;
  const category = req.body?.category !== undefined ? asTrimmedString(req.body.category, 80) : existing.category;
  const description = req.body?.description !== undefined ? asTrimmedString(req.body.description, 400) : existing.description;
  const icon = req.body?.icon !== undefined ? asTrimmedString(req.body.icon, 40) : existing.icon;
  const isActive = typeof req.body?.isActive === 'boolean' ? req.body.isActive : existing.isActive;

  if (!name || name.length < 2) {
    res.status(400).json({ success: false, message: 'Service name must be at least 2 characters.' });
    return;
  }

  const updated = await db.updateById('services', id, {
    name,
    slug: slugify(name),
    category,
    description,
    icon,
    isActive,
  });

  res.json({ success: true, message: 'Service category updated.', service: updated });
}

export async function deleteService(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id);
  const deleted = await db.deleteById('services', id);
  if (!deleted) {
    res.status(404).json({ success: false, message: 'Service category not found.' });
    return;
  }
  res.json({ success: true, message: 'Service category deleted.' });
}
