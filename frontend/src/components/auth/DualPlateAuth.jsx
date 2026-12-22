'use client';
import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../../context/AuthContext';
import Logo from '../common/Logo';
import LoginForm from './LoginForm';
import RegisterForm from './RegisterForm';
import ForgotPasswordForm from './ForgotPasswordForm';
import {
  ShieldCheck,
  Cpu,
  QrCode,
  FileCheck,
  CheckCircle2,
  Lock,
  ArrowRight,
  ExternalLink
} from 'lucide-react';

export default function DualPlateAuth() {
  const searchParams = useSearchParams();
  const actionParam = searchParams?.get('action');
  
  const [activeTab, setActiveTab] = useState(
    actionParam === 'claim' || actionParam === 'activate'
      ? 'register'
      : actionParam === 'forgot-password' || actionParam === 'reset'
      ? 'forgot-password'
      : 'login'
  ); // 'login' | 'register' (Claim Account) | 'forgot-password'
  
  const { isAuthenticated, role, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (actionParam === 'claim' || actionParam === 'activate') {
      setActiveTab('register');
    } else if (actionParam === 'forgot-password' || actionParam === 'reset') {
      setActiveTab('forgot-password');
    }
  }, [actionParam]);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      if (role === 'admin') {
        router.replace('/admin');
      } else {
        router.replace('/student');
      }
    }
  }, [isLoading, isAuthenticated, role, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-slate-950">
        <div className="flex flex-col items-center gap-3 text-slate-400">
          <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-semibold tracking-wide">
            Securing session...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-slate-950 font-sans">
      {/* LEFT PLATE: Visual Branding & Cryptographic Architecture Showcase */}
      <div className="relative flex-1 bg-gradient-to-br from-[#0B132B] via-[#111C2E] to-[#1E40AF] p-8 lg:p-16 flex flex-col justify-between overflow-hidden border-b lg:border-b-0 lg:border-r border-slate-800">
        {/* Background Grid & Ambient Glow */}
        <div className="absolute inset-0 bg-grid-pattern opacity-10 pointer-events-none" />
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-blue-400/10 rounded-full blur-3xl pointer-events-none" />

        {/* Top Header / Logo */}
        <div className="relative z-10">
          <Logo size="large" lightMode={true} />
        </div>

        {/* Center Hero Proposition */}
        <div className="relative z-10 my-12 max-w-xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 text-xs font-semibold uppercase tracking-wider mb-6">
            <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
            Decentralized Credentialing Standard
          </div>

          <h1 className="text-3xl lg:text-5xl font-extrabold text-white tracking-tight leading-tight mb-6">
            Tamper-Proof Academic Certification on the <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-sky-200">Blockchain</span>
          </h1>

          <p className="text-sm lg:text-base text-slate-300 leading-relaxed mb-8">
            CertiFlow manages the complete student credential lifecycle—from Email OTP verification and dynamic course mapping to SHA-256 smart contract sealing and instant QR authentication.
          </p>

          {/* Core Feature Pillars */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-700/60 backdrop-blur-md">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 rounded-lg bg-blue-600/30 border border-blue-500/30 text-blue-400">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <h4 className="text-xs font-bold text-white">SHA-256 Smart Contracts</h4>
              </div>
              <p className="text-[11px] text-slate-400 leading-normal">
                Cryptographic hashes written to an immutable distributed ledger with zero fraud tolerance.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-700/60 backdrop-blur-md">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 rounded-lg bg-blue-600/30 border border-blue-500/30 text-blue-400">
                  <QrCode className="w-4 h-4" />
                </div>
                <h4 className="text-xs font-bold text-white">Instant QR & PDF Scan</h4>
              </div>
              <p className="text-[11px] text-slate-400 leading-normal">
                Employers and third-party verifiers authenticate documents via webcam or drag-and-drop hash validation.
              </p>
            </div>
          </div>
        </div>

        {/* Footer Security Badge */}
        <div className="relative z-10 flex items-center justify-between pt-6 border-t border-slate-800/80 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-blue-400" />
            <span>256-Bit Cryptographic Sealing</span>
          </div>
          <Link
            href="/verify"
            className="flex items-center gap-1.5 text-blue-400 hover:text-blue-300 font-semibold"
          >
            Public Verifier <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* RIGHT PLATE: Full Browser Interactive Authentication Form */}
      <div className="flex-1 bg-white p-6 sm:p-12 lg:p-16 flex flex-col justify-center items-center">
        <div className="w-full max-w-md space-y-8">
          {/* Plate Header */}
          <div className="text-center">
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              {activeTab === 'login'
                ? 'Welcome Back'
                : activeTab === 'register'
                ? 'Claim Student Account'
                : 'Reset Student Password'}
            </h2>
            <p className="text-xs text-slate-500 mt-1.5">
              {activeTab === 'login'
                ? 'Sign in to access your dashboard, courses, and certificates'
                : activeTab === 'register'
                ? 'Verify your pre-enrolled identity and activate your password'
                : 'Verify your institutional email to recover account access'}
            </p>
          </div>

          {/* Form Tabs */}
          <div className="flex border-b border-slate-200">
            <button
              onClick={() => setActiveTab('login')}
              className={`flex-1 pb-3 text-xs font-bold tracking-wide transition-all ${
                activeTab === 'login'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => setActiveTab('register')}
              className={`flex-1 pb-3 text-xs font-bold tracking-wide transition-all ${
                activeTab === 'register'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              Claim Student Account
            </button>
            {activeTab === 'forgot-password' && (
              <button
                onClick={() => setActiveTab('forgot-password')}
                className="flex-1 pb-3 text-xs font-bold tracking-wide text-blue-600 border-b-2 border-blue-600"
              >
                Reset Password
              </button>
            )}
          </div>

          {/* Tab Content */}
          <div className="transition-all duration-300">
            {activeTab === 'login' ? (
              <LoginForm onForgotPassword={() => setActiveTab('forgot-password')} />
            ) : activeTab === 'register' ? (
              <RegisterForm onSwitchToLogin={() => setActiveTab('login')} />
            ) : (
              <ForgotPasswordForm onSwitchToLogin={() => setActiveTab('login')} />
            )}
          </div>

          {/* Guest Verification Link */}
          <div className="pt-4 text-center border-t border-slate-100">
            <p className="text-xs text-slate-500 mb-2">Need to verify a candidate&apos;s degree certificate?</p>
            <Link
              href="/verify"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-4 py-2 rounded-xl transition-all"
            >
              <ShieldCheck className="w-4 h-4" />
              Open Public Verifier Portal (No Login Required)
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
