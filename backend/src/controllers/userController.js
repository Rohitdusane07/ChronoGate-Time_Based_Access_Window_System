import { User } from '../models/User.js';
import { AccessWindow } from '../models/AccessWindow.js';
import { AppError } from '../utils/AppError.js';
import { serializeWindow, deriveUserAccessStatus } from '../services/accessService.js';
import { recordAccessLog } from '../services/auditService.js';
import { emitToUser, emitToAdmins } from '../services/realtimeService.js';
import { getClientIp } from '../utils/ip.js';

export async function listUsers(req, res, next) {
  try {
    const serverNow = Date.now();
    const { search = '', role = 'ALL', status = 'ALL' } = req.query;

    const filter = {};
    if (role && role !== 'ALL') filter.role = role;
    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ fullName: regex }, { email: regex }, { department: regex }];
    }

    const [users, windows] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }),
      AccessWindow.find().populate('user', 'fullName email').sort({ startTime: -1 }),
    ]);

    const windowsByUser = new Map();
    for (const w of windows) {
      const uid = w.user?._id?.toString() || w.user?.toString();
      if (!uid) continue;
      if (!windowsByUser.has(uid)) windowsByUser.set(uid, []);
      windowsByUser.get(uid).push(serializeWindow(w, serverNow));
    }

    let result = users.map((u) => {
      const safe = u.toSafeObject();
      const userWins = windowsByUser.get(safe.id) || [];
      return {
        ...safe,
        accessStatus: deriveUserAccessStatus(userWins),
      };
    });

    if (status && status !== 'ALL') {
      result = result.filter((u) => u.accessStatus === status);
    }

    res.json({
      ok: true,
      users: result,
      serverTime: serverNow,
    });
  } catch (err) {
    next(err);
  }
}

export async function getUserById(req, res, next) {
  try {
    const { id } = req.params;
    const isAdmin = req.user.role === 'ADMIN';
    if (!isAdmin && req.user._id.toString() !== id) {
      return next(new AppError('Forbidden: you can only view your own profile.', 403));
    }

    const user = await User.findById(id);
    if (!user) {
      return next(new AppError('User not found.', 404));
    }

    const serverNow = Date.now();
    const winDocs = await AccessWindow.find({ user: user._id })
      .populate('user', 'fullName email')
      .sort({ startTime: -1 });
    const windows = winDocs.map((w) => serializeWindow(w, serverNow));

    res.json({
      ok: true,
      user: {
        ...user.toSafeObject(),
        accessStatus: deriveUserAccessStatus(windows),
      },
      windows,
      serverTime: serverNow,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateUser(req, res, next) {
  try {
    const { id } = req.params;
    const isAdmin = req.user.role === 'ADMIN';
    const isSelf = req.user._id.toString() === id;

    if (!isAdmin && !isSelf) {
      return next(new AppError('Forbidden: cannot modify another user.', 403));
    }

    // Non-admin users cannot elevate their own role or accountStatus
    if (!isAdmin && (req.body.role !== undefined || req.body.accountStatus !== undefined)) {
      return next(new AppError('Forbidden: only administrators can modify roles or account status.', 403));
    }

    const target = await User.findById(id);
    if (!target) {
      return next(new AppError('User not found.', 404));
    }

    const { fullName, email, role, department, phone, avatar, accountStatus } = req.body;

    if (fullName !== undefined) target.fullName = fullName.trim();
    if (department !== undefined) target.department = department.trim() || '—';
    if (phone !== undefined) target.phone = phone.trim() || '—';
    if (avatar !== undefined) target.avatar = avatar;

    if (isAdmin) {
      if (email !== undefined) {
        const normalized = email.trim().toLowerCase();
        if (normalized !== target.email) {
          const dup = await User.findOne({ email: normalized, _id: { $ne: target._id } });
          if (dup) return next(new AppError('An account with this email already exists.', 409));
          target.email = normalized;
        }
      }
      if (role !== undefined) {
        if (isSelf && role !== 'ADMIN') {
          return next(new AppError('Administrators cannot remove their own ADMIN role.', 400));
        }
        target.role = role;
      }
      if (accountStatus !== undefined) {
        if (isSelf && accountStatus !== 'ACTIVE') {
          return next(new AppError('Administrators cannot deactivate their own account.', 400));
        }
        target.accountStatus = accountStatus;
      }
    }

    await target.save();

    await recordAccessLog({
      user: req.user,
      resourceName: 'User Management',
      action: 'USER_UPDATED',
      status: 'GRANTED',
      reason: `Updated profile for ${target.fullName}`,
      ipAddress: getClientIp(req),
    });

    const serverNow = Date.now();
    const winDocs = await AccessWindow.find({ user: target._id }).populate('user', 'fullName email');
    const windows = winDocs.map((w) => serializeWindow(w, serverNow));

    res.json({
      ok: true,
      user: {
        ...target.toSafeObject(),
        accessStatus: deriveUserAccessStatus(windows),
      },
      serverTime: serverNow,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateUserStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { accountStatus } = req.body;

    if (req.user._id.toString() === id && accountStatus !== 'ACTIVE') {
      return next(new AppError('You cannot suspend or deactivate your own administrator account.', 400));
    }

    const target = await User.findById(id);
    if (!target) {
      return next(new AppError('User not found.', 404));
    }

    const prevStatus = target.accountStatus;
    target.accountStatus = accountStatus;
    await target.save();

    await recordAccessLog({
      user: req.user,
      resourceName: 'User Management',
      action: 'USER_STATUS_CHANGED',
      status: accountStatus === 'ACTIVE' ? 'GRANTED' : 'REVOKED',
      reason: `Account status for ${target.fullName} changed from ${prevStatus} to ${accountStatus}`,
      ipAddress: getClientIp(req),
    });

    emitToUser(target._id, 'access:updated', { type: 'USER_STATUS_CHANGED', accountStatus });
    emitToAdmins('access:updated', { type: 'USER_STATUS_CHANGED', userId: target._id.toString() });

    res.json({
      ok: true,
      user: target.toSafeObject(),
      serverTime: Date.now(),
    });
  } catch (err) {
    next(err);
  }
}
