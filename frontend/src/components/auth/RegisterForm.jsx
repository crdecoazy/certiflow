'use client';
import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import api from '../../lib/api';
import {
  User,
  Mail,
  Lock,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
  AlertTriangle,
  GraduationCap,
  Building2,
  KeyRound,
  RotateCcw
} from 'lucide-react';

export default function ClaimAccountForm({ onSwitchToLogin }) {
  const { claimAccount } = useAuth();
  const searchParams = useSearchParams();

  // Query Params from Email Invitation Link
  const paramEmail = searchParams.get('email') || '';
  const paramToken = searchParams.get('token') || '';

  const [email, setEmail] = useState(paramEmail);
  const [token, setToken] = useState(paramToken);
  
  // State Machine: 'EMAIL_ENTRY' | 'CREDENTIALS_AND_OTP'
  const [step, setStep] = useState('EMAIL_ENTRY');
  const [verifiedStudent, setVerifiedStudent] = useState(null);

  // Form inputs for Step 2
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isAlreadyClaimed, setIsAlreadyClaimed] = useState(false);

  // Auto-validate if coming from email invitation link
  useEffect(() => {
    if (paramEmail && paramToken) {
      handleValidateToken(paramEmail, paramToken);
    }
  }, [paramEmail, paramToken]);

  const handleValidateToken = async (targetEmail, targetToken) => {
    setLoading(true);
    setError('');
    setIsAlreadyClaimed(false);

    try {
      const res = await api.post('/auth/validate-activation-token', {
        email: targetEmail,
        token: targetToken
      });

      if (res.success && res.student) {
        setVerifiedStudent(res.student);
        if (res.student.suggestedUsername) {
          setUsername(res.student.suggestedUsername);
        }
        setStep('CREDENTIALS_AND_OTP');
        setSuccessMsg('Email invitation verified. Please create your password below.');
      }
    } catch (err) {
      setError(err.message || 'Invalid or expired invitation token. Please verify via email OTP.');
      setStep('EMAIL_ENTRY');
    } finally {
      setLoading(false);
    }
  };

  // Step 1: Submit Email for Pre-Enrollment Check & OTP Dispatch
  const handleCheckEnrollment = async (e) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      setError('Please provide a valid institutional email address.');
      return;
    }

    setLoading(true);
    setError('');
    setIsAlreadyClaimed(false);
    setSuccessMsg('');

    try {
      const res = await api.post('/auth/claim-check', {
        email: email.trim().toLowerCase(),
        token
      });

      if (res.success && res.student) {
        setVerifiedStudent(res.student);
        if (res.student.suggestedUsername) {
          setUsername(res.student.suggestedUsername);
        }
        setStep('CREDENTIALS_AND_OTP');
        setSuccessMsg(res.message || 'Identity confirmed! 6-digit security OTP code dispatched to your email.');
      }
    } catch (err) {
      setError(err.message || 'This email is not registered on the university student roster.');
      if (err.isAlreadyClaimed) {
        setIsAlreadyClaimed(true);
      }
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Final Account Claim & Password Sealing
  const handleClaimSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!username || username.length < 3) {
      setError('Username must be at least 3 characters.');
      return;
    }

    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }

    if (!token && (!otpCode || otpCode.length < 6)) {
      setError('Please enter the 6-digit verification code received in your email.');
      return;
    }

    setLoading(true);

    try {
      await claimAccount({
        email: email.trim().toLowerCase(),
        username: username.trim().toLowerCase(),
        password,
        otpCode: otpCode.trim(),
        token: token || undefined
      });
    } catch (err) {
      setError(err.message || 'Failed to activate account. Please check your verification code.');
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP Code
  const handleResendOtp = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/auth/request-otp', {
        email: email.trim().toLowerCase(),
        purpose: 'ACCOUNT_CLAIM'
      });
      setSuccessMsg(res.message || 'A fresh 6-digit security code has been sent to your email.');
    } catch (err) {
      setError(err.message || 'Failed to resend code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Error Alert */}
      {error && (
        <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-xs space-y-1 animate-fade-in">
          <div className="flex items-center gap-2 font-bold">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-600" />
            <span>Pre-Enrollment Verification Notice</span>
          </div>
          <p className="text-[11px] leading-relaxed text-red-600/90 pl-6">{error}</p>
          {isAlreadyClaimed && onSwitchToLogin && (
            <div className="pt-2 pl-6">
              <button
                type="button"
                onClick={onSwitchToLogin}
                className="text-xs font-bold text-blue-700 hover:underline"
              >
                Click here to Sign In with your existing password →
              </button>
            </div>
          )}
        </div>
      )}

      {/* Success Notification */}
      {successMsg && !error && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs flex items-start gap-2.5 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
          <div className="text-[11px] leading-relaxed font-medium">{successMsg}</div>
        </div>
      )}

      {/* STEP 1: EMAIL ENTRY & ROSTER LOOKUP */}
      {step === 'EMAIL_ENTRY' ? (
        <form onSubmit={handleCheckEnrollment} className="space-y-4">
          <div className="p-3 bg-blue-50/60 border border-blue-200/70 rounded-2xl text-xs text-blue-900 leading-relaxed">
            <div className="flex items-center gap-2 font-bold text-blue-800 mb-1">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              <span>Zero-Fraud Institutional Enrollment</span>
            </div>
            <p className="text-[11px] text-blue-700">
              Only students pre-enrolled by the University Administrator can claim an account. Enter your registered email to receive your secure verification code.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Enrolled Institutional Email
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. your_email@domain.com"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs text-slate-900 bg-white shadow-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-all duration-200 shadow-md shadow-blue-500/20"
          >
            {loading ? 'Checking Institutional Roster...' : 'Verify Pre-Enrollment & Send Code'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      ) : (
        /* STEP 2: LOCKED IDENTITY BADGE & PASSWORD SETUP */
        <form onSubmit={handleClaimSubmit} className="space-y-4 animate-fade-in">
          {/* Institutional Verified Badge (LOCKED IDENTITY) */}
          {verifiedStudent && (
            <div className="p-3.5 bg-gradient-to-br from-blue-50/90 via-sky-50/60 to-indigo-50/70 text-slate-800 rounded-2xl border border-blue-200/80 shadow-sm space-y-2">
              <div className="flex items-center justify-between border-b border-blue-200/60 pb-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                    Verified Institutional Identity
                  </span>
                </div>
                <span className="text-[10px] font-mono bg-blue-100 text-blue-800 border border-blue-300 px-2 py-0.5 rounded-full font-bold">
                  {verifiedStudent.studentIdNumber}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                <div>
                  <span className="text-slate-500 block text-[10px] font-medium">Official Legal Name</span>
                  <span className="font-bold text-slate-900 text-xs">{verifiedStudent.fullName}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] font-medium">Assigned User ID</span>
                  <span className="font-bold font-mono text-blue-700 text-xs">{verifiedStudent.suggestedUsername || `${verifiedStudent.fullName.split(' ')[0].toLowerCase()}_${verifiedStudent.studentIdNumber.slice(-4)}`}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] font-medium">Degree Program</span>
                  <span className="font-semibold text-slate-800 text-[11px] line-clamp-1">{verifiedStudent.degreeProgram}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] font-medium">Joining Date</span>
                  <span className="font-semibold text-slate-800 text-[11px]">{verifiedStudent.joiningDate || 'Active Semester'}</span>
                </div>
              </div>

              <div className="pt-1 text-[10px] text-slate-500 flex items-center gap-1.5 border-t border-blue-200/40">
                <Lock className="w-3 h-3 text-blue-600" />
                <span>Legal identity and student ID are permanently sealed by institutional enrollment.</span>
              </div>
            </div>
          )}

          {/* Username Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Choose Portal Username
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <User className="w-4 h-4" />
              </div>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. jordan_2026"
                className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
              />
            </div>
          </div>

          {/* Password & Confirm Password */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Create Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Confirm Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                />
              </div>
            </div>
          </div>

          {/* OTP Code Input (if not validated via token) */}
          {!token && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700">
                  6-Digit Email OTP Security Code
                </label>
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={loading}
                  className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> Resend Code
                </button>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <KeyRound className="w-4 h-4 text-blue-600" />
                </div>
                <input
                  type="text"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="e.g. 582914"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-center text-sm font-mono tracking-widest font-bold text-slate-900 bg-slate-50 focus:bg-white"
                />
              </div>
              <span className="text-[10px] text-slate-400 mt-1 block">
                Enter the 6-digit verification code sent to {email}
              </span>
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setStep('EMAIL_ENTRY');
                setToken('');
                setError('');
                setSuccessMsg('');
              }}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-all duration-200 shadow-md shadow-blue-500/20"
            >
              {loading ? 'Activating Account...' : 'Activate Account & Set Password'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
