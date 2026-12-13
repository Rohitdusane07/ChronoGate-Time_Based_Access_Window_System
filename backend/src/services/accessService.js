import { AccessWindow } from '../models/AccessWindow.js';

/**
 * Pure server-side window status evaluation.
 * Rule:
 * - REVOKED takes priority over all other statuses.
 * - UPCOMING if serverNow < startTime.
 * - ACTIVE iff startTime <= serverNow < endTime.
 * - EXPIRED if serverNow >= endTime.
 */
export function computeWindowStatus(win, serverNow = Date.now()) {
  if (!win) return 'NONE';
  if (win.status === 'REVOKED' || win.revokedAt) return 'REVOKED';

  const start = new Date(win.startTime).getTime();
  const end = new Date(win.endTime).getTime();

  if (serverNow < start) return 'UPCOMING';
  if (serverNow >= end) return 'EXPIRED';
  return 'ACTIVE';
}

export function serializeWindow(win, serverNow = Date.now()) {
  const userDoc = win.user && typeof win.user === 'object' && win.user._id ? win.user : null;
  const createdByDoc = win.createdBy && typeof win.createdBy === 'object' && win.createdBy._id ? win.createdBy : null;
  const revokedByDoc = win.revokedBy && typeof win.revokedBy === 'object' && win.revokedBy._id ? win.revokedBy : null;

  const startMs = new Date(win.startTime).getTime();
  const endMs = new Date(win.endTime).getTime();
  const status = computeWindowStatus(win, serverNow);

  return {
    id: win._id.toString(),
    userId: userDoc ? userDoc._id.toString() : win.user.toString(),
    userName: userDoc ? userDoc.fullName : 'Unknown User',
    userEmail: userDoc ? userDoc.email : '—',
    start: startMs,
    end: endMs,
    startTime: new Date(startMs).toISOString(),
    endTime: new Date(endMs).toISOString(),
    description: win.description,
    reason: win.description,
    status,
    createdAt: win.createdAt ? new Date(win.createdAt).getTime() : startMs,
    createdBy: createdByDoc
      ? { id: createdByDoc._id.toString(), fullName: createdByDoc.fullName, email: createdByDoc.email }
      : win.createdBy?.toString() || null,
    revokedAt: win.revokedAt ? new Date(win.revokedAt).getTime() : null,
    revokedBy: revokedByDoc
      ? { id: revokedByDoc._id.toString(), fullName: revokedByDoc.fullName, email: revokedByDoc.email }
      : win.revokedBy?.toString() || null,
    revocationReason: win.revocationReason || null,
  };
}

export function selectPrimaryWindow(serializedWindows) {
  if (!serializedWindows.length) return null;

  const active = serializedWindows.find((w) => w.status === 'ACTIVE');
  if (active) return active;

  const upcoming = serializedWindows
    .filter((w) => w.status === 'UPCOMING')
    .sort((a, b) => a.start - b.start);
  if (upcoming.length) return upcoming[0];

  const revoked = serializedWindows
    .filter((w) => w.status === 'REVOKED')
    .sort((a, b) => (b.revokedAt || b.start) - (a.revokedAt || a.start));
  if (revoked.length) return revoked[0];

  const expired = serializedWindows
    .filter((w) => w.status === 'EXPIRED')
    .sort((a, b) => b.end - a.end);
  return expired[0] || null;
}

export function deriveUserAccessStatus(serializedWindows) {
  const primary = selectPrimaryWindow(serializedWindows);
  return primary ? primary.status : 'NONE';
}

/**
 * Evaluates whether a user currently has valid access based strictly on
 * server time and MongoDB window + account state.
 */
export async function evaluateUserAccess(user, serverNow = Date.now()) {
  if (!user) {
    return {
      allowed: false,
      outcome: 'DENIED',
      status: 'NONE',
      reason: 'User account not found',
      window: null,
      windows: [],
      serverTime: serverNow,
    };
  }

  if (user.accountStatus !== 'ACTIVE') {
    return {
      allowed: false,
      outcome: 'DENIED',
      status: 'NONE',
      reason: `User account is ${user.accountStatus.toLowerCase()}`,
      window: null,
      windows: [],
      serverTime: serverNow,
    };
  }

  const docs = await AccessWindow.find({ user: user._id })
    .populate('user', 'fullName email role accountStatus')
    .populate('createdBy', 'fullName email')
    .populate('revokedBy', 'fullName email')
    .sort({ startTime: -1 });

  const windows = docs.map((d) => serializeWindow(d, serverNow));
  const primary = selectPrimaryWindow(windows);

  if (!primary) {
    return {
      allowed: false,
      outcome: 'DENIED',
      status: 'NONE',
      reason: 'No access window assigned',
      window: null,
      windows,
      serverTime: serverNow,
    };
  }

  if (primary.status === 'ACTIVE') {
    return {
      allowed: true,
      outcome: 'GRANTED',
      status: 'ACTIVE',
      reason: 'Within assigned window',
      window: primary,
      windows,
      remainingMs: Math.max(0, primary.end - serverNow),
      serverTime: serverNow,
    };
  }

  if (primary.status === 'UPCOMING') {
    return {
      allowed: false,
      outcome: 'DENIED',
      status: 'UPCOMING',
      reason: 'Access window has not started yet',
      window: primary,
      windows,
      remainingMs: 0,
      serverTime: serverNow,
    };
  }

  if (primary.status === 'REVOKED') {
    return {
      allowed: false,
      outcome: 'REVOKED',
      status: 'REVOKED',
      reason: primary.revocationReason || 'Permission revoked by administrator',
      window: primary,
      windows,
      remainingMs: 0,
      serverTime: serverNow,
    };
  }

  return {
    allowed: false,
    outcome: 'DENIED',
    status: 'EXPIRED',
    reason: 'Access window has expired',
    window: primary,
    windows,
    remainingMs: 0,
    serverTime: serverNow,
  };
}
