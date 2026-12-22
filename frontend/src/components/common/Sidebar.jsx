'use client';
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  AlertOctagon,
  Award,
  Link2,
  ShieldCheck,
  BookOpen,
  FileCheck2,
  Compass
} from 'lucide-react';

export default function Sidebar() {
  const pathname = usePathname();
  const { role } = useAuth();

  const adminLinks = [
    {
      label: 'Command Center',
      href: '/admin',
      id: 'admin-nav-dashboard',
      icon: LayoutDashboard,
    },
    {
      label: 'Student Roster',
      href: '/admin/students',
      id: 'admin-nav-students',
      icon: Users,
    },
    {
      label: 'Programs & Courses',
      href: '/admin/curriculum',
      id: 'admin-nav-curriculum',
      icon: BookOpen,
    },
    {
      label: 'Helpdesk Grievances',
      href: '/admin/grievances',
      id: 'admin-nav-grievances',
      icon: AlertOctagon,
    },
    {
      label: 'Certificate Issuance',
      href: '/admin/issuance',
      id: 'admin-nav-issuance',
      icon: Award,
    },
    {
      label: 'Blockchain Ledger',
      href: '/admin/blockchain',
      id: 'admin-nav-blockchain',
      icon: Link2,
    },
  ];

  const studentLinks = [
    {
      label: 'My Academic Dashboard',
      href: '/student',
      id: 'student-profile-card-nav',
      icon: LayoutDashboard,
    },
    {
      label: 'Raise Grievance',
      href: '/student/grievances',
      id: 'nav-grievances-link',
      icon: AlertOctagon,
    },
    {
      label: 'Digital Wallet',
      href: '/student/wallet',
      id: 'nav-wallet-link',
      icon: Award,
    },
  ];

  const links = role === 'admin' ? adminLinks : studentLinks;

  return (
    <aside className="w-64 bg-white border-r border-slate-200 min-h-[calc(100vh-4rem)] flex flex-col justify-between p-4 hidden md:flex">
      <div className="space-y-6">
        <div>
          <div className="px-3 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {role === 'admin' ? 'Administration' : 'Academic Portal'}
            </span>
          </div>
          <nav className="space-y-1">
            {links.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  id={item.id}
                  href={item.href}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div>
          <div className="px-3 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Public Tools
            </span>
          </div>
          <Link
            href="/verify"
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 ${
              pathname === '/verify'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <ShieldCheck className={`w-4 h-4 ${pathname === '/verify' ? 'text-white' : 'text-blue-600'}`} />
            Public Verifier
          </Link>
        </div>
      </div>

      {/* Blockchain Status Box */}
      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
        <div className="flex items-center gap-2 mb-1">
          <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
          <span className="text-[11px] font-bold text-slate-900">Sepolia Ledger Active</span>
        </div>
        <p className="text-[10px] text-slate-500 leading-tight">
          Smart Contract SHA-256 validation enabled
        </p>
      </div>
    </aside>
  );
}
