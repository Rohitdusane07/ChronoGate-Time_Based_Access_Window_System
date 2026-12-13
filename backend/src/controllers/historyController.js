import { RequestHistory } from '../models/RequestHistory.js';
import { AppError } from '../utils/AppError.js';
import { serializeHistory } from '../services/auditService.js';

export async function listHistory(req, res, next) {
  try {
    const isAdmin = req.user.role === 'ADMIN';
    const filter = isAdmin ? {} : { user: req.user._id };

    const docs = await RequestHistory.find(filter)
      .populate('user', 'fullName email')
      .populate('performedBy', 'fullName email')
      .populate('accessWindow', 'startTime endTime status description')
      .sort({ timestamp: -1 })
      .limit(300);

    res.json({
      ok: true,
      history: docs.map(serializeHistory),
      serverTime: Date.now(),
    });
  } catch (err) {
    next(err);
  }
}

export async function listUserHistory(req, res, next) {
  try {
    const { userId } = req.params;
    const isAdmin = req.user.role === 'ADMIN';

    if (!isAdmin && req.user._id.toString() !== userId) {
      return next(new AppError('Forbidden: you can only view your own access history.', 403));
    }

    const docs = await RequestHistory.find({ user: userId })
      .populate('user', 'fullName email')
      .populate('performedBy', 'fullName email')
      .populate('accessWindow', 'startTime endTime status description')
      .sort({ timestamp: -1 })
      .limit(300);

    res.json({
      ok: true,
      history: docs.map(serializeHistory),
      serverTime: Date.now(),
    });
  } catch (err) {
    next(err);
  }
}
