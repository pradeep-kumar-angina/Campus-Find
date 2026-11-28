import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { isMongoConnected } from './db.js';
import { generateObjectId, loadStore, saveStore } from './localStore.js';
import User from '../models/User.js';
import Item from '../models/Item.js';
import Claim from '../models/Claim.js';
import Notification from '../models/Notification.js';
import Location from '../models/Location.js';
import { DEFAULT_CAMPUS_LOCATIONS } from '../utils/constants.js';
import { computeNameSimilarity } from '../utils/validators.js';

function sanitizeUser(u) {
  if (!u) return null;
  const obj = typeof u.toJSON === 'function' ? u.toJSON() : { ...u };
  obj.id = String(obj.id || obj._id);
  delete obj.passwordHash;
  delete obj.__v;
  return obj;
}

function sanitizeReporter(u) {
  if (!u) return null;
  return {
    id: String(u.id || u._id),
    name: u.name,
    studentId: u.studentId,
    department: u.department || 'School of Computing and Data Science',
  };
}

// ==========================================
// SEED DEMONSTRATION DATA (12 REALISTIC ITEMS)
// ==========================================
export async function ensureSeedData() {
  const demoUsers = [
    {
      name: 'Aarav Sharma',
      email: 'aarav.sharma@saiuniversity.edu.in',
      studentId: 'SU2026CSE014',
      phone: '+91 98401 11204',
      department: 'School of Computing and Data Science',
      role: 'user',
      isDemo: true,
    },
    {
      name: 'Priya Nair',
      email: 'priya.nair@saiuniversity.edu.in',
      studentId: 'SU2026CSE029',
      phone: '+91 98401 22319',
      department: 'School of Computing and Data Science',
      role: 'user',
      isDemo: true,
    },
    {
      name: 'Rohan Iyer',
      email: 'rohan.iyer@saiuniversity.edu.in',
      studentId: 'SU2026CSE042',
      phone: '+91 98401 33490',
      department: 'School of Arts and Sciences',
      role: 'user',
      isDemo: true,
    },
    {
      name: 'Meera Krishnan',
      email: 'meera.krishnan@saiuniversity.edu.in',
      studentId: 'SU2026CSE058',
      phone: '+91 98401 44512',
      department: 'School of Computing and Data Science',
      role: 'user',
      isDemo: true,
    },
  ];

  const daysAgo = (d) => new Date(Date.now() - d * 86400000).toISOString();

  const buildDemoItems = (reporterIds) => [
    {
      itemName: 'Matte Black Ballistic Backpack',
      category: 'Bags',
      description: 'Demonstration record: Matte black laptop backpack left near the quiet study carrels on the 2nd floor of Sai University Central Library. Contains a blue spiral notebook.',
      listingType: 'lost',
      campusLocation: 'Library',
      dateLostOrFound: daysAgo(1),
      imageUrl: '/assets/images/backpack.jpg',
      reporterId: reporterIds[0],
      status: 'Open',
      isDemo: true,
    },
    {
      itemName: 'White Wireless Earbuds in Charging Case',
      category: 'Electronics',
      description: 'Demonstration record: Found white wireless earbuds inside a matte charging case on table 4 in the main Cafeteria after lunch hours.',
      listingType: 'found',
      campusLocation: 'Cafeteria',
      dateLostOrFound: daysAgo(1),
      imageUrl: '/assets/images/earbuds.jpg',
      reporterId: reporterIds[1],
      status: 'Claim Pending',
      isDemo: true,
    },
    {
      itemName: 'Navy Insulated Stainless Water Bottle',
      category: 'Water bottles',
      description: 'Demonstration record: Found a 750ml matte navy insulated bottle with black loop lid near the Hostel B courtyard benches.',
      listingType: 'found',
      campusLocation: 'Hostel',
      dateLostOrFound: daysAgo(2),
      imageUrl: '/assets/images/water-bottle.jpg',
      reporterId: reporterIds[2],
      status: 'Open',
      isDemo: true,
    },
    {
      itemName: 'Anodized Silver 14-inch Laptop',
      category: 'Electronics',
      description: 'Demonstration record: Left a silver aluminum ultrabook in Computer Science Lab 2 after the Data Structures lab session. Has a small hexagonal sticker near the trackpad.',
      listingType: 'lost',
      campusLocation: 'Laboratory',
      dateLostOrFound: daysAgo(2),
      imageUrl: '/assets/images/laptop.jpg',
      reporterId: reporterIds[3],
      status: 'Open',
      isDemo: true,
    },
    {
      itemName: 'Brass & Chrome Keys on Navy Leather Fob',
      category: 'Keys',
      description: 'Demonstration record: Found a set of two metallic keys attached to a dark navy stitched leather fob near the Two-Wheeler Parking Area gate.',
      listingType: 'found',
      campusLocation: 'Parking area',
      dateLostOrFound: daysAgo(3),
      imageUrl: '/assets/images/keys.jpg',
      reporterId: reporterIds[0],
      status: 'Open',
      isDemo: true,
    },
    {
      itemName: 'Algorithms & Computational Systems Textbooks',
      category: 'Books',
      description: 'Demonstration record: Lost two hardcover CS textbooks ("Modern Algorithms" and "Computational Systems") left in Auditorium row D after the guest lecture.',
      listingType: 'lost',
      campusLocation: 'Auditorium',
      dateLostOrFound: daysAgo(4),
      imageUrl: '/assets/images/textbooks.jpg',
      reporterId: reporterIds[1],
      status: 'Open',
      isDemo: true,
    },
    {
      itemName: 'Sai University Student ID Card (Lanyard)',
      category: 'Identity cards',
      description: 'Demonstration record: Found a university student smart ID card on a navy woven lanyard near the Administrative Building reception desk.',
      listingType: 'found',
      campusLocation: 'Administrative building',
      dateLostOrFound: daysAgo(5),
      imageUrl: '/assets/images/id-card.jpg',
      reporterId: reporterIds[2],
      status: 'Returned',
      isDemo: true,
    },
    {
      itemName: 'Space Gray Smartphone with Clear Case',
      category: 'Electronics',
      description: 'Demonstration record: Lost a dark space-gray smartphone near the Sports Ground pavilion bleachers during evening football practice.',
      listingType: 'lost',
      campusLocation: 'Sports ground',
      dateLostOrFound: daysAgo(5),
      imageUrl: '/assets/images/smartphone.jpg',
      reporterId: reporterIds[3],
      status: 'Claim Pending',
      isDemo: true,
    },
    {
      itemName: 'Over-Ear Studio Wireless Headphones',
      category: 'Electronics',
      description: 'Demonstration record: Found matte charcoal-navy over-ear headphones in Classroom 304 after the Operating Systems seminar.',
      listingType: 'found',
      campusLocation: 'Classroom',
      dateLostOrFound: daysAgo(6),
      imageUrl: '/assets/images/headphones.jpg',
      reporterId: reporterIds[0],
      status: 'Open',
      isDemo: true,
    },
    {
      itemName: 'Scientific Graphing Calculator FX-991EX',
      category: 'Stationery',
      description: 'Demonstration record: Lost a black scientific calculator with protective slide cover in Engineering Math Classroom 108.',
      listingType: 'lost',
      campusLocation: 'Classroom',
      dateLostOrFound: daysAgo(7),
      imageUrl: '/assets/images/calculator.jpg',
      reporterId: reporterIds[1],
      status: 'Open',
      isDemo: true,
    },
    {
      itemName: 'Navy University Pullover Hoodie (Size M)',
      category: 'Clothing',
      description: 'Demonstration record: Found a folded navy fleece hoodie on the bleachers beside the Basketball court at Sports Ground.',
      listingType: 'found',
      campusLocation: 'Sports ground',
      dateLostOrFound: daysAgo(9),
      imageUrl: '/assets/images/hoodie.jpg',
      reporterId: reporterIds[2],
      status: 'Claimed',
      isDemo: true,
    },
    {
      itemName: 'Matte Tortoise Frame Blue-Light Glasses',
      category: 'Accessories',
      description: 'Demonstration record: Lost prescription blue-light glasses in a charcoal hard case in the Central Library reading room.',
      listingType: 'lost',
      campusLocation: 'Library',
      dateLostOrFound: daysAgo(11),
      imageUrl: '/assets/images/glasses.jpg',
      reporterId: reporterIds[3],
      status: 'Returned',
      isDemo: true,
    },
  ];

  // Note: Demo user hashes use env var SEED_DEMO_PASSWORD if provided or an unreachable random hash for demo attribution only
  const demoSecret = process.env.SEED_DEMO_PASSWORD || crypto.randomBytes(24).toString('hex');
  const demoHash = await bcrypt.hash(demoSecret, 10);

  if (isMongoConnected()) {
    const locCount = await Location.countDocuments();
    if (locCount === 0) {
      await Location.insertMany(DEFAULT_CAMPUS_LOCATIONS.map((name) => ({ name, isActive: true })));
    }
    const itemCount = await Item.countDocuments();
    if (itemCount === 0) {
      const createdUsers = [];
      for (const u of demoUsers) {
        let existing = await User.findOne({ email: u.email });
        if (!existing) {
          existing = await User.create({ ...u, passwordHash: demoHash });
        }
        createdUsers.push(existing);
      }
      const itemsToCreate = buildDemoItems(createdUsers.map((u) => u._id));
      const insertedItems = await Item.insertMany(itemsToCreate);
      // Seed 2 realistic demo claims so analytics & claim tracking have real data
      await Claim.create([
        {
          itemId: insertedItems[1]._id,
          claimantId: createdUsers[0]._id,
          description: 'These are my wireless earbuds left in the Cafeteria right after the 1 PM break.',
          verificationDetails: 'Right earbud has a tiny scuff near the mesh and Bluetooth pairs as "Aarav-Buds".',
          status: 'Pending',
        },
        {
          itemId: insertedItems[7]._id,
          claimantId: createdUsers[1]._id,
          description: 'I found/matched the details for the smartphone report and submitted verification.',
          verificationDetails: 'Lock screen wallpaper shows Sai University campus sunset and IMEI ends with 4821.',
          status: 'Pending',
        },
      ]);
    }
    return;
  }

  // Local persistent JSON store fallback
  const store = loadStore();
  if (store.items.length === 0) {
    const reporterIds = [];
    for (const u of demoUsers) {
      let existing = store.users.find((x) => x.email === u.email);
      if (!existing) {
        const id = generateObjectId();
        existing = {
          _id: id,
          id,
          ...u,
          passwordHash: demoHash,
          isActive: true,
          createdAt: daysAgo(15),
          updatedAt: daysAgo(15),
        };
        store.users.push(existing);
      }
      reporterIds.push(existing.id);
    }

    const demoItems = buildDemoItems(reporterIds).map((item, idx) => {
      const id = generateObjectId();
      const created = daysAgo(Math.max(1, 12 - idx));
      return {
        _id: id,
        id,
        ...item,
        createdAt: created,
        updatedAt: created,
      };
    });
    store.items.push(...demoItems);

    const c1 = generateObjectId();
    const c2 = generateObjectId();
    store.claims.push(
      {
        _id: c1,
        id: c1,
        itemId: demoItems[1].id,
        claimantId: reporterIds[0],
        description: 'These are my wireless earbuds left in the Cafeteria right after the 1 PM break.',
        verificationDetails: 'Right earbud has a tiny scuff near the mesh and Bluetooth pairs as "Aarav-Buds".',
        status: 'Pending',
        adminResponse: '',
        reviewedBy: null,
        reviewedAt: null,
        createdAt: daysAgo(1),
        updatedAt: daysAgo(1),
      },
      {
        _id: c2,
        id: c2,
        itemId: demoItems[7].id,
        claimantId: reporterIds[2],
        description: 'Claim verification submitted with serial number and lockscreen confirmation.',
        verificationDetails: 'Lock screen wallpaper shows Sai University sunset and clear MagSafe ring on case.',
        status: 'Approved',
        adminResponse: 'Ownership verified by Student Affairs desk. Please collect from Admin Block Room 102.',
        reviewedBy: null,
        reviewedAt: daysAgo(1),
        createdAt: daysAgo(2),
        updatedAt: daysAgo(1),
      }
    );
    saveStore();
  }
}

// ==========================================
// USER QUERIES
// ==========================================
export const repo = {
  async countAdmins() {
    if (isMongoConnected()) {
      return User.countDocuments({ role: 'admin' });
    }
    const store = loadStore();
    return store.users.filter((u) => u.role === 'admin').length;
  },

  async findUserByEmail(email, includePassword = false) {
    const clean = String(email || '').toLowerCase().trim();
    if (isMongoConnected()) {
      const q = User.findOne({ email: clean });
      if (includePassword) q.select('+passwordHash');
      const doc = await q.exec();
      if (!doc) return null;
      return includePassword ? doc.toObject() : sanitizeUser(doc);
    }
    const store = loadStore();
    const found = store.users.find((u) => u.email.toLowerCase() === clean);
    if (!found) return null;
    return includePassword ? { ...found } : sanitizeUser(found);
  },

  async findUserByStudentId(studentId) {
    const clean = String(studentId || '').toUpperCase().trim();
    if (isMongoConnected()) {
      const doc = await User.findOne({ studentId: clean });
      return doc ? sanitizeUser(doc) : null;
    }
    const store = loadStore();
    const found = store.users.find((u) => u.studentId.toUpperCase() === clean);
    return found ? sanitizeUser(found) : null;
  },

  async findUserById(id, includePassword = false) {
    if (isMongoConnected()) {
      const q = User.findById(id);
      if (includePassword) q.select('+passwordHash');
      const doc = await q.exec();
      if (!doc) return null;
      return includePassword ? doc.toObject() : sanitizeUser(doc);
    }
    const store = loadStore();
    const found = store.users.find((u) => String(u.id) === String(id));
    if (!found) return null;
    return includePassword ? { ...found } : sanitizeUser(found);
  },

  async createUser(data) {
    if (isMongoConnected()) {
      const doc = await User.create(data);
      return sanitizeUser(doc);
    }
    const store = loadStore();
    const id = generateObjectId();
    const now = new Date().toISOString();
    const user = {
      _id: id,
      id,
      name: data.name,
      email: data.email.toLowerCase(),
      studentId: data.studentId.toUpperCase(),
      phone: data.phone,
      passwordHash: data.passwordHash,
      role: data.role || 'user',
      department: data.department || 'School of Computing and Data Science',
      isActive: true,
      isDemo: Boolean(data.isDemo),
      createdAt: now,
      updatedAt: now,
    };
    store.users.push(user);
    saveStore();
    return sanitizeUser(user);
  },

  async updateUser(id, updates) {
    if (isMongoConnected()) {
      const doc = await User.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
      return doc ? sanitizeUser(doc) : null;
    }
    const store = loadStore();
    const idx = store.users.findIndex((u) => String(u.id) === String(id));
    if (idx === -1) return null;
    store.users[idx] = {
      ...store.users[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    saveStore();
    return sanitizeUser(store.users[idx]);
  },

  async listUsers() {
    if (isMongoConnected()) {
      const docs = await User.find().sort({ createdAt: -1 });
      return docs.map(sanitizeUser);
    }
    const store = loadStore();
    return [...store.users]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map(sanitizeUser);
  },

  // ==========================================
  // ITEM QUERIES
  // ==========================================
  async listItems({ search, category, location, type, status, date, reporterId, sort = 'newest', page = 1, limit = 9 }) {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number(limit) || 9));
    const sortDir = sort === 'oldest' ? 1 : -1;

    let dateStart = null;
    let dateEnd = null;
    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      dateStart = new Date(`${date}T00:00:00.000Z`);
      dateEnd = new Date(`${date}T23:59:59.999Z`);
    }

    if (isMongoConnected()) {
      const filter = {};
      if (category && category !== 'All') filter.category = category;
      if (location && location !== 'All') filter.campusLocation = location;
      if (type && type !== 'All') filter.listingType = type.toLowerCase();
      if (status && status !== 'All') filter.status = status;
      if (reporterId) filter.reporterId = reporterId;
      if (dateStart && dateEnd && !Number.isNaN(dateStart.getTime())) {
        filter.dateLostOrFound = { $gte: dateStart, $lte: dateEnd };
      }
      if (search) {
        const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        filter.$or = [
          { itemName: { $regex: escaped, $options: 'i' } },
          { description: { $regex: escaped, $options: 'i' } },
          { campusLocation: { $regex: escaped, $options: 'i' } },
        ];
      }
      const total = await Item.countDocuments(filter);
      const docs = await Item.find(filter)
        .populate('reporterId', 'name studentId department')
        .sort({ createdAt: sortDir })
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit);

      const items = docs.map((d) => {
        const obj = d.toJSON();
        if (obj.reporterId && typeof obj.reporterId === 'object') {
          obj.reporter = sanitizeReporter(obj.reporterId);
          obj.reporterId = obj.reporter.id;
        }
        return obj;
      });
      return {
        items,
        pagination: {
          page: safePage,
          limit: safeLimit,
          total,
          totalPages: Math.max(1, Math.ceil(total / safeLimit)),
        },
      };
    }

    const store = loadStore();
    let list = store.items.map((item) => {
      const rep = store.users.find((u) => String(u.id) === String(item.reporterId));
      return {
        ...item,
        id: String(item.id || item._id),
        reporter: sanitizeReporter(rep),
      };
    });

    if (category && category !== 'All') {
      list = list.filter((i) => i.category === category);
    }
    if (location && location !== 'All') {
      list = list.filter((i) => i.campusLocation === location);
    }
    if (type && type !== 'All') {
      list = list.filter((i) => i.listingType.toLowerCase() === type.toLowerCase());
    }
    if (status && status !== 'All') {
      list = list.filter((i) => i.status === status);
    }
    if (reporterId) {
      list = list.filter((i) => String(i.reporterId) === String(reporterId));
    }
    if (dateStart && dateEnd && !Number.isNaN(dateStart.getTime())) {
      list = list.filter((i) => {
        const d = new Date(i.dateLostOrFound);
        return !Number.isNaN(d.getTime()) && d >= dateStart && d <= dateEnd;
      });
    }
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (i) =>
          i.itemName.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q) ||
          i.campusLocation.toLowerCase().includes(q)
      );
    }

    list.sort((a, b) =>
      sortDir === 1
        ? new Date(a.createdAt) - new Date(b.createdAt)
        : new Date(b.createdAt) - new Date(a.createdAt)
    );

    const total = list.length;
    const start = (safePage - 1) * safeLimit;
    const paged = list.slice(start, start + safeLimit);
    return {
      items: paged,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.max(1, Math.ceil(total / safeLimit)),
      },
    };
  },

  async findItemById(id) {
    if (isMongoConnected()) {
      const doc = await Item.findById(id).populate('reporterId', 'name studentId department');
      if (!doc) return null;
      const obj = doc.toJSON();
      if (obj.reporterId && typeof obj.reporterId === 'object') {
        obj.reporter = sanitizeReporter(obj.reporterId);
        obj.reporterId = obj.reporter.id;
      }
      return obj;
    }
    const store = loadStore();
    const item = store.items.find((i) => String(i.id) === String(id));
    if (!item) return null;
    const rep = store.users.find((u) => String(u.id) === String(item.reporterId));
    return {
      ...item,
      id: String(item.id),
      reporter: sanitizeReporter(rep),
    };
  },

  async createItem(data) {
    if (isMongoConnected()) {
      const doc = await Item.create(data);
      return this.findItemById(doc._id);
    }
    const store = loadStore();
    const id = generateObjectId();
    const now = new Date().toISOString();
    const newItem = {
      _id: id,
      id,
      ...data,
      dateLostOrFound: new Date(data.dateLostOrFound).toISOString(),
      status: data.status || 'Open',
      isDemo: Boolean(data.isDemo),
      createdAt: now,
      updatedAt: now,
    };
    store.items.push(newItem);
    saveStore();
    return this.findItemById(id);
  },

  async updateItem(id, updates) {
    if (isMongoConnected()) {
      const doc = await Item.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
      return doc ? this.findItemById(doc._id) : null;
    }
    const store = loadStore();
    const idx = store.items.findIndex((i) => String(i.id) === String(id));
    if (idx === -1) return null;
    store.items[idx] = {
      ...store.items[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    saveStore();
    return this.findItemById(id);
  },

  async deleteItem(id) {
    if (isMongoConnected()) {
      const doc = await Item.findByIdAndDelete(id);
      if (doc) {
        await Claim.deleteMany({ itemId: id });
      }
      return Boolean(doc);
    }
    const store = loadStore();
    const idx = store.items.findIndex((i) => String(i.id) === String(id));
    if (idx === -1) return false;
    store.items.splice(idx, 1);
    store.claims = store.claims.filter((c) => String(c.itemId) !== String(id));
    saveStore();
    return true;
  },

  async findPotentialDuplicates({ itemName, category, campusLocation, dateLostOrFound, listingType, excludeId }) {
    let candidates = [];
    if (isMongoConnected()) {
      candidates = await Item.find({
        category,
        status: { $ne: 'Closed' },
      })
        .sort({ createdAt: -1 })
        .limit(40)
        .lean();
    } else {
      const store = loadStore();
      candidates = store.items.filter((i) => i.category === category && i.status !== 'Closed');
    }

    const targetDate = dateLostOrFound ? new Date(dateLostOrFound).getTime() : Date.now();
    const matches = [];
    for (const c of candidates) {
      const cid = String(c.id || c._id);
      if (excludeId && cid === String(excludeId)) continue;

      const sim = computeNameSimilarity(itemName, c.itemName);
      const sameLocation = c.campusLocation === campusLocation;
      const daysDiff = Math.abs(targetDate - new Date(c.dateLostOrFound).getTime()) / 86400000;
      const closeDate = daysDiff <= 14;
      const oppositeOrSameMatch =
        sim >= 0.35 || (sameLocation && closeDate && (listingType ? c.listingType !== listingType : true));

      if (sim >= 0.35 || (sameLocation && sim >= 0.2 && closeDate)) {
        const confidence = Math.min(
          98,
          Math.round(sim * 60 + (sameLocation ? 25 : 0) + (closeDate ? 15 : 0))
        );
        if (oppositeOrSameMatch && confidence >= 38) {
          matches.push({
            id: cid,
            itemName: c.itemName,
            category: c.category,
            listingType: c.listingType,
            campusLocation: c.campusLocation,
            dateLostOrFound: c.dateLostOrFound,
            status: c.status,
            imageUrl: c.imageUrl,
            confidence,
          });
        }
      }
    }

    return matches.sort((a, b) => b.confidence - a.confidence).slice(0, 4);
  },

  async getSimilarItems(item) {
    const res = await this.listItems({
      category: item.category,
      limit: 6,
      page: 1,
      sort: 'newest',
    });
    return res.items.filter((i) => String(i.id) !== String(item.id)).slice(0, 3);
  },

  // ==========================================
  // CLAIM QUERIES
  // ==========================================
  async findClaimByItemAndClaimant(itemId, claimantId) {
    if (isMongoConnected()) {
      const doc = await Claim.findOne({ itemId, claimantId });
      return doc ? doc.toJSON() : null;
    }
    const store = loadStore();
    return (
      store.claims.find(
        (c) => String(c.itemId) === String(itemId) && String(c.claimantId) === String(claimantId)
      ) || null
    );
  },

  async findClaimById(id) {
    if (isMongoConnected()) {
      const doc = await Claim.findById(id)
        .populate('itemId')
        .populate('claimantId', 'name email studentId phone department');
      if (!doc) return null;
      const obj = doc.toJSON();
      return {
        ...obj,
        item: obj.itemId && typeof obj.itemId === 'object' ? obj.itemId : null,
        itemId: obj.itemId && typeof obj.itemId === 'object' ? String(obj.itemId.id || obj.itemId._id) : String(obj.itemId),
        claimant: obj.claimantId && typeof obj.claimantId === 'object' ? sanitizeReporter(obj.claimantId) : null,
        claimantId: obj.claimantId && typeof obj.claimantId === 'object' ? String(obj.claimantId.id || obj.claimantId._id) : String(obj.claimantId),
      };
    }
    const store = loadStore();
    const claim = store.claims.find((c) => String(c.id) === String(id));
    if (!claim) return null;
    const item = store.items.find((i) => String(i.id) === String(claim.itemId)) || null;
    const claimant = store.users.find((u) => String(u.id) === String(claim.claimantId)) || null;
    return {
      ...claim,
      id: String(claim.id),
      item,
      claimant: sanitizeReporter(claimant),
    };
  },

  async createClaim(data) {
    if (isMongoConnected()) {
      const doc = await Claim.create(data);
      return this.findClaimById(doc._id);
    }
    const store = loadStore();
    const id = generateObjectId();
    const now = new Date().toISOString();
    const claim = {
      _id: id,
      id,
      ...data,
      status: 'Pending',
      adminResponse: '',
      reviewedBy: null,
      reviewedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    store.claims.push(claim);
    saveStore();
    return this.findClaimById(id);
  },

  async listClaims({ claimantId, itemId, status, reporterId } = {}) {
    if (isMongoConnected()) {
      const filter = {};
      if (claimantId) filter.claimantId = claimantId;
      if (itemId) filter.itemId = itemId;
      if (status && status !== 'All') filter.status = status;
      const docs = await Claim.find(filter)
        .populate('itemId')
        .populate('claimantId', 'name studentId department')
        .sort({ createdAt: -1 });
      let list = docs.map((d) => {
        const obj = d.toJSON();
        const itemObj = obj.itemId && typeof obj.itemId === 'object' ? obj.itemId : null;
        const claimantObj = obj.claimantId && typeof obj.claimantId === 'object' ? sanitizeReporter(obj.claimantId) : null;
        return {
          ...obj,
          item: itemObj,
          itemId: itemObj ? String(itemObj.id || itemObj._id) : String(obj.itemId),
          claimant: claimantObj,
          claimantId: claimantObj ? claimantObj.id : String(obj.claimantId),
        };
      });
      if (reporterId) {
        list = list.filter((c) => c.item && String(c.item.reporterId) === String(reporterId));
      }
      return list;
    }

    const store = loadStore();
    let list = store.claims.map((c) => {
      const item = store.items.find((i) => String(i.id) === String(c.itemId)) || null;
      const claimant = store.users.find((u) => String(u.id) === String(c.claimantId)) || null;
      return {
        ...c,
        id: String(c.id),
        item,
        claimant: sanitizeReporter(claimant),
      };
    });
    if (claimantId) list = list.filter((c) => String(c.claimantId) === String(claimantId));
    if (itemId) list = list.filter((c) => String(c.itemId) === String(itemId));
    if (status && status !== 'All') list = list.filter((c) => c.status === status);
    if (reporterId) list = list.filter((c) => c.item && String(c.item.reporterId) === String(reporterId));
    return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async updateClaim(id, updates) {
    if (isMongoConnected()) {
      const doc = await Claim.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
      return doc ? this.findClaimById(doc._id) : null;
    }
    const store = loadStore();
    const idx = store.claims.findIndex((c) => String(c.id) === String(id));
    if (idx === -1) return null;
    store.claims[idx] = {
      ...store.claims[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    saveStore();
    return this.findClaimById(id);
  },

  // ==========================================
  // NOTIFICATIONS
  // ==========================================
  async createNotification(data) {
    if (isMongoConnected()) {
      const doc = await Notification.create(data);
      return doc.toJSON();
    }
    const store = loadStore();
    const id = generateObjectId();
    const notif = {
      _id: id,
      id,
      ...data,
      isRead: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    store.notifications.push(notif);
    saveStore();
    return notif;
  },

  async listNotifications(userId) {
    if (isMongoConnected()) {
      const docs = await Notification.find({ userId }).sort({ createdAt: -1 }).limit(50);
      return docs.map((d) => d.toJSON());
    }
    const store = loadStore();
    return store.notifications
      .filter((n) => String(n.userId) === String(userId))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 50);
  },

  async markNotificationRead(id, userId) {
    if (isMongoConnected()) {
      const doc = await Notification.findOneAndUpdate(
        { _id: id, userId },
        { isRead: true },
        { new: true }
      );
      return doc ? doc.toJSON() : null;
    }
    const store = loadStore();
    const n = store.notifications.find((x) => String(x.id) === String(id) && String(x.userId) === String(userId));
    if (!n) return null;
    n.isRead = true;
    n.updatedAt = new Date().toISOString();
    saveStore();
    return n;
  },

  async markAllNotificationsRead(userId) {
    if (isMongoConnected()) {
      await Notification.updateMany({ userId, isRead: false }, { isRead: true });
      return true;
    }
    const store = loadStore();
    store.notifications.forEach((n) => {
      if (String(n.userId) === String(userId)) n.isRead = true;
    });
    saveStore();
    return true;
  },

  // ==========================================
  // LOCATIONS
  // ==========================================
  async listLocations(activeOnly = true) {
    if (isMongoConnected()) {
      const filter = activeOnly ? { isActive: true } : {};
      const docs = await Location.find(filter).sort({ name: 1 });
      if (docs.length === 0) {
        return DEFAULT_CAMPUS_LOCATIONS.map((name) => ({ name, isActive: true }));
      }
      return docs.map((d) => d.toJSON());
    }
    const store = loadStore();
    return activeOnly ? store.locations.filter((l) => l.isActive) : store.locations;
  },

  async addLocation({ name, buildingCode = '' }) {
    if (isMongoConnected()) {
      const doc = await Location.create({ name, buildingCode, isActive: true });
      return doc.toJSON();
    }
    const store = loadStore();
    const exists = store.locations.find((l) => l.name.toLowerCase() === name.toLowerCase());
    if (exists) {
      throw new Error('Location already exists');
    }
    const id = generateObjectId();
    const loc = {
      _id: id,
      id,
      name,
      buildingCode,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    store.locations.push(loc);
    saveStore();
    return loc;
  },

  async removeLocation(id) {
    if (isMongoConnected()) {
      const doc = await Location.findByIdAndDelete(id);
      return Boolean(doc);
    }
    const store = loadStore();
    const idx = store.locations.findIndex((l) => String(l.id) === String(id));
    if (idx === -1) return false;
    store.locations.splice(idx, 1);
    saveStore();
    return true;
  },

  // ==========================================
  // ANALYTICS (REAL DATABASE AGGREGATIONS)
  // ==========================================
  async getPublicStats() {
    if (isMongoConnected()) {
      const [totalItems, lostItems, foundItems, returnedItems, totalUsers] = await Promise.all([
        Item.countDocuments(),
        Item.countDocuments({ listingType: 'lost' }),
        Item.countDocuments({ listingType: 'found' }),
        Item.countDocuments({ status: 'Returned' }),
        User.countDocuments(),
      ]);
      const recoveryRate = totalItems > 0 ? Math.round((returnedItems / totalItems) * 100) : 0;
      return { totalItems, lostItems, foundItems, returnedItems, totalUsers, recoveryRate };
    }
    const store = loadStore();
    const totalItems = store.items.length;
    const lostItems = store.items.filter((i) => i.listingType === 'lost').length;
    const foundItems = store.items.filter((i) => i.listingType === 'found').length;
    const returnedItems = store.items.filter((i) => i.status === 'Returned').length;
    const totalUsers = store.users.length;
    const recoveryRate = totalItems > 0 ? Math.round((returnedItems / totalItems) * 100) : 0;
    return { totalItems, lostItems, foundItems, returnedItems, totalUsers, recoveryRate };
  },

  async getAdminAnalytics() {
    let items = [];
    let claims = [];
    let usersCount = 0;

    if (isMongoConnected()) {
      [items, claims, usersCount] = await Promise.all([
        Item.find().lean(),
        Claim.find().lean(),
        User.countDocuments(),
      ]);
    } else {
      const store = loadStore();
      items = store.items;
      claims = store.claims;
      usersCount = store.users.length;
    }

    const lostCount = items.filter((i) => i.listingType === 'lost').length;
    const foundCount = items.filter((i) => i.listingType === 'found').length;
    const returnedCount = items.filter((i) => i.status === 'Returned').length;
    const pendingClaims = claims.filter((c) => c.status === 'Pending').length;
    const approvedClaims = claims.filter((c) => c.status === 'Approved').length;
    const rejectedClaims = claims.filter((c) => c.status === 'Rejected').length;

    const categoryMap = {};
    for (const i of items) {
      categoryMap[i.category] = (categoryMap[i.category] || 0) + 1;
    }

    const monthlyMap = {};
    for (const i of items) {
      const d = new Date(i.createdAt || i.dateLostOrFound);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!monthlyMap[key]) monthlyMap[key] = { lost: 0, found: 0, returned: 0 };
      if (i.listingType === 'lost') monthlyMap[key].lost += 1;
      else monthlyMap[key].found += 1;
      if (i.status === 'Returned') monthlyMap[key].returned += 1;
    }

    return {
      summary: {
        totalUsers: usersCount,
        totalItems: items.length,
        totalLost: lostCount,
        totalFound: foundCount,
        pendingClaims,
        approvedClaims,
        rejectedClaims,
        returnedItems: returnedCount,
      },
      charts: {
        lostVsFound: { lost: lostCount, found: foundCount },
        byCategory: categoryMap,
        claimsByStatus: {
          Pending: pendingClaims,
          Approved: approvedClaims,
          Rejected: rejectedClaims,
        },
        monthlyReports: Object.entries(monthlyMap)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([month, counts]) => ({ month, ...counts })),
      },
    };
  },
};
