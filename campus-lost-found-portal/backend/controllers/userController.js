import bcrypt from 'bcryptjs';
import { repo } from '../config/repository.js';
import {
  asTrimmedString,
  isValidPassword,
  isValidPhone,
  sanitizePlainText,
} from '../utils/validators.js';

export async function getUserDashboard(req, res, next) {
  try {
    const [reportsRes, myClaims, claimsOnMyReports, notifications] = await Promise.all([
      repo.listItems({ reporterId: req.user.id, limit: 50, page: 1, sort: 'newest' }),
      repo.listClaims({ claimantId: req.user.id }),
      repo.listClaims({ reporterId: req.user.id }),
      repo.listNotifications(req.user.id),
    ]);

    const myItems = reportsRes.items;
    const lostCount = myItems.filter((i) => i.listingType === 'lost').length;
    const foundCount = myItems.filter((i) => i.listingType === 'found').length;
    const pendingClaimsCount = myClaims.filter((c) => c.status === 'Pending').length;
    const approvedClaimsCount = myClaims.filter((c) => c.status === 'Approved').length;
    const unreadNotifications = notifications.filter((n) => !n.isRead).length;

    return res.json({
      success: true,
      summary: {
        totalReports: myItems.length,
        lostItems: lostCount,
        foundItems: foundCount,
        pendingClaims: pendingClaimsCount,
        approvedClaims: approvedClaimsCount,
        unreadNotifications,
      },
      myItems,
      myClaims,
      claimsOnMyReports,
      recentNotifications: notifications.slice(0, 6),
    });
  } catch (err) {
    next(err);
  }
}

export async function getProfile(req, res) {
  return res.json({ success: true, user: req.user });
}

export async function updateProfile(req, res, next) {
  try {
    const name = sanitizePlainText(req.body.name, 80);
    const phone = asTrimmedString(req.body.phone, 20);
    const department = sanitizePlainText(req.body.department, 100);

    const updates = {};
    if (name) {
      if (name.length < 2) return res.status(400).json({ success: false, message: 'Name is too short.' });
      updates.name = name;
    }
    if (phone) {
      if (!isValidPhone(phone)) return res.status(400).json({ success: false, message: 'Invalid phone number.' });
      updates.phone = phone;
    }
    if (department) {
      updates.department = department;
    }

    const updated = await repo.updateUser(req.user.id, updates);
    return res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: updated,
    });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const currentPassword = typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';

    if (!currentPassword || !isValidPassword(newPassword)) {
      return res.status(400).json({
        success: false,
        message: 'Current password and a new password (min 8 characters) are required.',
      });
    }

    const userWithHash = await repo.findUserById(req.user.id, true);
    if (!userWithHash) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const matches = await bcrypt.compare(currentPassword, userWithHash.passwordHash);
    if (!matches) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect.' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await repo.updateUser(req.user.id, { passwordHash });

    return res.json({
      success: true,
      message: 'Password changed successfully.',
    });
  } catch (err) {
    next(err);
  }
}
