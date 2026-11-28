import mongoose from 'mongoose';
import { envConfig } from './env.js';

let connectedToMongo = false;

export function isMongoConnected() {
  return connectedToMongo && mongoose.connection.readyState === 1;
}

export async function connectDatabase() {
  if (!envConfig.mongoUri) {
    connectedToMongo = false;
    console.log('[DB] MONGODB_URI not set. Using persistent local JSON store (backend/data/store.json) for preview.');
    return false;
  }

  try {
    await mongoose.connect(envConfig.mongoUri, {
      serverSelectionTimeoutMS: 4000,
    });
    connectedToMongo = true;
    console.log(`[DB] Connected to MongoDB Atlas: ${mongoose.connection.name}`);

    mongoose.connection.on('disconnected', () => {
      connectedToMongo = false;
      console.log('[DB] MongoDB disconnected');
    });

    mongoose.connection.on('reconnected', () => {
      connectedToMongo = true;
      console.log('[DB] MongoDB reconnected');
    });

    return true;
  } catch (err) {
    connectedToMongo = false;
    await mongoose.disconnect().catch(() => {});
    console.log(`[DB] MongoDB Atlas unreachable (${err.message}). Using persistent local JSON store.`);
    return false;
  }
}
