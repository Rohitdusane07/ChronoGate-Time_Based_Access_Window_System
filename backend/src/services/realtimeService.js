const clientsByUser = new Map(); // userId -> Set<{ res, role }>

export function addSseClient(userId, role, res) {
  const key = String(userId);
  if (!clientsByUser.has(key)) {
    clientsByUser.set(key, new Set());
  }
  const entry = { res, role };
  clientsByUser.get(key).add(entry);

  return () => {
    const set = clientsByUser.get(key);
    if (!set) return;
    set.delete(entry);
    if (set.size === 0) {
      clientsByUser.delete(key);
    }
  };
}

function sendEvent(res, event, data) {
  try {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  } catch {
    // ignore broken pipe; close handler will clean up
  }
}

export function emitToUser(userId, event, data = {}) {
  const set = clientsByUser.get(String(userId));
  if (!set) return;
  const payload = { ...data, serverTime: Date.now() };
  for (const { res } of set) {
    sendEvent(res, event, payload);
  }
}

export function emitToAdmins(event, data = {}) {
  const payload = { ...data, serverTime: Date.now() };
  for (const set of clientsByUser.values()) {
    for (const { res, role } of set) {
      if (role === 'ADMIN') {
        sendEvent(res, event, payload);
      }
    }
  }
}
