import { Notification } from '../models/Notification.js';
import { AppError } from '../utils/AppError.js';
import { serializeNotification } from '../services/auditService.js';

export async function listMyNotifications(req, res, next) {
  try {
    const docs = await Notification.find({ user: req.user._id })
      .sort({ timestamp: -1 })
      .limit(100);

    res.json({
      ok: true,
      notifications: docs.map(serializeNotification),
      serverTime: Date.now(),
    });
  } catch (err) {
    next(err);
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    const doc = await Notification.findOne({ _id: req.params.id, user: req.user._id });
    if (!doc) {
      return next(new AppError('Notification not found.', 404));
    }

    doc.read = true;
    await doc.save();

    res.json({
      ok: true,
      notification: serializeNotification(doc),
    });
  } catch (err) {
    next(err);
  }
}

export async function markAllNotificationsRead(req, res, next) {
  try {
    await Notification.updateMany({ user: req.user._id, read: false }, { $set: { read: true } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}
