'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '../../../context/AuthContext';
import Sidebar from '../../../components/common/Sidebar';
import StatusBadge from '../../../components/common/StatusBadge';
import Modal from '../../../components/common/Modal';
import api from '../../../lib/api';
import {
  Link2,
  Cpu,
  ShieldAlert,
  ShieldCheck,
  Search,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Layers,
  FileCheck2,
  Flame,
  Activity
} from 'lucide-react';

export default function BlockchainExplorerPage() {
  const { user, isAuthenticated } = useAuth();
  const [blocksData, setBlocksData] = useState(null);
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Revocation Modal
  const [selectedCertToRevoke, setSelectedCertToRevoke] = useState(null);
  const [revocationReason, setRevocationReason] = useState('Administrative error in student graduation record');
  const [revoking, setRevoking] = useState(false);

  const fetchLedger = async () => {
    try {
      setLoading(true);
      const [blkRes, certRes] = await Promise.all([
        api.get('/blockchain/blocks'),
        api.get('/certificates')
      ]);

      if (blkRes.success) setBlocksData(blkRes);
      if (certRes.success) setCertificates(certRes.certificates || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchLedger();
    }
  }, [isAuthenticated]);

  const handleExecuteRevocation = async (e) => {
    e.preventDefault();
    if (!selectedCertToRevoke) return;

    setRevoking(true);
    try {
      const res = await api.post(`/certificates/${selectedCertToRevoke.id}/revoke`, {
        reason: revocationReason
      });

      if (res.success) {
        setSelectedCertToRevoke(null);
        fetchLedger();
      }
    } catch (err) {
      alert(err.message || 'Failed to revoke certificate');
    } finally {
      setRevoking(false);
    }
  };

  const blocks = blocksData?.blocks || [];
  const stats = blocksData?.stats || {};

  const filteredBlocks = blocks.filter(b => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (b.txHash && b.txHash.toLowerCase().includes(q)) ||
      (b.sha256Hash && b.sha256Hash.toLowerCase().includes(q)) ||
      (b.certificateNumber && b.certificateNumber.toLowerCase().includes(q)) ||
      (b.recipient && b.recipient.toLowerCase().includes(q))
    );
  });

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-slate-50">
      <Sidebar />

      <div className="flex-1 p-4 sm:p-8 max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Link href="/admin" className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1">
                <ArrowLeft className="w-3.5 h-3.5" /> Command Center
              </Link>
              <span className="text-slate-300">/</span>
              <span className="text-xs font-semibold text-slate-500">Blockchain Explorer</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Blockchain Ledger & Revocation Protocol
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Real-time cryptographic audit trail of mined credential blocks, SHA-256 hashes, IPFS storage, and on-chain revocation states.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-blue-100 text-blue-800 text-xs font-mono font-bold border border-blue-300">
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
              {blocksData?.network || 'Sepolia Testnet (RPC)'}
            </span>
          </div>
        </div>

        {/* Smart Contract & Network Banner */}
        <div className="p-6 bg-gradient-to-r from-blue-50/90 via-sky-50/60 to-indigo-50/70 text-slate-900 rounded-2xl border border-blue-200/80 shadow-sm space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">Smart Contract Address</span>
              <span className="text-xs font-mono font-bold text-blue-700 break-all">
                {blocksData?.contractAddress || '0x8f3c7A326d7f0274296C035C83E48fDEE9b10C5e'}
              </span>
            </div>

            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">Total Mined Blocks</span>
              <span className="text-lg font-bold text-slate-900">#{stats.totalBlocks || 1}</span>
            </div>

            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">Active Credentials</span>
              <span className="text-lg font-bold text-emerald-700">{stats.totalActive || 0} Sealed</span>
            </div>

            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">Revoked Credentials</span>
              <span className="text-lg font-bold text-red-600">{stats.totalRevoked || 0} Flagged</span>
            </div>
          </div>
        </div>

        {/* Revocation Protocol Registry */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-red-600" />
              <h3 className="text-sm font-bold text-slate-900">Certificate Revocation Protocol</h3>
            </div>
            <span className="text-xs text-slate-500 font-semibold">
              Flag incorrect or fraudulent certificates as invalid on-chain
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase border-b border-slate-200">
                <tr>
                  <th className="p-3">Certificate ID</th>
                  <th className="p-3">Student Name</th>
                  <th className="p-3">Degree</th>
                  <th className="p-3">Blockchain Status</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {certificates.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="p-3 font-mono font-bold text-slate-900">{c.certificateNumber}</td>
                    <td className="p-3 font-bold text-slate-800">{c.studentName}</td>
                    <td className="p-3 text-slate-600">{c.degree}</td>
                    <td className="p-3">
                      <StatusBadge status={c.isRevoked ? 'REVOKED' : 'AUTHENTIC'} size="small" />
                    </td>
                    <td className="p-3 text-right">
                      {c.isRevoked ? (
                        <span className="text-xs text-red-600 font-semibold">Revoked on Ledger</span>
                      ) : (
                        <button
                          onClick={() => setSelectedCertToRevoke(c)}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors"
                        >
                          Revoke Certificate
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Ledger Blocks Explorer */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-900">Sequential Block Ledger ({filteredBlocks.length})</h3>
            </div>

            <div className="relative max-w-sm w-full">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by hash, tx, or recipient..."
                className="w-full pl-9 pr-4 py-1.5 text-xs rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-slate-900"
              />
            </div>
          </div>

          <div className="space-y-4">
            {filteredBlocks.map((b) => (
              <div
                key={b.id || b.blockNumber}
                className="p-5 bg-slate-50 hover:bg-white rounded-2xl border border-slate-200/80 shadow-sm transition-all space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-mono font-bold text-xs">
                      Block #{b.blockNumber}
                    </span>
                    <span className="text-xs font-bold text-slate-900">
                      {b.recipient} • {b.degree}
                    </span>
                  </div>

                  <span className="text-[11px] font-mono text-slate-500">
                    {new Date(b.timestamp).toLocaleString()}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono text-xs">
                  <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                    <span className="text-[10px] text-slate-400 block uppercase">SHA-256 Document Hash:</span>
                    <span className="text-slate-900 font-semibold break-all">{b.sha256Hash}</span>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                    <span className="text-[10px] text-slate-400 block uppercase">Transaction Hash:</span>
                    <span className="text-blue-700 font-semibold break-all">{b.txHash}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/60 text-[11px] font-mono text-slate-500">
                  <span>Prev Hash: {b.previousBlockHash?.substring(0, 24)}...</span>
                  <span>Gas: {b.gasUsed} Units ({b.gasFeeGwei || 18.5} Gwei)</span>
                  <span>IPFS CID: {b.ipfsCID || 'Qm...'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Revocation Confirmation Modal */}
        {selectedCertToRevoke && (
          <Modal
            isOpen={!!selectedCertToRevoke}
            onClose={() => setSelectedCertToRevoke(null)}
            title="Execute Blockchain Certificate Revocation"
          >
            <form onSubmit={handleExecuteRevocation} className="space-y-4">
              <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs space-y-1 text-red-800">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertTriangle className="w-4 h-4 text-red-600" />
                  Warning: Immutable On-Chain Action
                </div>
                <p className="text-[11px] leading-relaxed">
                  Revoking Certificate #{selectedCertToRevoke.certificateNumber} ({selectedCertToRevoke.studentName}) will update its validity on the smart contract ledger. Any future verification scans will return as REVOKED.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Official Revocation Reason
                </label>
                <textarea
                  rows={3}
                  required
                  value={revocationReason}
                  onChange={(e) => setRevocationReason(e.target.value)}
                  placeholder="State the administrative reason for certificate revocation..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-red-500 text-xs text-slate-900 bg-white"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedCertToRevoke(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={revoking}
                  className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 shadow-sm"
                >
                  {revoking ? 'Executing Revocation on Ledger...' : 'Confirm Revocation'}
                </button>
              </div>
            </form>
          </Modal>
        )}
      </div>
    </div>
  );
}
