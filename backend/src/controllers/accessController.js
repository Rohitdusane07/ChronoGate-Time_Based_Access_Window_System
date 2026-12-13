import { AccessWindow } from '../models/AccessWindow.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import {
  computeWindowStatus,
  serializeWindow,
  evaluateUserAccess,
} from '../services/accessService.js';
import {
  recordAccessLog,
  recordRequestHistory,
  createNotification,
} from '../services/auditService.js';
import { emitToUser, emitToAdmins } from '../services/realtimeService.js';
import { getClientIp } from '../utils/ip.js';

function parseDateInput(val) {
  if (val === undefined || val === null || val === '') return null;
  const d = typeof val === 'number' ? new Date(val) : new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function createAccessWindow(req, res, next) {
  try {
    const userId = req.body.userId;
    const startDate = parseDateInput(req.body.startTime ?? req.body.start);
    const endDate = parseDateInput(req.body.endTime ?? req.body.end);
    const description = (req.body.description ?? req.body.reason ?? '').trim();

    if (!startDate || !endDate) {
      return next(new AppError('Valid startTime and endTime are required.', 400));
    }
    if (endDate.getTime() <= startDate.getTime()) {
      return next(new AppError('End time must be strictly after start time.', 400));
    }
    if (!description) {
      return next(new AppError('Description is required.', 400));
    }

    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return next(new AppError('Selected user was not found.', 404));
    }

    const serverNow = Date.now();
    const initialStatus = computeWindowStatus(
      { startTime: startDate, endTime: endDate, status: 'UPCOMING' },
      serverNow
    );

    const win = await AccessWindow.create({
      user: targetUser._id,
      startTime: startDate,
      endTime: endDate,
      status: initialStatus,
      description,
      createdBy: req.user._id,
    });

    await win.populate([
      { path: 'user', select: 'fullName email role accountStatus' },
      { path: 'createdBy', select: 'fullName email' },
    ]);

    const serialized = serializeWindow(win, serverNow);

    await Promise.all([
      recordRequestHistory({
        userId: targetUser._id,
        accessWindowId: win._id,
        actionPerformed: 'CREATED',
        previousValues: null,
        newValues: {
          startTime: startDate.toISOString(),
          endTime: endDate.toISOString(),
          status: initialStatus,
          description,
        },
        performedById: req.user._id,
      }),
      recordAccessLog({
        user: req.user,
        resourceName: 'User Management',
        action: 'WINDOW_CREATED',
        status: 'GRANTED',
        reason: `Access window created for ${targetUser.fullName} (${description})`,
        ipAddress: getClientIp(req),
      }),
      createNotification({
        userId: targetUser._id,
        type: 'ASSIGNED',
        title: 'New access window assigned',
        message: `An administrator assigned you an access window (${startDate.toLocaleString()} – ${endDate.toLocaleString()}): ${description}`,
      }),
    ]);

    emitToUser(targetUser._id, 'access:updated', { type: 'WINDOW_CREATED', windowId: serialized.id });
    emitToAdmins('access:updated', { type: 'WINDOW_CREATED', windowId: serialized.id });

    res.status(201).json({
      ok: true,
      window: serialized,
      serverTime: serverNow,
    });
  } catch (err) {
    next(err);
  }
}

export async function listAllWindows(req, res, next) {
  try {
    const serverNow = Date.now();
    const docs = await AccessWindow.find()
      .populate('user', 'fullName email role accountStatus')
      .populate('createdBy', 'fullName email')
      .populate('revokedBy', 'fullName email')
      .sort({ startTime: -1 });

    const windows = docs.map((d) => serializeWindow(d, serverNow));
    res.json({ ok: true, windows, serverTime: serverNow });
  } catch (err) {
    next(err);
  }
}

export async function getMyWindows(req, res, next) {
  try {
    const serverNow = Date.now();
    const evaluation = await evaluateUserAccess(req.user, serverNow);
    res.json({
      ok: true,
      windows: evaluation.windows,
      currentWindow: evaluation.window,
      status: evaluation.status,
      remainingMs: evaluation.remainingMs || 0,
      serverTime: serverNow,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyAccessStatus(req, res, next) {
  try {
    const serverNow = Date.now();
    const evaluation = await evaluateUserAccess(req.user, serverNow);
    res.json({
      ok: true,
      ...evaluation,
    });
  } catch (err) {
    next(err);
  }
}

export async function getWindowById(req, res, next) {
  try {
    const doc = await AccessWindow.findById(req.params.id)
      .populate('user', 'fullName email role accountStatus')
      .populate('createdBy', 'fullName email')
      .populate('revokedBy', 'fullName email');

    if (!doc) {
      return next(new AppError('Access window not found.', 404));
    }

    const isOwner = doc.user?._id?.toString() === req.user._id.toString();
    if (req.user.role !== 'ADMIN' && !isOwner) {
      return next(new AppError('Forbidden: you cannot access another user\'s access window.', 403));
    }

    const serverNow = Date.now();
    res.json({
      ok: true,
      window: serializeWindow(doc, serverNow),
      serverTime: serverNow,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateAccessWindow(req, res, next) {
  try {
    const doc = await AccessWindow.findById(req.params.id);
    if (!doc) {
      return next(new AppError('Access window not found.', 404));
    }

    const previousValues = {
      userId: doc.user.toString(),
      startTime: doc.startTime.toISOString(),
      endTime: doc.endTime.toISOString(),
      status: computeWindowStatus(doc, Date.now()),
      description: doc.description,
    };

    const targetUserId = req.body.userId || doc.user.toString();
    const targetUser = await User.findById(targetUserId);
    if (!targetUser) {
      return next(new AppError('Selected user was not found.', 404));
    }

    const startDate = req.body.startTime !== undefined || req.body.start !== undefined
      ? parseDateInput(req.body.startTime ?? req.body.start)
      : doc.startTime;
    const endDate = req.body.endTime !== undefined || req.body.end !== undefined
      ? parseDateInput(req.body.endTime ?? req.body.end)
      : doc.endTime;
    const description = req.body.description !== undefined || req.body.reason !== undefined
      ? (req.body.description ?? req.body.reason).trim()
      : doc.description;

    if (!startDate || !endDate) {
      return next(new AppError('Valid startTime and endTime are required.', 400));
    }
    if (endDate.getTime() <= startDate.getTime()) {
      return next(new AppError('End time must be strictly after start time.', 400));
    }
    if (!description) {
      return next(new AppError('Description is required.', 400));
    }

    doc.user = targetUser._id;
    doc.startTime = startDate;
    doc.endTime = endDate;
    doc.description = description;

    const serverNow = Date.now();
    if (doc.status !== 'REVOKED') {
      doc.status = computeWindowStatus(
        { startTime: startDate, endTime: endDate, status: 'UPCOMING' },
        serverNow
      );
    }

    await doc.save();
    await doc.populate([
      { path: 'user', select: 'fullName email role accountStatus' },
      { path: 'createdBy', select: 'fullName email' },
      { path: 'revokedBy', select: 'fullName email' },
    ]);

    const serialized = serializeWindow(doc, serverNow);

    await Promise.all([
      recordRequestHistory({
        userId: targetUser._id,
        accessWindowId: doc._id,
        actionPerformed: 'UPDATED',
        previousValues,
        newValues: {
          userId: targetUser._id.toString(),
          startTime: startDate.toISOString(),
          endTime: endDate.toISOString(),
          status: serialized.status,
          description,
        },
        performedById: req.user._id,
      }),
      recordAccessLog({
        user: req.user,
        resourceName: 'User Management',
        action: 'WINDOW_UPDATED',
        status: 'GRANTED',
        reason: `Updated access window for ${targetUser.fullName}`,
        ipAddress: getClientIp(req),
      }),
    ]);

    emitToUser(targetUser._id, 'access:updated', { type: 'WINDOW_UPDATED', windowId: serialized.id });
    emitToAdmins('access:updated', { type: 'WINDOW_UPDATED', windowId: serialized.id });

    res.json({
      ok: true,
      window: serialized,
      serverTime: serverNow,
    });
  } catch (err) {
    next(err);
  }
}

export async function revokeAccessWindow(req, res, next) {
  try {
    const doc = await AccessWindow.findById(req.params.id).populate('user', 'fullName email');
    if (!doc) {
      return next(new AppError('Access window not found.', 404));
    }

    if (doc.status === 'REVOKED') {
      return next(new AppError('Access window is already revoked.', 400));
    }

    const serverNow = Date.now();
    const previousStatus = computeWindowStatus(doc, serverNow);
    const revocationReason = req.body?.reason?.trim() || 'Permission revoked by administrator';

    doc.status = 'REVOKED';
    doc.revokedAt = new Date(serverNow);
    doc.revokedBy = req.user._id;
    doc.revocationReason = revocationReason;

    await doc.save();
    await doc.populate([
      { path: 'user', select: 'fullName email role accountStatus' },
      { path: 'createdBy', select: 'fullName email' },
      { path: 'revokedBy', select: 'fullName email' },
    ]);

    const serialized = serializeWindow(doc, serverNow);
    const targetName = doc.user?.fullName || 'User';

    await Promise.all([
      recordRequestHistory({
        userId: doc.user._id,
        accessWindowId: doc._id,
        actionPerformed: 'REVOKED',
        previousValues: {
          status: previousStatus,
          startTime: doc.startTime.toISOString(),
          endTime: doc.endTime.toISOString(),
          description: doc.description,
        },
        newValues: {
          status: 'REVOKED',
          revokedAt: doc.revokedAt.toISOString(),
          revokedBy: req.user.email,
          revocationReason,
        },
        performedById: req.user._id,
      }),
      recordAccessLog({
        user: doc.user,
        resourceName: 'User Management',
        action: 'ACCESS_REVOKED',
        status: 'REVOKED',
        reason: `${revocationReason} (by ${req.user.fullName})`,
        ipAddress: getClientIp(req),
      }),
      createNotification({
        userId: doc.user._id,
        type: 'REVOKED',
        title: 'Permission revoked',
        message: `Administrator ${req.user.fullName} revoked your access window (${doc.description}).`,
      }),
    ]);

    emitToUser(doc.user._id, 'access:updated', { type: 'WINDOW_REVOKED', windowId: serialized.id });
    emitToAdmins('access:updated', { type: 'WINDOW_REVOKED', windowId: serialized.id });

    res.json({
      ok: true,
      message: `Access revoked for ${targetName}.`,
      window: serialized,
      serverTime: serverNow,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteAccessWindow(req, res, next) {
  try {
    const doc = await AccessWindow.findById(req.params.id).populate('user', 'fullName email');
    if (!doc) {
      return next(new AppError('Access window not found.', 404));
    }

    const serverNow = Date.now();
    const prevStatus = computeWindowStatus(doc, serverNow);
    const snapshot = {
      startTime: doc.startTime.toISOString(),
      endTime: doc.endTime.toISOString(),
      status: prevStatus,
      description: doc.description,
    };

    await AccessWindow.deleteOne({ _id: doc._id });

    await Promise.all([
      recordRequestHistory({
        userId: doc.user._id,
        accessWindowId: doc._id,
        actionPerformed: 'DELETED',
        previousValues: snapshot,
        newValues: null,
        performedById: req.user._id,
      }),
      recordAccessLog({
        user: req.user,
        resourceName: 'User Management',
        action: 'WINDOW_DELETED',
        status: 'REVOKED',
        reason: `Deleted access window for ${doc.user?.fullName || 'User'}`,
        ipAddress: getClientIp(req),
      }),
    ]);

    emitToUser(doc.user._id, 'access:updated', { type: 'WINDOW_DELETED', windowId: doc._id.toString() });
    emitToAdmins('access:updated', { type: 'WINDOW_DELETED', windowId: doc._id.toString() });

    res.json({
      ok: true,
      message: 'Access window deleted.',
      serverTime: serverNow,
    });
  } catch (err) {
    next(err);
  }
}
