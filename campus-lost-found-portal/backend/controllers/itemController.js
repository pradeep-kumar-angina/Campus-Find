import { repo } from '../config/repository.js';
import {
  asTrimmedString,
  isValidCategory,
  isValidId,
  isValidItemStatus,
  isValidListingType,
  isValidSafeImageUrl,
  sanitizePlainText,
} from '../utils/validators.js';

export async function getPublicStats(_req, res, next) {
  try {
    const stats = await repo.getPublicStats();
    return res.json({ success: true, stats });
  } catch (err) {
    next(err);
  }
}

export async function getLocations(_req, res, next) {
  try {
    const locations = await repo.listLocations(true);
    return res.json({ success: true, locations });
  } catch (err) {
    next(err);
  }
}

export async function listItems(req, res, next) {
  try {
    const search = asTrimmedString(req.query.search, 120);
    const category = asTrimmedString(req.query.category, 60);
    const location = asTrimmedString(req.query.location, 80);
    const type = asTrimmedString(req.query.type, 20);
    const status = asTrimmedString(req.query.status, 30);
    const date = asTrimmedString(req.query.date, 20);
    const sort = req.query.sort === 'oldest' ? 'oldest' : 'newest';
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 9;

    const result = await repo.listItems({
      search,
      category,
      location,
      type,
      status,
      date,
      sort,
      page,
      limit,
    });

    return res.json({
      success: true,
      items: result.items,
      pagination: result.pagination,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyItems(req, res, next) {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const result = await repo.listItems({
      reporterId: req.user.id,
      sort: 'newest',
      page,
      limit,
    });
    return res.json({
      success: true,
      items: result.items,
      pagination: result.pagination,
    });
  } catch (err) {
    next(err);
  }
}

export async function getItemById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid item identifier.' });
    }

    const item = await repo.findItemById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Item listing not found.' });
    }

    const similarItems = await repo.getSimilarItems(item);
    return res.json({
      success: true,
      item,
      similarItems,
    });
  } catch (err) {
    next(err);
  }
}

export async function checkDuplicates(req, res, next) {
  try {
    const itemName = sanitizePlainText(req.body.itemName || req.query.itemName, 120);
    const category = asTrimmedString(req.body.category || req.query.category, 60);
    const campusLocation = sanitizePlainText(req.body.campusLocation || req.query.campusLocation, 100);
    const dateLostOrFound = req.body.dateLostOrFound || req.query.dateLostOrFound;
    const listingType = asTrimmedString(req.body.listingType || req.query.listingType, 20).toLowerCase();

    if (!itemName || !isValidCategory(category)) {
      return res.json({ success: true, matches: [] });
    }

    const matches = await repo.findPotentialDuplicates({
      itemName,
      category,
      campusLocation,
      dateLostOrFound,
      listingType,
    });

    return res.json({ success: true, matches });
  } catch (err) {
    next(err);
  }
}

export async function createItem(req, res, next) {
  try {
    const itemName = sanitizePlainText(req.body.itemName, 120);
    const category = asTrimmedString(req.body.category, 60);
    const description = sanitizePlainText(req.body.description, 1500);
    const listingType = asTrimmedString(req.body.listingType, 20).toLowerCase();
    const campusLocation = sanitizePlainText(req.body.campusLocation, 100);
    const dateRaw = asTrimmedString(req.body.dateLostOrFound, 40);

    if (!itemName || itemName.length < 2) {
      return res.status(400).json({ success: false, message: 'Item name must be at least 2 characters.' });
    }
    if (!isValidCategory(category)) {
      return res.status(400).json({ success: false, message: 'Please select a valid item category.' });
    }
    if (!description || description.length < 10) {
      return res.status(400).json({ success: false, message: 'Description must be at least 10 characters.' });
    }
    if (!isValidListingType(listingType)) {
      return res.status(400).json({ success: false, message: 'Listing type must be either lost or found.' });
    }
    if (!campusLocation) {
      return res.status(400).json({ success: false, message: 'Please specify the campus location.' });
    }

    const parsedDate = new Date(dateRaw);
    if (!dateRaw || Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({ success: false, message: 'Please provide a valid date.' });
    }

    let imageUrl = '';
    if (req.file) {
      imageUrl = `/uploads/${req.file.filename}`;
    } else if (typeof req.body.imageUrl === 'string' && req.body.imageUrl.trim()) {
      if (!isValidSafeImageUrl(req.body.imageUrl)) {
        return res.status(400).json({ success: false, message: 'Invalid image URL provided.' });
      }
      imageUrl = req.body.imageUrl.trim();
    }

    const potentialDuplicates = await repo.findPotentialDuplicates({
      itemName,
      category,
      campusLocation,
      dateLostOrFound: parsedDate,
      listingType,
    });

    const item = await repo.createItem({
      itemName,
      category,
      description,
      listingType,
      campusLocation,
      dateLostOrFound: parsedDate,
      imageUrl,
      reporterId: req.user.id,
      status: 'Open',
    });

    return res.status(201).json({
      success: true,
      message: `${listingType === 'lost' ? 'Lost' : 'Found'} item reported successfully.`,
      item,
      potentialDuplicates,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateItem(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid item identifier.' });
    }

    const existing = await repo.findItemById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Item not found.' });
    }

    const isOwner = String(existing.reporterId) === String(req.user.id);
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to edit this listing.',
      });
    }

    if (!isAdmin && ['Claimed', 'Returned', 'Closed'].includes(existing.status)) {
      return res.status(400).json({
        success: false,
        message: `Listings with status "${existing.status}" can only be modified by an administrator.`,
      });
    }

    const updates = {};
    if (req.body.itemName !== undefined) {
      const val = sanitizePlainText(req.body.itemName, 120);
      if (val.length < 2) return res.status(400).json({ success: false, message: 'Item name is too short.' });
      updates.itemName = val;
    }
    if (req.body.category !== undefined) {
      const val = asTrimmedString(req.body.category, 60);
      if (!isValidCategory(val)) return res.status(400).json({ success: false, message: 'Invalid category.' });
      updates.category = val;
    }
    if (req.body.description !== undefined) {
      const val = sanitizePlainText(req.body.description, 1500);
      if (val.length < 10) return res.status(400).json({ success: false, message: 'Description must be at least 10 characters.' });
      updates.description = val;
    }
    if (req.body.campusLocation !== undefined) {
      const val = sanitizePlainText(req.body.campusLocation, 100);
      if (!val) return res.status(400).json({ success: false, message: 'Campus location is required.' });
      updates.campusLocation = val;
    }
    if (req.body.dateLostOrFound !== undefined) {
      const d = new Date(req.body.dateLostOrFound);
      if (Number.isNaN(d.getTime())) return res.status(400).json({ success: false, message: 'Invalid date.' });
      updates.dateLostOrFound = d;
    }
    if (req.body.status !== undefined) {
      const val = asTrimmedString(req.body.status, 30);
      if (!isValidItemStatus(val)) return res.status(400).json({ success: false, message: 'Invalid status.' });
      if (!isAdmin && !['Open', 'Returned', 'Closed'].includes(val)) {
        return res.status(403).json({ success: false, message: 'Only administrators can assign that status.' });
      }
      updates.status = val;
    }
    if (req.file) {
      updates.imageUrl = `/uploads/${req.file.filename}`;
    }

    const updated = await repo.updateItem(id, updates);
    return res.json({
      success: true,
      message: 'Item updated successfully.',
      item: updated,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteItem(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid item identifier.' });
    }

    const existing = await repo.findItemById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Item not found.' });
    }

    const isOwner = String(existing.reporterId) === String(req.user.id);
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this listing.',
      });
    }

    if (!isAdmin && ['Claimed', 'Returned'].includes(existing.status)) {
      return res.status(400).json({
        success: false,
        message: 'Claimed or returned listings cannot be deleted by regular users.',
      });
    }

    await repo.deleteItem(id);
    return res.json({
      success: true,
      message: 'Item listing deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}
