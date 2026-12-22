'use client';
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '../lib/api';
import socketClient from '../lib/socket';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isTourActive, setIsTourActive] = useState(false);
  const router = useRouter();

  // Load stored session on initial mount
  useEffect(() => {
    const initAuth = async () => {
      try {
        const storedToken = localStorage.getItem('certiflow_token');
        const storedUser = localStorage.getItem('certiflow_user');

        if (storedToken && storedUser) {
          const parsedUser = JSON.parse(storedUser);
          setToken(storedToken);
          setUser(parsedUser);
          setIsLoading(false); // Instant load without blocking on network
          socketClient.connect(parsedUser);

          // Verify with backend in the background
          try {
            const res = await api.get('/auth/me');
            if (res.success && res.user) {
              setUser(res.user);
              localStorage.setItem('certiflow_user', JSON.stringify(res.user));
              
              // If tour not completed, auto trigger
              if (!res.user.hasCompletedTour) {
                setTimeout(() => setIsTourActive(true), 800);
              }
            }
          } catch (e) {
            // If token expired or invalid, clear stored session
            console.warn('[Auth] Session validation expired or invalid');
            setUser(null);
            setToken(null);
            localStorage.removeItem('certiflow_token');
            localStorage.removeItem('certiflow_user');
            socketClient.disconnect();
          }
        } else {
          setIsLoading(false);
        }
      } catch (err) {
        console.error('[Auth Init Error]', err);
        setUser(null);
        setToken(null);
        localStorage.removeItem('certiflow_token');
        localStorage.removeItem('certiflow_user');
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  // Login handler
  const login = async (identifier, password, targetRole) => {
    const res = await api.post('/auth/login', {
      identifier,
      password,
      role: targetRole
    });

    if (res.success && res.token && res.user) {
      setToken(res.token);
      setUser(res.user);
      localStorage.setItem('certiflow_token', res.token);
      localStorage.setItem('certiflow_user', JSON.stringify(res.user));

      socketClient.connect(res.user);

      // Check if tour should auto-start
      if (!res.user.hasCompletedTour) {
        setTimeout(() => setIsTourActive(true), 800);
      }

      // Navigate based on role
      if (res.user.role === 'admin') {
        router.replace('/admin');
      } else {
        router.replace('/student');
      }

      return res;
    }
    throw new Error(res.message || 'Login failed');
  };

  // Claim & Activate Student Account handler
  const claimAccount = async (claimData) => {
    const res = await api.post('/auth/claim-account', claimData);
    if (res.success && res.token && res.user) {
      setToken(res.token);
      setUser(res.user);
      localStorage.setItem('certiflow_token', res.token);
      localStorage.setItem('certiflow_user', JSON.stringify(res.user));

      socketClient.connect(res.user);

      // Auto start tour for brand new users
      setTimeout(() => setIsTourActive(true), 1000);

      router.replace('/student');
      return res;
    }
    throw new Error(res.message || 'Account activation failed');
  };

  // Legacy register alias mapping to claimAccount
  const register = claimAccount;

  // Logout handler
  const logout = () => {
    setUser(null);
    setToken(null);
    setIsTourActive(false);
    localStorage.removeItem('certiflow_token');
    localStorage.removeItem('certiflow_user');
    socketClient.disconnect();
    router.replace('/');
  };

  // Mark tour completed
  const completeTour = async () => {
    setIsTourActive(false);
    try {
      if (user) {
        await api.post('/auth/complete-tour');
        const updated = { ...user, hasCompletedTour: true };
        setUser(updated);
        localStorage.setItem('certiflow_user', JSON.stringify(updated));
      }
    } catch (e) {
      console.warn('Tour status update error:', e);
    }
  };

  // Restart tour on demand
  const restartTour = () => {
    setIsTourActive(true);
  };

  const closeTour = () => {
    setIsTourActive(false);
  };

  const refreshUser = async () => {
    try {
      const res = await api.get('/auth/me');
      if (res.success && res.user) {
        setUser(res.user);
        localStorage.setItem('certiflow_user', JSON.stringify(res.user));
      }
    } catch (err) {
      console.warn('Refresh user error:', err);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        role: user?.role || null,
        isAuthenticated: !!user,
        isLoading,
        isTourActive,
        login,
        register,
        claimAccount,
        logout,
        restartTour,
        closeTour,
        completeTour,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
