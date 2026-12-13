import { User } from '../models/User.js';
import { AccessWindow } from '../models/AccessWindow.js';
import { AccessLog } from '../models/AccessLog.js';
import { evaluateUserAccess, serializeWindow } from '../services/accessService.js';
import { serializeLog } from '../services/auditService.js';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function buildDailySeries(logs, serverNow) {
  const days = [];
  const start = new Date(serverNow);
  start.setHours(0, 0, 0, 0);

  for (let i = 6; i >= 0; i--) {
    const dayStart = start.getTime() - i * 86400000;
    const dayEnd = dayStart + 86400000;
    const dayLogs = logs.filter((l) => {
      const ts = new Date(l.timestamp).getTime();
      return ts >= dayStart && ts < dayEnd;
    });

    days.push({
      day: DAY_LABELS[(new Date(dayStart).getDay() + 6) % 7],
      granted: dayLogs.filter((l) => l.status === 'GRANTED').length,
      denied: dayLogs.filter((l) => l.status === 'DENIED').length,
      logins: dayLogs.filter((l) => l.action === 'USER_LOGIN').length,
      accessChecks: dayLogs.filter((l) => l.action.startsWith('ACCESS_')).length,
    });
  }
  return days;
}

export async function getAdminDashboard(req, res, next) {
  try {
    const serverNow = Date.now();
    const sevenDaysAgo = new Date(serverNow - 7 * 86400000);

    const [totalUsers, windowDocs, recentLogDocs, weekLogDocs, grantedCount, deniedCount] = await Promise.all([
      User.countDocuments(),
      AccessWindow.find()
        .populate('user', 'fullName email role accountStatus')
        .populate('createdBy', 'fullName email')
        .populate('revokedBy', 'fullName email')
        .sort({ startTime: -1 }),
      AccessLog.find().sort({ timestamp: -1 }).limit(10),
      AccessLog.find({ timestamp: { $gte: sevenDaysAgo } }).sort({ timestamp: -1 }),
      AccessLog.countDocuments({ status: 'GRANTED' }),
      AccessLog.countDocuments({ status: 'DENIED' }),
    ]);

    const windows = windowDocs.map((w) => serializeWindow(w, serverNow));
    const countStatus = (s) => windows.filter((w) => w.status === s).length;

    const stats = {
      totalUsers,
      activeWindows: countStatus('ACTIVE'),
      upcomingWindows: countStatus('UPCOMING'),
      expiredWindows: countStatus('EXPIRED'),
      revokedPermissions: countStatus('REVOKED'),
      grantedAttempts: grantedCount,
      deniedAttempts: deniedCount,
    };

    const distribution = [
      { name: 'Active', value: stats.activeWindows },
      { name: 'Upcoming', value: stats.upcomingWindows },
      { name: 'Expired', value: stats.expiredWindows },
      { name: 'Revoked', value: stats.revokedPermissions },
    ];

    res.json({
      ok: true,
      stats,
      distribution,
      dailySeries: buildDailySeries(weekLogDocs, serverNow),
      recentEvents: recentLogDocs.map(serializeLog),
      serverTime: serverNow,
    });
  } catch (err) {
    next(err);
  }
}

export async function getUserDashboard(req, res, next) {
  try {
    const serverNow = Date.now();
    const [evaluation, logDocs] = await Promise.all([
      evaluateUserAccess(req.user, serverNow),
      AccessLog.find({ user: req.user._id }).sort({ timestamp: -1 }).limit(50),
    ]);

    const logs = logDocs.map(serializeLog);
    const totalSessions = logs.filter((l) => l.status === 'GRANTED').length;
    const failedAttempts = logs.filter((l) => l.status === 'DENIED').length;

    res.json({
      ok: true,
      user: req.user.toSafeObject(),
      accessStatus: evaluation.status,
      allowed: evaluation.allowed,
      reason: evaluation.reason,
      currentWindow: evaluation.window,
      windows: evaluation.windows,
      remainingMs: evaluation.remainingMs || 0,
      stats: {
        totalSessions,
        failedAttempts,
      },
      recentLogs: logs,
      serverTime: serverNow,
    });
  } catch (err) {
    next(err);
  }
}
