'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/common/Sidebar';
import StatusBadge from '../../components/common/StatusBadge';
import api from '../../lib/api';
import {
  Users,
  AlertOctagon,
  Award,
  Link2,
  ShieldCheck,
  TrendingUp,
  ArrowUpRight,
  Plus,
  FileCheck2,
  Sparkles,
  ChevronRight,
  Cpu
} from 'lucide-react';

export default function AdminDashboardPage() {
  const { user, role, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  const [stats, setStats] = useState({
    totalStudents: 0,
    openGrievances: 0,
    issuedCertificates: 0,
    totalBlocks: 0,
    latestBlockNumber: 0
  });

  const [recentGrievances, setRecentGrievances] = useState([]);
  const [recentBlocks, setRecentBlocks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoading) {
      if (!isAuthenticated || role !== 'admin') {
        router.push('/');
      }
    }
  }, [isLoading, isAuthenticated, role, router]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [stuRes, grvRes, certRes, blkRes] = await Promise.all([
        api.get('/students'),
        api.get('/grievances'),
        api.get('/certificates'),
        api.get('/blockchain/blocks')
      ]);

      const studentsCount = stuRes.count || 0;
      const grievances = grvRes.tickets || [];
      const openGrv = grievances.filter(g => g.status === 'OPEN' || g.status === 'IN_REVIEW').length;
      const certCount = certRes.count || 0;
      const blocks = blkRes.blocks || [];

      setStats({
        totalStudents: studentsCount,
        openGrievances: openGrv,
        issuedCertificates: certCount,
        totalBlocks: blocks.length,
        latestBlockNumber: blkRes.stats?.latestBlockNumber || blocks.length
      });

      setRecentGrievances(grievances.slice(0, 5));
      setRecentBlocks(blocks.slice(0, 5));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated && role === 'admin') {
      loadData();
    }
  }, [isAuthenticated, role]);

  if (isLoading || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-semibold text-slate-500">Loading Command Center...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-slate-50">
      <Sidebar />

      <div className="flex-1 p-4 sm:p-8 max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold mb-2">
              <span className="w-2 h-2 rounded-full bg-blue-600" />
              Administrative Root Authorization
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Administrative Command Center
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Oversee academic alignments, resolve student helpdesk tickets, and mint blockchain credentials.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/admin/issuance"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-500/20 transition-all"
            >
              <Award className="w-4 h-4" />
              Issue Certificates
            </Link>
            <Link
              href="/admin/grievances"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 shadow-sm transition-all"
            >
              <AlertOctagon className="w-4 h-4 text-blue-600" />
              Grievance Queue ({stats.openGrievances})
            </Link>
          </div>
        </div>

        {/* METRICS STATS GRID */}
        <div id="admin-stats-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500 block mb-1">Total Enrolled Students</span>
              <h3 className="text-2xl font-extrabold text-slate-900">{stats.totalStudents}</h3>
              <span className="text-[11px] text-blue-600 font-semibold mt-1 inline-block">Active Student Roster</span>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
              <Users className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500 block mb-1">Pending Grievances</span>
              <h3 className="text-2xl font-extrabold text-slate-900">{stats.openGrievances}</h3>
              <span className="text-[11px] text-amber-600 font-semibold mt-1 inline-block">Requires Helpdesk Action</span>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100">
              <AlertOctagon className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500 block mb-1">Minted Certificates</span>
              <h3 className="text-2xl font-extrabold text-slate-900">{stats.issuedCertificates}</h3>
              <span className="text-[11px] text-emerald-600 font-semibold mt-1 inline-block">SHA-256 Sealed</span>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
              <Award className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500 block mb-1">Blockchain Blocks</span>
              <h3 className="text-2xl font-extrabold text-slate-900">#{stats.latestBlockNumber}</h3>
              <span className="text-[11px] text-blue-600 font-semibold mt-1 inline-block">Sepolia Smart Contract</span>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-blue-900 text-blue-300 flex items-center justify-center border border-blue-800">
              <Link2 className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* TWO COLUMN WORKFLOW SECTIONS */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Helpdesk Grievances Queue */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertOctagon className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">Recent Student Grievances</h3>
              </div>
              <Link
                href="/admin/grievances"
                className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1"
              >
                Open Queue <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {recentGrievances.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl">
                No active complaints in queue.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentGrievances.map((g) => (
                  <div key={g.id} className="py-3 flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{g.studentName}</span>
                        <span className="text-[10px] font-mono text-slate-400">({g.studentIdNumber || 'ID'})</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 font-medium">{g.title}</p>
                      <span className="text-[10px] text-blue-600 uppercase font-bold tracking-wider">{g.category}</span>
                    </div>
                    <StatusBadge status={g.status} size="small" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Blockchain Mined Blocks Feed */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">Latest Blockchain Blocks</h3>
              </div>
              <Link
                href="/admin/blockchain"
                className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1"
              >
                Explorer <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {recentBlocks.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl">
                No blocks mined yet.
              </div>
            ) : (
              <div className="space-y-3">
                {recentBlocks.map((b) => (
                  <div key={b.id || b.blockNumber} className="p-3 bg-slate-50 text-slate-800 rounded-xl border border-slate-200 space-y-1.5 font-mono text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-blue-700 font-bold">Block #{b.blockNumber}</span>
                      <span className="text-[10px] text-slate-500 font-sans font-semibold bg-slate-200/70 px-2 py-0.5 rounded">{b.gasUsed} Gas</span>
                    </div>
                    <div className="text-[11px] text-slate-600 truncate">
                      Tx: <span className="text-blue-600 font-medium">{b.txHash}</span>
                    </div>
                    <div className="text-[10px] text-slate-500 truncate">
                      Cert: <span className="font-semibold text-slate-700">{b.certificateNumber}</span> • {b.recipient}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
