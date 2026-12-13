import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { seedIfEmpty } from './seedData.js';

async function run() {
  const force = process.argv.includes('--force');
  await connectDB();
  const res = await seedIfEmpty({ force });
  console.log(res.seeded ? 'Database seeded successfully.' : 'Database already contains data (use --force to reset).');
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
