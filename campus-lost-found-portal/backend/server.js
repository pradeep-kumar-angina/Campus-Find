import 'dotenv/config';
import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { envConfig } from './config/env.js';
import { ensureSeedData } from './config/repository.js';

async function startServer() {
  await connectDatabase();
  await ensureSeedData();

  const app = createApp();
  const port = envConfig.port;

  app.listen(port, '0.0.0.0', () => {
    console.log(`[Server] Sai University Campus Lost & Found Portal running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('[Startup Error]', err);
  process.exit(1);
});
