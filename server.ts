import 'dotenv/config';
import { createApp } from './campus-lost-found-portal/backend/app.js';
import { connectDatabase } from './campus-lost-found-portal/backend/config/db.js';
import { envConfig } from './campus-lost-found-portal/backend/config/env.js';
import { ensureSeedData } from './campus-lost-found-portal/backend/config/repository.js';

async function start() {
  await connectDatabase();
  await ensureSeedData();

  const app = createApp();
  const port = envConfig.port;

  app.listen(port, '0.0.0.0', () => {
    console.log(`[Server] Sai University Campus Lost & Found Portal listening on http://localhost:${port}`);
  });
}

start().catch((err) => {
  console.error('[Server Startup Failure]', err);
  process.exit(1);
});
