import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

export function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export function useCrossSiteCookie() {
  return env.nodeEnv === 'production' || env.clientUrl.includes('https://');
}

export function getCookieOptions() {
  const crossSite = useCrossSiteCookie();
  return {
    httpOnly: true,
    secure: crossSite,
    sameSite: crossSite ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

export async function protect(req, res, next) {
  try {
    let token = req.cookies?.token;

    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token && req.baseUrl === '/api/events' && typeof req.query?.token === 'string') {
      token = req.query.token;
    }

    if (!token) {
      return next(new AppError('Authentication required. Please sign in.', 401));
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.jwtSecret);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return next(new AppError('Session expired. Please sign in again.', 401));
      }
      return next(new AppError('Invalid authentication token.', 401));
    }

    // Always re-query MongoDB so role, accountStatus, and permissions are current
    const user = await User.findById(decoded.sub);
    if (!user) {
      return next(new AppError('Account no longer exists.', 401));
    }

    if (user.accountStatus !== 'ACTIVE') {
      return next(new AppError(`Account is ${user.accountStatus.toLowerCase()}. Contact an administrator.`, 403));
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('Forbidden: administrator privileges required.', 403));
    }
    next();
  };
}
