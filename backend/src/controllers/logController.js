import { AccessLog } from '../models/AccessLog.js';
import { serializeLog } from '../services/auditService.js';

export async function listAllLogs(req, res, next) {
  try {
    const { search = '', status = 'ALL', fromDate, toDate } = req.query;
    const filter = {};

    if (status && status !== 'ALL') {
      filter.status = status;
    }

    if (fromDate || toDate) {
      filter.timestamp = {};
      if (fromDate) filter.timestamp.$gte = new Date(`${fromDate}T00:00:00.000Z`);
      if (toDate) filter.timestamp.$lte = new Date(`${toDate}T23:59:59.999Z`);
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { userName: regex },
        { userEmail: regex },
        { resourceName: regex },
        { reason: regex },
      ];
    }

    const docs = await AccessLog.find(filter).sort({ timestamp: -1 }).limit(500);
    res.json({
      ok: true,
      logs: docs.map(serializeLog),
      serverTime: Date.now(),
    });
  } catch (err) {
    next(err);
  }
}

export async function listMyLogs(req, res, next) {
  try {
    const docs = await AccessLog.find({ user: req.user._id }).sort({ timestamp: -1 }).limit(200);
    res.json({
      ok: true,
      logs: docs.map(serializeLog),
      serverTime: Date.now(),
    });
  } catch (err) {
    next(err);
  }
}
