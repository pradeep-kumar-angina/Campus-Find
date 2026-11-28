import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { DEFAULT_CAMPUS_LOCATIONS } from '../utils/constants.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

export function generateObjectId() {
  return crypto.randomBytes(12).toString('hex');
}

function getDefaultStore() {
  return {
    users: [],
    items: [],
    claims: [],
    notifications: [],
    locations: DEFAULT_CAMPUS_LOCATIONS.map((name, idx) => ({
      _id: generateObjectId(),
      id: undefined,
      name,
      buildingCode: idx === 0 ? 'LIB-01' : idx === 3 ? 'SCDS-LAB' : '',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })).map((loc) => ({ ...loc, id: loc._id })),
  };
}

let memoryStore = null;

export function loadStore() {
  if (memoryStore) return memoryStore;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw);
      memoryStore = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        items: Array.isArray(parsed.items) ? parsed.items : [],
        claims: Array.isArray(parsed.claims) ? parsed.claims : [],
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
        locations: Array.isArray(parsed.locations) && parsed.locations.length
          ? parsed.locations
          : getDefaultStore().locations,
      };
      return memoryStore;
    } catch {
      memoryStore = getDefaultStore();
      saveStore();
      return memoryStore;
    }
  }
  memoryStore = getDefaultStore();
  saveStore();
  return memoryStore;
}

export function saveStore() {
  if (!memoryStore) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(memoryStore, null, 2), 'utf8');
}
