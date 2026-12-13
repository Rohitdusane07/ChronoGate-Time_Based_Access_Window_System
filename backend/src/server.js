import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import app from './app.js';
import { seedIfEmpty } from './seed/seedData.js';

async function startServer() {
  await connectDB();
  await seedIfEmpty();

  app.listen(env.port, () => {
    console.log(`ChronoGate backend running on http://localhost:${env.port} (${env.nodeEnv})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ChronoGate backend:', err);
  process.exit(1);
});
