import { PROTECTED_RESOURCES } from '../config/resources.js';
import { AppError } from '../utils/AppError.js';
import { evaluateUserAccess } from '../services/accessService.js';
import { recordAccessLog } from '../services/auditService.js';
import { emitToAdmins } from '../services/realtimeService.js';
import { getClientIp } from '../utils/ip.js';

export async function listResources(req, res, next) {
  try {
    const serverNow = Date.now();
    const evaluation = await evaluateUserAccess(req.user, serverNow);

    res.json({
      ok: true,
      resources: PROTECTED_RESOURCES.map(({ id, name, description, icon }) => ({
        id,
        name,
        description,
        icon,
      })),
      accessStatus: evaluation.status,
      allowed: evaluation.allowed,
      currentWindow: evaluation.window,
      serverTime: serverNow,
    });
  } catch (err) {
    next(err);
  }
}

export async function accessResource(req, res, next) {
  try {
    const resource = PROTECTED_RESOURCES.find((r) => r.id === req.params.id);
    if (!resource) {
      return next(new AppError('Protected resource not found.', 404));
    }

    // Always evaluate against current server time & live MongoDB state
    const serverNow = Date.now();
    const evaluation = await evaluateUserAccess(req.user, serverNow);

    const action = evaluation.allowed
      ? 'ACCESS_GRANTED'
      : evaluation.outcome === 'REVOKED'
        ? 'ACCESS_REVOKED'
        : 'ACCESS_DENIED';

    const logDoc = await recordAccessLog({
      user: req.user,
      resourceName: resource.name,
      action,
      status: evaluation.outcome,
      reason: evaluation.reason,
      ipAddress: getClientIp(req),
      timestamp: new Date(serverNow),
    });

    emitToAdmins('logs:updated', { userId: req.user._id.toString(), outcome: evaluation.outcome });

    if (!evaluation.allowed) {
      return res.status(403).json({
        ok: false,
        outcome: evaluation.outcome,
        status: evaluation.status,
        reason: evaluation.reason,
        error: `Access denied: ${evaluation.reason}`,
        resource: { id: resource.id, name: resource.name },
        window: evaluation.window,
        logId: logDoc._id.toString(),
        serverTime: serverNow,
      });
    }

    return res.status(200).json({
      ok: true,
      outcome: 'GRANTED',
      status: 'ACTIVE',
      reason: evaluation.reason,
      resource,
      window: evaluation.window,
      remainingMs: evaluation.remainingMs,
      logId: logDoc._id.toString(),
      serverTime: serverNow,
    });
  } catch (err) {
    next(err);
  }
}
