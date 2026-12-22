'use client';
import React, { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import api from '../../lib/api';
import { KeyRound, CheckCircle2, RefreshCw, AlertCircle, Clock } from 'lucide-react';

export default function OtpModal({ isOpen, onClose, email, onVerified }) {
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resendStatus, setResendStatus] = useState('');
  const [timeLeft, setTimeLeft] = useState(60); // 1 minute = 60 seconds

  // Reset and start countdown when modal opens
  useEffect(() => {
    if (isOpen) {
      setTimeLeft(60);
      setOtpCode('');
      setError('');
      setResendStatus('');
    }
  }, [isOpen]);

  // 1-second interval countdown
  useEffect(() => {
    if (!isOpen || timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen, timeLeft]);

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!otpCode || otpCode.length < 6) {
      setError('Please enter the 6-digit verification code.');
      return;
    }

    if (timeLeft <= 0) {
      setError('Verification code has expired (1 minute limit). Please click "Resend OTP".');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await api.post('/auth/verify-otp', {
        email,
        otpCode,
        purpose: 'REGISTRATION'
      });

      if (res.success) {
        onVerified(otpCode);
        onClose();
      }
    } catch (err) {
      setError(err.message || 'Invalid or expired OTP code');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    try {
      setResendStatus('Dispatching new verification code...');
      setError('');
      const res = await api.post('/auth/request-otp', {
        email,
        purpose: 'REGISTRATION'
      });
      if (res.success) {
        setTimeLeft(60); // Reset timer to 60 seconds
        setOtpCode('');
        setResendStatus('New 6-digit code sent to your email!');
        setTimeout(() => setResendStatus(''), 4000);
      }
    } catch (err) {
      setError(err.message || 'Failed to resend code');
      setResendStatus('');
    }
  };

  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Institutional Security Verification">
      <div className="space-y-5">
        <div className="text-center">
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-3 border border-blue-100">
            <KeyRound className="w-6 h-6" />
          </div>
          <h4 className="text-base font-bold text-slate-900">Enter Security Code</h4>
          <p className="text-xs text-slate-500 mt-1">
            We dispatched a 6-digit code to <span className="font-semibold text-slate-800">{email}</span>
          </p>
        </div>

        {/* Live 1-Minute Countdown Badge */}
        <div className="flex items-center justify-center">
          <div
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
              timeLeft > 15
                ? 'bg-blue-50 text-blue-700 border-blue-200'
                : timeLeft > 0
                ? 'bg-amber-50 text-amber-700 border-amber-200 animate-pulse'
                : 'bg-red-50 text-red-700 border-red-200'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>
              {timeLeft > 0 ? `Code expires in: ${formatTimer(timeLeft)}` : 'Code Expired'}
            </span>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {resendStatus && (
          <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{resendStatus}</span>
          </div>
        )}

        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5 text-center">
              6-Digit One-Time Password
            </label>
            <input
              type="text"
              maxLength={6}
              disabled={timeLeft <= 0}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
              className="w-full text-center tracking-[0.5em] text-2xl font-bold py-3 px-4 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-slate-900 bg-slate-50/50 disabled:bg-slate-100 disabled:opacity-60"
              autoFocus
            />
          </div>

          <button
            type="submit"
            disabled={loading || otpCode.length < 6 || timeLeft <= 0}
            className="w-full py-3 px-4 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-all duration-200 shadow-md shadow-blue-500/20"
          >
            {loading ? 'Verifying Security Code...' : timeLeft <= 0 ? 'Code Expired — Resend Below' : 'Verify & Continue'}
          </button>
        </form>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
          <span>Didn&apos;t receive the email?</span>
          <button
            type="button"
            onClick={handleResend}
            className="font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 transition-colors"
          >
            <RefreshCw className="w-3 h-3" />
            Resend OTP
          </button>
        </div>
      </div>
    </Modal>
  );
}
