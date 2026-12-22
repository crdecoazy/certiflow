'use client';

class WebSocketClient {
  constructor() {
    this.ws = null;
    this.listeners = new Map(); // eventType -> Set of callbacks
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 10;
    this.reconnectInterval = 3000;
    this.currentUser = null;
  }

  connect(user = null) {
    if (typeof window === 'undefined') return;
    this.currentUser = user;

    const defaultProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || `${defaultProtocol}//${window.location.host}/ws`;

    try {
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log('[WebSocket] Connected to real-time server');
        this.reconnectAttempts = 0;

        if (this.currentUser) {
          this.identify(this.currentUser);
        }
      };

      this.ws.onmessage = (event) => {
        try {
          const packet = JSON.parse(event.data);
          this.dispatch(packet.type, packet.data);
        } catch (e) {
          console.error('[WebSocket] Message parse error:', e);
        }
      };

      this.ws.onclose = () => {
        console.log('[WebSocket] Disconnected from server. Reconnecting...');
        this.attemptReconnect();
      };

      this.ws.onerror = (err) => {
        console.warn('[WebSocket] Connection error:', err);
      };
    } catch (err) {
      console.warn('[WebSocket] Init error:', err);
    }
  }

  identify(user) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN && user) {
      this.ws.send(JSON.stringify({
        type: 'IDENTIFY',
        userId: user.id,
        role: user.role
      }));
    }
  }

  attemptReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      setTimeout(() => {
        this.connect(this.currentUser);
      }, this.reconnectInterval);
    }
  }

  subscribe(eventType, callback) {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, new Set());
    }
    this.listeners.get(eventType).add(callback);

    // Return unsubscribe function
    return () => {
      const callbacks = this.listeners.get(eventType);
      if (callbacks) {
        callbacks.delete(callback);
      }
    };
  }

  dispatch(eventType, data) {
    // Notify exact event listeners
    if (this.listeners.has(eventType)) {
      this.listeners.get(eventType).forEach(callback => callback(data));
    }
    // Notify wildcard '*' listeners
    if (this.listeners.has('*')) {
      this.listeners.get('*').forEach(callback => callback({ eventType, data }));
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}

export const socketClient = new WebSocketClient();
export default socketClient;
