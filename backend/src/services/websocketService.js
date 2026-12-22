const { WebSocketServer } = require('ws');
const db = require('../database');

class WebSocketService {
  constructor() {
    this.wss = null;
    this.clients = new Map(); // clientId -> { ws, userId, role, isAlive }
  }

  init(server) {
    this.wss = new WebSocketServer({ server, path: '/ws' });

    this.wss.on('connection', (ws, req) => {
      const clientId = `ws_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
      const clientInfo = { ws, userId: null, role: 'guest', isAlive: true };
      this.clients.set(clientId, clientInfo);

      console.log(`[WebSocket] Client connected: ${clientId}`);

      // Send initial welcome
      ws.send(JSON.stringify({
        type: 'CONNECTED',
        data: { message: 'Connected to CertiFlow Real-Time Event Hub', clientId }
      }));

      ws.on('message', (message) => {
        try {
          const parsed = JSON.parse(message);
          if (parsed.type === 'IDENTIFY') {
            clientInfo.userId = parsed.userId;
            clientInfo.role = parsed.role || 'student';
            console.log(`[WebSocket] Client ${clientId} identified as ${clientInfo.role} (${clientInfo.userId})`);
          } else if (parsed.type === 'PING') {
            ws.send(JSON.stringify({ type: 'PONG', timestamp: Date.now() }));
          }
        } catch (err) {
          console.error('[WebSocket] Message parse error:', err.message);
        }
      });

      ws.on('close', () => {
        this.clients.delete(clientId);
        console.log(`[WebSocket] Client disconnected: ${clientId}`);
      });

      ws.on('error', (err) => {
        console.error(`[WebSocket] Client error (${clientId}):`, err.message);
      });
    });

    // Heartbeat check every 30 seconds
    setInterval(() => {
      this.clients.forEach((client, clientId) => {
        if (!client.isAlive) {
          client.ws.terminate();
          this.clients.delete(clientId);
          return;
        }
        client.isAlive = false;
        try {
          client.ws.ping();
          client.isAlive = true;
        } catch (e) {
          this.clients.delete(clientId);
        }
      });
    }, 30000);

    console.log('[WebSocket] Real-Time Notification Server initialized on /ws');
  }

  // Push notification to all profiles and store in DB
  notifyAll({ title, message, type = 'INFO', payload = {}, userId = null }) {
    const notif = db.insert('notifications', {
      userId: userId || null,
      title,
      message,
      type,
      payload,
      readBy: [],
      isRead: false,
      createdAt: new Date().toISOString()
    });

    const packet = JSON.stringify({
      type: 'NOTIFICATION',
      data: notif
    });

    this.clients.forEach(client => {
      if (client.ws.readyState === 1) {
        client.ws.send(packet);
      }
    });

    return notif;
  }

  // Push notification to specific user and store in DB (also broadcasted to all profiles for global visibility)
  notifyUser(userId, { title, message, type = 'INFO', payload = {} }) {
    return this.notifyAll({ title, message, type, payload, userId });
  }

  // Push notification to all users of a specific role and store in DB
  notifyRole(role, { title, message, type = 'INFO', payload = {} }) {
    const notif = db.insert('notifications', {
      userId: null,
      targetRole: role,
      title,
      message,
      type,
      payload,
      readBy: [],
      isRead: false,
      createdAt: new Date().toISOString()
    });

    const packet = JSON.stringify({
      type: 'NOTIFICATION',
      data: notif
    });

    this.clients.forEach(client => {
      if (client.ws.readyState === 1) {
        client.ws.send(packet);
      }
    });

    return notif;
  }

  // Broadcast generic event to all connected clients
  broadcast(eventType, payload) {
    const packet = JSON.stringify({
      type: eventType,
      data: payload,
      timestamp: new Date().toISOString()
    });

    this.clients.forEach(client => {
      if (client.ws.readyState === 1) {
        client.ws.send(packet);
      }
    });
  }
}

const wsService = new WebSocketService();
module.exports = wsService;
