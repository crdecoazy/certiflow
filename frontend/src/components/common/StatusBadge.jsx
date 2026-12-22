'use client';
import React from 'react';
import { CheckCircle2, Clock, AlertTriangle, XCircle, ShieldAlert, ShieldCheck } from 'lucide-react';

export default function StatusBadge({ status, size = 'default' }) {
  const normalized = (status || '').toUpperCase();

  const configs = {
    OPEN: {
      bg: 'bg-blue-50 text-blue-700 border-blue-200',
      icon: Clock,
      label: 'Open Queue'
    },
    IN_REVIEW: {
      bg: 'bg-amber-50 text-amber-700 border-amber-200',
      icon: AlertTriangle,
      label: 'In Review'
    },
    RESOLVED: {
      bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: CheckCircle2,
      label: 'Resolved'
    },
    REJECTED: {
      bg: 'bg-slate-100 text-slate-700 border-slate-300',
      icon: XCircle,
      label: 'Rejected'
    },
    AUTHENTIC: {
      bg: 'bg-blue-600 text-white border-blue-700 shadow-sm',
      icon: ShieldCheck,
      label: 'Authentic & Sealed'
    },
    REVOKED: {
      bg: 'bg-red-600 text-white border-red-700 shadow-sm',
      icon: ShieldAlert,
      label: 'Officially Revoked'
    },
    FORGED_OR_UNREGISTERED: {
      bg: 'bg-slate-900 text-white border-slate-800 shadow-sm',
      icon: XCircle,
      label: 'Unregistered / Forged'
    },
    GOOD_STANDING: {
      bg: 'bg-blue-50 text-blue-700 border-blue-200',
      icon: CheckCircle2,
      label: 'Good Standing'
    },
    GRADUATING: {
      bg: 'bg-blue-100 text-blue-800 border-blue-300',
      icon: Clock,
      label: 'Graduating Senior'
    },
    GRADUATED: {
      bg: 'bg-blue-600 text-white border-blue-700',
      icon: CheckCircle2,
      label: 'Graduated'
    }
  };

  const current = configs[normalized] || {
    bg: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: Clock,
    label: status || 'Pending'
  };

  const Icon = current.icon;
  const sizeClasses = size === 'small' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs';

  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold rounded-full border ${current.bg} ${sizeClasses}`}>
      <Icon className={size === 'small' ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
      {current.label}
    </span>
  );
}
