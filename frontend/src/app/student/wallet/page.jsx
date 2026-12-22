'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '../../../context/AuthContext';
import Sidebar from '../../../components/common/Sidebar';
import StatusBadge from '../../../components/common/StatusBadge';
import Modal from '../../../components/common/Modal';
import api from '../../../lib/api';
import {
  Award,
  Download,
  Share2,
  Eye,
  ShieldCheck,
  CheckCircle2,
  Copy,
  ExternalLink,
  QrCode,
  FileText,
  Calendar,
  Layers,
  ArrowLeft,
  Cpu
} from 'lucide-react';

export default function DigitalWalletPage() {
  const { user, isAuthenticated } = useAuth();
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCert, setSelectedCert] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const fetchCertificates = async () => {
    try {
      setLoading(true);
      const res = await api.get('/certificates');
      if (res.success) {
        setCertificates(res.certificates || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchCertificates();
    }
  }, [isAuthenticated]);

  const copyVerificationLink = (certNumber) => {
    const url = `${window.location.origin}/verify?certId=${certNumber}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-slate-50">
      <Sidebar />

      <div className="flex-1 p-4 sm:p-8 max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Link href="/student" className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1">
                <ArrowLeft className="w-3.5 h-3.5" /> Dashboard
              </Link>
              <span className="text-slate-300">/</span>
              <span className="text-xs font-semibold text-slate-500">Digital Wallet</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Digital Credential Wallet
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Your secure, decentralized vault of tamper-proof academic degrees, sealed with SHA-256 smart contracts.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-xs font-bold text-blue-700">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              {certificates.length} Official Document{certificates.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>

        {/* Certificates Grid */}
        <div id="digital-wallet-section">
          {loading ? (
            <div className="p-12 text-center text-xs text-slate-500">Loading certificate vault...</div>
          ) : certificates.length === 0 ? (
            <div className="p-16 text-center bg-white rounded-2xl border border-slate-200 shadow-sm max-w-xl mx-auto space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto border border-blue-100">
                <Award className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Digital Wallet is Empty</h3>
              <p className="text-xs text-slate-500 leading-relaxed max-w-md mx-auto">
                No graduation certificates have been issued to this profile yet. Upon successful course completion and administrative graduation approval, your cryptographically signed PDF will be minted here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {certificates.map((cert) => (
                <div
                  key={cert.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md transition-all duration-300"
                >
                  {/* Top Card Banner */}
                  <div className="bg-gradient-to-r from-blue-50/90 via-indigo-50/70 to-sky-50 p-6 text-slate-900 border-b border-blue-100 relative">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-[10px] font-mono font-bold tracking-widest text-blue-800 bg-blue-100/90 px-2.5 py-1 rounded-full border border-blue-300 uppercase">
                          {cert.certificateNumber}
                        </span>
                        <h3 className="text-lg font-bold text-slate-900 mt-2 leading-tight">
                          {cert.degree}
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5 font-medium">
                          {cert.major} • Conferred on {cert.graduationDate}
                        </p>
                      </div>

                      <div className="p-2 bg-blue-100/70 rounded-xl border border-blue-200 shadow-2xs">
                        <Award className="w-6 h-6 text-blue-700" />
                      </div>
                    </div>
                  </div>

                  {/* Body Info */}
                  <div className="p-6 space-y-4 flex-1">
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="p-3 bg-slate-50 rounded-xl">
                        <span className="text-[10px] font-semibold text-slate-500 block mb-0.5">Recipient</span>
                        <span className="font-bold text-slate-900">{cert.studentName}</span>
                      </div>
                      <div className="p-3 bg-slate-50 rounded-xl">
                        <span className="text-[10px] font-semibold text-slate-500 block mb-0.5">Cumulative GPA</span>
                        <span className="font-bold text-blue-700">{cert.cgpa} / 4.00</span>
                      </div>
                    </div>

                    {/* Cryptographic Ledger Summary */}
                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-700 flex items-center gap-1.5">
                          <Cpu className="w-3.5 h-3.5 text-blue-600" />
                          Blockchain Proof
                        </span>
                        <StatusBadge status={cert.isRevoked ? 'REVOKED' : 'AUTHENTIC'} size="small" />
                      </div>

                      <div className="font-mono text-[11px] text-slate-500 truncate">
                        SHA-256: {cert.sha256Hash}
                      </div>

                      <div className="font-mono text-[11px] text-slate-500 truncate">
                        Block #{cert.blockNumber || 1} • Tx: {cert.blockchainTxHash}
                      </div>
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      onClick={() => setSelectedCert(cert)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5 text-blue-600" />
                      Inspect Proof
                    </button>

                    <button
                      onClick={() => copyVerificationLink(cert.certificateNumber)}
                      className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 transition-colors"
                      title="Copy Public Verification Link"
                    >
                      {copiedLink ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
                    </button>

                    <a
                      href={api.url(`/certificates/${cert.id}/pdf`)}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download PDF
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Certificate Inspection Modal */}
        {selectedCert && (
          <Modal
            isOpen={!!selectedCert}
            onClose={() => setSelectedCert(null)}
            title="Cryptographic Certificate Inspection"
            maxWidth="max-w-2xl"
          >
            <div className="space-y-6">
              <div className="p-4 bg-gradient-to-r from-blue-50 via-sky-50/50 to-indigo-50/60 rounded-2xl border border-blue-200 text-slate-900 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-blue-800 font-bold bg-blue-100/80 px-2.5 py-0.5 rounded-full border border-blue-200">
                    {selectedCert.certificateNumber}
                  </span>
                  <StatusBadge status={selectedCert.isRevoked ? 'REVOKED' : 'AUTHENTIC'} />
                </div>
                <h3 className="text-xl font-bold text-slate-900">{selectedCert.degree}</h3>
                <p className="text-xs text-slate-600 font-medium">Conferred upon {selectedCert.studentName}</p>
              </div>

              {/* Technical Audit Proofs */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  On-Chain Verification Records
                </h4>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2 font-mono">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">SHA-256 Cryptographic Hash:</span>
                    <span className="text-slate-900 break-all font-semibold">{selectedCert.sha256Hash}</span>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Transaction Hash (Sepolia):</span>
                    <span className="text-blue-700 break-all font-semibold">{selectedCert.blockchainTxHash}</span>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">IPFS Content Identifier (CID):</span>
                    <span className="text-slate-900 break-all font-semibold">{selectedCert.ipfsCID}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedCert(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Close
                </button>
                <a
                  href={api.url(`/certificates/${selectedCert.id}/pdf`)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-sm"
                >
                  <Download className="w-4 h-4" />
                  Download Official PDF
                </a>
              </div>
            </div>
          </Modal>
        )}
      </div>
    </div>
  );
}
