import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { addSseClient } from '../services/realtimeService.js';

const router = Router();

router.get('/', protect, (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  res.write(`event: connected\ndata: ${JSON.stringify({ serverTime: Date.now() })}\n\n`);

  const removeClient = addSseClient(req.user._id, req.user.role, res);
  const heartbeat = setInterval(() => {
    try {
      res.write(`: heartbeat ${Date.now()}\n\n`);
    } catch {
      clearInterval(heartbeat);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    removeClient();
  });
});

export default router;
