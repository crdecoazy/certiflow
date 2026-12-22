'use client';
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../lib/api';
import socketClient from '../lib/socket';
import { useAuth } from './AuthContext';
import { Bell, CheckCircle2, AlertTriangle, Info, ShieldAlert, X } from 'lucide-react';

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toasts, setToasts] = useState([]);

  // Fetch initial notifications
  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await api.get('/notifications');
      if (res.success) {
        setNotifications(res.notifications || []);
        setUnreadCount(res.unreadCount || 0);
      }
    } catch (e) {
      // ignore
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      setToasts([]);
    } else {
      fetchNotifications();
    }
  }, [isAuthenticated, fetchNotifications]);

  // Show a toast message
  const addToast = useCallback((title, message, type = 'info') => {
    const toastId = `toast_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    setToasts(prev => [...prev, { id: toastId, title, message, type, timestamp: Date.now() }]);

    // Auto-dismiss after 6 seconds
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== toastId));
    }, 6000);
  }, []);

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // Listen to WebSocket events
  useEffect(() => {
    if (!isAuthenticated) return;

    // Handle user notification
    const unsubNotif = socketClient.subscribe('NOTIFICATION', (notif) => {
      setNotifications(prev => [notif, ...prev]);
      setUnreadCount(prev => prev + 1);
      addToast(notif.title, notif.message, notif.type === 'CERTIFICATE_ISSUED' ? 'success' : 'info');
    });

    // Handle role broadcast alerts
    const unsubRole = socketClient.subscribe('ROLE_ALERT', (alert) => {
      addToast(alert.title, alert.message, alert.type === 'GRIEVANCE_NEW' ? 'warning' : 'info');
      fetchNotifications();
    });

    // Handle blockchain revocation
    const unsubRevoke = socketClient.subscribe('BLOCKCHAIN_REVOCATION', (event) => {
      addToast('On-Chain Revocation Alert', `Certificate #${event.certificateNumber} has been revoked on the ledger.`, 'warning');
      fetchNotifications();
    });

    return () => {
      unsubNotif();
      unsubRole();
      unsubRevoke();
    };
  }, [isAuthenticated, addToast, fetchNotifications]);

  const markAsRead = async (id) => {
    try {
      await api.post(`/notifications/${id}/read`);
      setNotifications(prev =>
        prev.map(n => n.id === id ? { ...n, isRead: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (e) {
      console.warn('Mark as read error:', e);
    }
  };

  const markAllRead = async () => {
    try {
      await api.post('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (e) {
      console.warn('Mark all read error:', e);
    }
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        toasts,
        addToast,
        removeToast,
        markAsRead,
        markAllRead,
        fetchNotifications
      }}
    >
      {children}

      {/* Floating Live Toasts Container */}
      <div className="fixed bottom-6 right-6 z-[99999] flex flex-col gap-3 max-w-sm w-full pointer-events-none">
        {toasts.map(toast => {
          const isSuccess = toast.type === 'success' || toast.type === 'CERTIFICATE_ISSUED';
          const isWarning = toast.type === 'warning' || toast.type === 'CERTIFICATE_REVOKED';

          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-start gap-3 p-4 rounded-2xl border shadow-xl backdrop-blur-md transition-all duration-300 animate-slide-up ${
                isSuccess
                  ? 'bg-white/95 border-emerald-300 text-slate-900'
                  : isWarning
                  ? 'bg-white/95 border-amber-300 text-slate-900'
                  : 'bg-white/95 border-blue-200 text-slate-900'
              }`}
            >
              <div className="flex-shrink-0 mt-0.5">
                {isSuccess ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                ) : isWarning ? (
                  <AlertTriangle className="w-5 h-5 text-amber-600" />
                ) : (
                  <Info className="w-5 h-5 text-blue-600" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-bold text-slate-900 tracking-tight">{toast.title}</h4>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{toast.message}</p>
              </div>
              <button
                onClick={() => removeToast(toast.id)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg transition-colors"
                aria-label="Close alert"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
}

export default NotificationContext;
