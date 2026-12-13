import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { signToken, getCookieOptions } from '../middleware/auth.js';
import { env } from '../config/env.js';
import { recordAccessLog } from '../services/auditService.js';
import { emitToAdmins } from '../services/realtimeService.js';
import { getClientIp } from '../utils/ip.js';

export async function register(req, res, next) {
  try {
    const { fullName, email, password, department, phone } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return next(new AppError('An account with this email already exists.', 409));
    }

    // Security rule: public registration ALWAYS creates a USER account.
    // Admin role cannot be self-assigned via public registration.
    const user = await User.create({
      fullName: fullName.trim(),
      email: normalizedEmail,
      password,
      role: 'USER',
      accountStatus: 'ACTIVE',
      department: department?.trim() || '—',
      phone: phone?.trim() || '—',
    });

    await recordAccessLog({
      user,
      resourceName: 'Authentication',
      action: 'USER_REGISTER',
      status: 'GRANTED',
      reason: 'New user account registered',
      ipAddress: getClientIp(req),
    });

    emitToAdmins('access:updated', { type: 'USER_REGISTERED', userId: user._id.toString() });

    res.status(201).json({
      ok: true,
      user: user.toSafeObject(),
      serverTime: Date.now(),
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const rawIdentifier = (req.body.identifier ?? req.body.email ?? req.body.username ?? '').trim();
    const { password } = req.body;

    if (!rawIdentifier) {
      return next(new AppError('Username or email is required.', 400));
    }

    const escaped = rawIdentifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const query = rawIdentifier.includes('@')
      ? { email: rawIdentifier.toLowerCase() }
      : {
          $or: [
            { username: new RegExp(`^${escaped}$`, 'i') },
            { email: rawIdentifier.toLowerCase() },
          ],
        };

    const user = await User.findOne(query).select('+password');
    if (!user) {
      return next(new AppError('Invalid credentials.', 401));
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      await recordAccessLog({
        user,
        resourceName: 'Authentication',
        action: 'USER_LOGIN',
        status: 'DENIED',
        reason: 'Invalid password attempt',
        ipAddress: getClientIp(req),
      });
      return next(new AppError('Invalid credentials.', 401));
    }

    if (user.accountStatus !== 'ACTIVE') {
      await recordAccessLog({
        user,
        resourceName: 'Authentication',
        action: 'USER_LOGIN',
        status: 'DENIED',
        reason: `Account is ${user.accountStatus.toLowerCase()}`,
        ipAddress: getClientIp(req),
      });
      return next(new AppError(`Account is ${user.accountStatus.toLowerCase()}. Contact an administrator.`, 403));
    }

    await recordAccessLog({
      user,
      resourceName: 'Dashboard Resources',
      action: 'USER_LOGIN',
      status: 'GRANTED',
      reason: 'Successful sign-in',
      ipAddress: getClientIp(req),
    });

    const token = signToken(user);
    res.cookie('token', token, getCookieOptions());

    res.json({
      ok: true,
      user: user.toSafeObject(),
      serverTime: Date.now(),
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res, next) {
  try {
    if (req.user) {
      await recordAccessLog({
        user: req.user,
        resourceName: 'Authentication',
        action: 'USER_LOGOUT',
        status: 'GRANTED',
        reason: 'User signed out',
        ipAddress: getClientIp(req),
      });
    }

    const isProd = env.nodeEnv === 'production';
    res.clearCookie('token', {
      httpOnly: true,
      sameSite: isProd ? 'none' : 'lax',
      secure: isProd,
      path: '/',
    });

    res.json({ ok: true, message: 'Signed out successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res) {
  res.json({
    ok: true,
    user: req.user.toSafeObject(),
    serverTime: Date.now(),
  });
}
