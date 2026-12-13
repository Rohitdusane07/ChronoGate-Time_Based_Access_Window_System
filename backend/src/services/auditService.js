import { AccessLog } from '../models/AccessLog.js';
import { RequestHistory } from '../models/RequestHistory.js';
import { Notification } from '../models/Notification.js';

export async function recordAccessLog({
  user,
  resourceName,
  action,
  status,
  reason,
  ipAddress = '127.0.0.1',
  timestamp = new Date(),
}) {
  return AccessLog.create({
    user: user._id || user.id,
    userName: user.fullName,
    userEmail: user.email,
    resourceName,
    action,
    status,
    reason,
    ipAddress,
    timestamp,
  });
}

export async function recordRequestHistory({
  userId,
  accessWindowId,
  actionPerformed,
  previousValues = null,
  newValues = null,
  performedById,
  timestamp = new Date(),
}) {
  return RequestHistory.create({
    user: userId,
    accessWindow: accessWindowId || null,
    actionPerformed,
    previousValues,
    newValues,
    performedBy: performedById,
    timestamp,
  });
}

export async function createNotification({
  userId,
  type,
  title,
  message,
  timestamp = new Date(),
}) {
  return Notification.create({
    user: userId,
    type,
    title,
    message,
    read: false,
    timestamp,
  });
}

export function serializeLog(doc) {
  return {
    id: doc._id.toString(),
    userId: doc.user?.toString() || '',
    userName: doc.userName,
    email: doc.userEmail,
    resource: doc.resourceName,
    resourceName: doc.resourceName,
    action: doc.action,
    status: doc.status,
    reason: doc.reason,
    ip: doc.ipAddress,
    ipAddress: doc.ipAddress,
    date: new Date(doc.timestamp).getTime(),
    timestamp: new Date(doc.timestamp).toISOString(),
  };
}

export function serializeHistory(doc) {
  const userObj = doc.user && typeof doc.user === 'object' && doc.user._id ? doc.user : null;
  const actorObj = doc.performedBy && typeof doc.performedBy === 'object' && doc.performedBy._id ? doc.performedBy : null;
  const winObj = doc.accessWindow && typeof doc.accessWindow === 'object' && doc.accessWindow._id ? doc.accessWindow : null;

  return {
    id: doc._id.toString(),
    userId: userObj ? userObj._id.toString() : doc.user?.toString() || '',
    userName: userObj ? userObj.fullName : null,
    userEmail: userObj ? userObj.email : null,
    accessWindowId: winObj ? winObj._id.toString() : doc.accessWindow?.toString() || null,
    actionPerformed: doc.actionPerformed,
    previousValues: doc.previousValues,
    newValues: doc.newValues,
    performedBy: actorObj
      ? { id: actorObj._id.toString(), fullName: actorObj.fullName, email: actorObj.email }
      : doc.performedBy?.toString() || null,
    timestamp: new Date(doc.timestamp).getTime(),
    timestampIso: new Date(doc.timestamp).toISOString(),
  };
}

export function serializeNotification(doc) {
  return {
    id: doc._id.toString(),
    userId: doc.user.toString(),
    type: doc.type,
    title: doc.title,
    message: doc.message,
    read: doc.read,
    date: new Date(doc.timestamp).getTime(),
    timestamp: new Date(doc.timestamp).toISOString(),
  };
}
