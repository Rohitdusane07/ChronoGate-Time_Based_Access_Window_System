import { User } from '../models/User.js';

/**
 * Ensures the default Administrator account exists in MongoDB.
 * Does NOT seed any dummy users, windows, logs, history, or notifications
 * so all application metrics and records reflect real-time usage only.
 */
export async function seedIfEmpty({ force = false } = {}) {
  const existingAdmin = await User.findOne({ role: 'ADMIN' });
  if (existingAdmin && !force) {
    return { seeded: false };
  }

  if (!existingAdmin) {
    await User.create({
      fullName: 'Admin',
      username: 'Admin',
      email: 'admin@timegate.com',
      password: 'Rohit123',
      role: 'ADMIN',
      accountStatus: 'ACTIVE',
      department: 'Security Operations',
      phone: '—',
      avatarColor: '#3B82F6',
    });
    console.log('Initialized default Admin account in MongoDB.');
    return { seeded: true };
  }

  return { seeded: false };
}
