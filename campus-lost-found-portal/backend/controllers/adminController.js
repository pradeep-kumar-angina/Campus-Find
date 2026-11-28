import { repo } from '../config/repository.js';
import {
  asTrimmedString,
  isValidId,
  isValidItemStatus,
  sanitizePlainText,
} from '../utils/validators.js';

export async function getAnalytics(_req, res, next) {
  try {
    const analytics = await repo.getAdminAnalytics();
    return res.json({ success: true, ...analytics });
  } catch (err) {
    next(err);
  }
}

export async function listAllUsers(_req, res, next) {
  try {
    const users = await repo.listUsers();
    return res.json({ success: true, users });
  } catch (err) {
    next(err);
  }
}

export async function updateUserByAdmin(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid user identifier.' });
    }

    const target = await repo.findUserById(id);
    if (!target) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const updates = {};
    if (req.body.role !== undefined) {
      if (!['user', 'admin'].includes(req.body.role)) {
        return res.status(400).json({ success: false, message: 'Invalid role specified.' });
      }
      if (String(target.id) === String(req.user.id) && req.body.role !== 'admin') {
        return res.status(400).json({ success: false, message: 'You cannot revoke your own admin role.' });
      }
      updates.role = req.body.role;
    }
    if (req.body.isActive !== undefined) {
      if (String(target.id) === String(req.user.id) && req.body.isActive === false) {
        return res.status(400).json({ success: false, message: 'You cannot suspend your own account.' });
      }
      updates.isActive = Boolean(req.body.isActive);
    }

    const updated = await repo.updateUser(id, updates);
    return res.json({ success: true, message: 'User updated.', user: updated });
  } catch (err) {
    next(err);
  }
}

export async function listAllClaims(req, res, next) {
  try {
    const status = asTrimmedString(req.query.status, 20);
    const claims = await repo.listClaims({ status: status || undefined });
    return res.json({ success: true, claims });
  } catch (err) {
    next(err);
  }
}

export async function listAllItems(req, res, next) {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 50;
    const status = asTrimmedString(req.query.status, 30);
    const result = await repo.listItems({ status: status || undefined, page, limit, sort: 'newest' });
    return res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
}

export async function updateItemStatus(req, res, next) {
  try {
    const { id } = req.params;
    const status = asTrimmedString(req.body.status, 30);
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid item identifier.' });
    }
    if (!isValidItemStatus(status)) {
      return res.status(400).json({ success: false, message: 'Invalid item status.' });
    }

    const updated = await repo.updateItem(id, { status });
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Item not found.' });
    }

    await repo.createNotification({
      userId: updated.reporterId,
      title: `Status Updated: ${updated.itemName}`,
      message: `An administrator updated the status of "${updated.itemName}" to ${status}.`,
      type: 'item_status',
      relatedItemId: updated.id,
    });

    return res.json({ success: true, message: 'Item status updated.', item: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteItemAdmin(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid item identifier.' });
    }
    const existing = await repo.findItemById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Item not found.' });
    }
    await repo.deleteItem(id);
    return res.json({ success: true, message: 'Item listing removed by administrator.' });
  } catch (err) {
    next(err);
  }
}

export async function addCampusLocation(req, res, next) {
  try {
    const name = sanitizePlainText(req.body.name, 80);
    const buildingCode = sanitizePlainText(req.body.buildingCode, 20);
    if (!name || name.length < 2) {
      return res.status(400).json({ success: false, message: 'Location name must be at least 2 characters.' });
    }
    const loc = await repo.addLocation({ name, buildingCode });
    return res.status(201).json({ success: true, message: 'Campus location added.', location: loc });
  } catch (err) {
    if (err.message === 'Location already exists') {
      return res.status(409).json({ success: false, message: 'That campus location already exists.' });
    }
    next(err);
  }
}

export async function removeCampusLocation(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid location identifier.' });
    }
    const ok = await repo.removeLocation(id);
    if (!ok) {
      return res.status(404).json({ success: false, message: 'Location not found.' });
    }
    return res.json({ success: true, message: 'Location removed.' });
  } catch (err) {
    next(err);
  }
}
