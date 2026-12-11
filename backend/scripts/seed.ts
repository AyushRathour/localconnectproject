import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectDatabase, db } from '../config/db.ts';

async function runSeed() {
  console.log('Running LocalConnect database seed...');
  await connectDatabase();

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD?.trim();

  if (adminEmail && adminPassword) {
    const existing = await db.findOne('users', (u) => u.email === adminEmail);
    const hash = await bcrypt.hash(adminPassword, 10);
    if (!existing) {
      await db.insertOne('users', {
        name: 'Platform Administrator',
        email: adminEmail,
        phone: '',
        password: hash,
        role: 'admin',
        profileImage: '',
        address: '',
        isActive: true,
        isSample: false,
      });
      console.log(`Seeded admin account: ${adminEmail}`);
    } else {
      await db.updateById('users', existing._id, { role: 'admin', password: hash, isActive: true });
      console.log(`Updated admin account: ${adminEmail}`);
    }
  } else {
    console.log(
      'Tip: Set ADMIN_EMAIL and ADMIN_PASSWORD in .env to seed an admin via CLI, or use the one-time First-Run Admin Setup form on /login.'
    );
  }

  const services = await db.findAll('services');
  const providers = await db.findAll('providers');
  console.log(`Seed complete. Active categories: ${services.length}, providers: ${providers.length}.`);
  process.exit(0);
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
