'use client';
import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import Logo from './Logo';
import {
  Bell,
  Sparkles,
  LogOut,
  User,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  AlertOctagon,
  AlertTriangle,
  ExternalLink,
  ChevronDown
} from 'lucide-react';

export default function Navbar() {
  const { user, role, isAuthenticated, logout, restartTour } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllRead } = useNotifications();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const pathname = usePathname();

  const notifRef = useRef(null);
  const userMenuRef = useRef(null);
  const userMenuLeaveTimer = useRef(null);
  const notifLeaveTimer = useRef(null);

  // Auto-close dropdowns when route changes
  useEffect(() => {
    setShowNotifications(false);
    setShowUserMenu(false);
  }, [pathname]);

  // Click outside & Escape key listeners
  useEffect(() => {
    const handlePointerDown = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowNotifications(false);
        setShowUserMenu(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      if (userMenuLeaveTimer.current) clearTimeout(userMenuLeaveTimer.current);
      if (notifLeaveTimer.current) clearTimeout(notifLeaveTimer.current);
    };
  }, []);

  const handleUserMenuMouseEnter = () => {
    if (userMenuLeaveTimer.current) {
      clearTimeout(userMenuLeaveTimer.current);
      userMenuLeaveTimer.current = null;
    }
  };

  const handleUserMenuMouseLeave = () => {
    if (showUserMenu) {
      userMenuLeaveTimer.current = setTimeout(() => {
        setShowUserMenu(false);
      }, 1500);
    }
  };

  const handleNotifMouseEnter = () => {
    if (notifLeaveTimer.current) {
      clearTimeout(notifLeaveTimer.current);
      notifLeaveTimer.current = null;
    }
  };

  const handleNotifMouseLeave = () => {
    if (showNotifications) {
      notifLeaveTimer.current = setTimeout(() => {
        setShowNotifications(false);
      }, 2500);
    }
  };

  const handleLogout = () => {
    setShowUserMenu(false);
    setShowNotifications(false);
    logout();
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo */}
          <div id="nav-brand" className="flex items-center gap-3">
            <Link href={isAuthenticated ? (role === 'admin' ? '/admin' : '/student') : '/'} className="flex items-center">
              <Logo size="default" />
            </Link>

            {/* Role Badge */}
            {isAuthenticated && (
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-wide uppercase ${
                role === 'admin'
                  ? 'bg-blue-100 text-blue-800 border border-blue-200'
                  : 'bg-slate-100 text-slate-800 border border-slate-200'
              }`}>
                {role === 'admin' ? 'Administrator' : 'Student Portal'}
              </span>
            )}
          </div>

          {/* Navigation Links & Actions */}
          <div className="flex items-center gap-3">
            {/* Public Verifier Quick Link */}
            <Link
              href="/verify"
              className="hidden md:flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-600 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-blue-300 bg-slate-50 transition-all duration-200"
            >
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              Public Verifier
            </Link>

            {isAuthenticated ? (
              <>
                {/* Guided Tour Restart Button */}
                <button
                  id="btn-tour-restart"
                  onClick={restartTour}
                  className="flex items-center gap-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-3 py-1.5 rounded-lg transition-all duration-200"
                  title="Start Interactive Guided Tour"
                >
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  <span className="hidden sm:inline">Tour Guide</span>
                </button>

                {/* Notifications Bell */}
                <div
                  ref={notifRef}
                  className="relative"
                  onMouseEnter={handleNotifMouseEnter}
                  onMouseLeave={handleNotifMouseLeave}
                >
                  <button
                    onClick={() => {
                      setShowNotifications(prev => !prev);
                      setShowUserMenu(false);
                    }}
                    className="relative p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                    aria-label="View notifications"
                  >
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white shadow-sm animate-pulse">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {/* Notification Dropdown */}
                  {showNotifications && (
                    <>
                      <div
                        className="fixed inset-0 z-40 bg-transparent"
                        onClick={() => setShowNotifications(false)}
                      />
                      <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50 animate-fade-in">
                        <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-bold text-slate-900">Notifications</h4>
                            <span className="text-xs bg-blue-100 text-blue-700 font-semibold px-2 py-0.5 rounded-full">
                              {unreadCount} unread
                            </span>
                          </div>
                          {unreadCount > 0 && (
                            <button
                              onClick={markAllRead}
                              className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                            >
                              Mark all read
                            </button>
                          )}
                        </div>

                        <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                          {notifications.length === 0 ? (
                            <div className="p-6 text-center text-xs text-slate-500">
                              No notifications yet
                            </div>
                          ) : (
                            notifications.slice(0, 10).map((n) => (
                              <div
                                key={n.id}
                                onClick={() => markAsRead(n.id)}
                                className={`p-4 transition-colors cursor-pointer hover:bg-slate-50 ${
                                  !n.isRead ? 'bg-blue-50/40' : ''
                                }`}
                              >
                                <div className="flex items-start gap-3">
                                  <div className="mt-0.5 flex-shrink-0">
                                    {n.type === 'CERTIFICATE_ISSUED' ? (
                                      <CheckCircle2 className="w-4 h-4 text-blue-600" />
                                    ) : n.type === 'CERTIFICATE_REVOKED' ? (
                                      <AlertTriangle className="w-4 h-4 text-red-600" />
                                    ) : n.type === 'GRIEVANCE_RESOLVED' ? (
                                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                    ) : n.type === 'GRIEVANCE_NEW' || n.type === 'GRIEVANCE_SUBMITTED' ? (
                                      <AlertOctagon className="w-4 h-4 text-amber-500" />
                                    ) : n.type === 'STUDENT_ENROLLED' ? (
                                      <User className="w-4 h-4 text-indigo-600" />
                                    ) : (
                                      <AlertCircle className="w-4 h-4 text-blue-500" />
                                    )}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between gap-1">
                                      <p className="text-xs font-bold text-slate-900 truncate">{n.title}</p>
                                      {!n.isRead && (
                                        <span className="w-1.5 h-1.5 rounded-full bg-blue-600 flex-shrink-0" />
                                      )}
                                    </div>
                                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{n.message}</p>
                                    <span className="text-[10px] text-slate-400 mt-1 block">
                                      {n.createdAt ? new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* User Profile Menu */}
                <div
                  ref={userMenuRef}
                  className="relative"
                  onMouseEnter={handleUserMenuMouseEnter}
                  onMouseLeave={handleUserMenuMouseLeave}
                >
                  <button
                    onClick={() => {
                      setShowUserMenu(prev => !prev);
                      setShowNotifications(false);
                    }}
                    className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-all duration-200"
                  >
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-700 to-blue-900 text-white flex items-center justify-center font-bold text-xs shadow-sm">
                      {user?.fullName?.charAt(0) || user?.username?.charAt(0) || 'U'}
                    </div>
                    <div className="hidden lg:flex flex-col text-left">
                      <span className="text-xs font-bold text-slate-900 leading-tight">
                        {user?.fullName || user?.username}
                      </span>
                      <span className="text-[10px] text-slate-500 uppercase font-semibold">
                        {user?.role}
                      </span>
                    </div>
                    <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${showUserMenu ? 'rotate-180' : ''}`} />
                  </button>

                  {/* User Dropdown */}
                  {showUserMenu && (
                    <>
                      <div
                        className="fixed inset-0 z-40 bg-transparent"
                        onClick={() => setShowUserMenu(false)}
                      />
                      <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-slate-200 p-2 z-50 animate-fade-in">
                        <div className="px-3 py-2 border-b border-slate-100 mb-1">
                          <p className="text-xs font-bold text-slate-900">{user?.fullName || user?.username}</p>
                          <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                        </div>

                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg transition-colors text-left"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          Sign Out
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </>
            ) : (
              <Link
                href="/"
                className="text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg shadow-sm transition-all duration-200"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
