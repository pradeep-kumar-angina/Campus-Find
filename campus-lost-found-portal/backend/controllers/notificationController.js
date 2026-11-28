import { repo } from '../config/repository.js';
import { isValidId } from '../utils/validators.js';

export async function getNotifications(req, res, next) {
  try {
    const notifications = await repo.listNotifications(req.user.id);
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    return res.json({ success: true, notifications, unreadCount });
  } catch (err) {
    next(err);
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid notification identifier.' });
    }
    const updated = await repo.markNotificationRead(id, req.user.id);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }
    return res.json({ success: true, notification: updated });
  } catch (err) {
    next(err);
  }
}

export async function markAllNotificationsRead(req, res, next) {
  try {
    await repo.markAllNotificationsRead(req.user.id);
    return res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (err) {
    next(err);
  }
}
