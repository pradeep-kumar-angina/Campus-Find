import 'dotenv/config';
import { connectDatabase } from '../config/db.js';
import { ensureSeedData } from '../config/repository.js';

async function runSeed() {
  console.log('[Seed] Initializing Campus Lost and Found Portal database...');
  await connectDatabase();
  await ensureSeedData();
  console.log('[Seed] Demonstration records (12 campus items + 4 student profiles + sample claims) verified.');
  process.exit(0);
}

runSeed().catch((err) => {
  console.error('[Seed] Failed:', err);
  process.exit(1);
});
