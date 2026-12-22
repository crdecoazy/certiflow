'use client';
import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Logo from '../../components/common/Logo';
import StatusBadge from '../../components/common/StatusBadge';
import api from '../../lib/api';
import confetti from 'canvas-confetti';
import {
  ShieldCheck,
  QrCode,
  FileCheck,
  Search,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Camera,
  Cpu,
  ArrowRight,
  RefreshCw,
  ExternalLink,
  Download,
  Lock
} from 'lucide-react';

function PublicVerifierContent() {
  const searchParams = useSearchParams();
  const urlCertId = searchParams.get('certId');

  const [mode, setMode] = useState('pdf'); // 'pdf' | 'qr' | 'search'
  const [certInput, setCertInput] = useState(urlCertId || '');
  const [loading, setLoading] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);
  const [error, setError] = useState('');

  // QR Scanner State
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const scannerRef = useRef(null);

  // Auto-verify if certId in URL
  useEffect(() => {
    if (urlCertId) {
      verifyById(urlCertId);
    }
  }, [urlCertId]);

  const triggerConfetti = () => {
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch (e) {}
  };

  // Verify by ID
  const verifyById = async (idToVerify) => {
    const target = idToVerify || certInput;
    if (!target) return;

    setLoading(true);
    setError('');
    setVerificationResult(null);

    try {
      const res = await api.get(`/verifier/${encodeURIComponent(target.trim())}`);
      setVerificationResult(res);
      if (res.valid) {
        triggerConfetti();
      }
    } catch (err) {
      setError(err.message || 'Verification failed. Document not found.');
    } finally {
      setLoading(false);
    }
  };

  // Verify by Uploaded PDF File
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setLoading(true);
    setError('');
    setVerificationResult(null);

    try {
      const formData = new FormData();
      formData.append('document', file);

      const res = await api.post('/verifier/verify-file', formData);
      setVerificationResult(res);
      if (res.valid) {
        triggerConfetti();
      }
    } catch (err) {
      setError(err.message || 'Verification query failed for uploaded document');
    } finally {
      setLoading(false);
    }
  };

  // Start Camera QR Scanner
  const startCameraScanner = async () => {
    setIsCameraActive(true);
    setCameraError('');

    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const html5QrCode = new Html5Qrcode('qr-reader-container');
      scannerRef.current = html5QrCode;

      await html5QrCode.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 }
        },
        (decodedText) => {
          html5QrCode.stop().then(() => {
            setIsCameraActive(false);
            handleQrScanned(decodedText);
          }).catch(() => {
            setIsCameraActive(false);
            handleQrScanned(decodedText);
          });
        },
        () => {}
      );
    } catch (err) {
      setCameraError('Camera access unavailable or permission denied. Please upload QR image or PDF.');
      setIsCameraActive(false);
    }
  };

  const stopCameraScanner = () => {
    if (scannerRef.current) {
      try {
        scannerRef.current.stop();
      } catch (e) {}
      scannerRef.current = null;
    }
    setIsCameraActive(false);
  };

  // Handle QR Scanned payload
  const handleQrScanned = async (payload) => {
    setLoading(true);
    setError('');
    setVerificationResult(null);

    try {
      const res = await api.post('/verifier/verify-qr', { qrPayload: payload });
      setVerificationResult(res);
      if (res.valid) {
        triggerConfetti();
      }
    } catch (err) {
      setError(err.message || 'Failed to verify QR payload');
    } finally {
      setLoading(false);
    }
  };

  // Handle QR image file upload
  const handleQrImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setLoading(true);
    setError('');
    setVerificationResult(null);

    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const html5QrCode = new Html5Qrcode('qr-reader-container-hidden');
      const decodedText = await html5QrCode.scanFile(file, true);
      await handleQrScanned(decodedText);
    } catch (err) {
      setError('Could not detect a valid QR code in the uploaded image.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-16">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-blue-50/90 via-indigo-50/60 to-sky-50 text-slate-900 py-12 px-4 sm:px-6 lg:px-8 border-b border-blue-100">
        <div className="max-w-4xl mx-auto text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 border border-blue-300 text-blue-800 text-xs font-semibold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-blue-600" />
            Public Academic Credential Verifier
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
            Verify College Degree Authenticity
          </h1>

          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Zero-knowledge cryptographic verification for employers and institutions. Validates SHA-256 digital seals against the immutable blockchain smart contract ledger.
          </p>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 -mt-6 space-y-8">
        {/* Verification Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl space-y-6">
          {/* Mode Selector Tabs */}
          <div id="verifier-tabs" className="flex p-1 bg-slate-100 rounded-2xl">
            <button
              id="verifier-tab-pdf"
              onClick={() => { setMode('pdf'); stopCameraScanner(); }}
              className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                mode === 'pdf'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileCheck className="w-4 h-4" />
              Upload PDF Certificate
            </button>

            <button
              id="verifier-tab-qr"
              onClick={() => { setMode('qr'); }}
              className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                mode === 'qr'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <QrCode className="w-4 h-4" />
              Scan QR Code
            </button>

            <button
              onClick={() => { setMode('search'); stopCameraScanner(); }}
              className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                mode === 'search'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Search className="w-4 h-4" />
              Certificate ID
            </button>
          </div>

          {/* TAB 1: PDF DRAG & DROP VALIDATION */}
          {mode === 'pdf' && (
            <div className="space-y-4">
              <div className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-2xl p-10 text-center bg-slate-50/50 transition-colors">
                <input
                  type="file"
                  id="pdf-verify-input"
                  accept="application/pdf"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <label htmlFor="pdf-verify-input" className="cursor-pointer space-y-3 block">
                  <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto border border-blue-100">
                    <UploadCloud className="w-7 h-7" />
                  </div>
                  <div>
                    <span className="text-sm font-bold text-blue-600 hover:underline">Click to upload certificate PDF</span>
                    <span className="text-sm text-slate-500"> or drag & drop</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    System computes SHA-256 hash in real time and matches against the blockchain smart contract
                  </p>
                </label>
              </div>
            </div>
          )}

          {/* TAB 2: QR SCANNER */}
          {mode === 'qr' && (
            <div className="space-y-6">
              <div className="text-center space-y-4">
                {cameraError && (
                  <div className="p-3.5 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs font-semibold">
                    {cameraError}
                  </div>
                )}

                {!isCameraActive ? (
                  <div className="p-8 border-2 border-dashed border-slate-300 rounded-2xl bg-slate-50/50 flex flex-col items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
                      <Camera className="w-7 h-7" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Scan Embedded Certificate QR Code</h4>
                      <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                        Authenticate via smartphone camera, webcam, or upload a photo of the QR code.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                      <button
                        onClick={startCameraScanner}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-500/20"
                      >
                        <Camera className="w-4 h-4" />
                        Start Live Camera
                      </button>

                      <input
                        type="file"
                        id="qr-image-input"
                        accept="image/*"
                        onChange={handleQrImageUpload}
                        className="hidden"
                      />
                      <label
                        htmlFor="qr-image-input"
                        className="cursor-pointer flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50"
                      >
                        <UploadCloud className="w-4 h-4 text-blue-600" />
                        Upload QR Image
                      </label>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div id="qr-reader-container" className="max-w-sm mx-auto overflow-hidden rounded-2xl border border-blue-500" />
                    <button
                      onClick={stopCameraScanner}
                      className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200"
                    >
                      Cancel Camera Scan
                    </button>
                  </div>
                )}

                <div id="qr-reader-container-hidden" className="hidden" />
              </div>
            </div>
          )}

          {/* TAB 3: CERTIFICATE ID SEARCH */}
          {mode === 'search' && (
            <form
              onSubmit={(e) => { e.preventDefault(); verifyById(); }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Unique Certificate Identifier
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={certInput}
                    onChange={(e) => setCertInput(e.target.value)}
                    placeholder="e.g. CERT-2026-9041"
                    className="flex-1 px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs font-mono text-slate-900 bg-white"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-6 py-3 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-500/20 disabled:opacity-50"
                  >
                    Verify ID
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* LOADING SPINNER */}
          {loading && (
            <div className="py-8 text-center space-y-3">
              <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs font-bold text-slate-700">Querying Blockchain Ledger & Computing SHA-256 Hash...</p>
            </div>
          )}

          {/* ERROR ALERT */}
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-3 text-red-800 text-xs">
              <XCircle className="w-5 h-5 flex-shrink-0 text-red-600" />
              <div>
                <strong className="block font-bold">Verification Failed</strong>
                <span>{error}</span>
              </div>
            </div>
          )}

          {/* VERIFICATION RESULT PROOF CARD */}
          {verificationResult && (
            <div className="space-y-6 pt-4 border-t border-slate-100 animate-fade-in">
              {/* Status Banner */}
              <div className={`p-6 rounded-2xl border shadow-md ${
                verificationResult.valid
                  ? 'bg-gradient-to-r from-blue-50/90 via-sky-50/60 to-indigo-50/70 border-blue-300 text-slate-900'
                  : verificationResult.status === 'REVOKED'
                  ? 'bg-gradient-to-r from-red-50 to-rose-100 border-red-300 text-red-950'
                  : 'bg-gradient-to-r from-slate-100 to-slate-200 border-slate-300 text-slate-900'
              }`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border shadow-md ${
                      verificationResult.valid
                        ? 'bg-blue-600 border-blue-400 text-white'
                        : verificationResult.status === 'REVOKED'
                        ? 'bg-red-600 border-red-400 text-white'
                        : 'bg-slate-700 border-slate-600 text-white'
                    }`}>
                      {verificationResult.valid ? (
                        <CheckCircle2 className="w-8 h-8" />
                      ) : (
                        <AlertTriangle className="w-8 h-8" />
                      )}
                    </div>

                    <div>
                      <span className="text-[10px] uppercase tracking-widest font-bold text-blue-700 block mb-0.5">
                        Verification Status
                      </span>
                      <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
                        {verificationResult.valid
                          ? 'AUTHENTIC & DIGITALLY VERIFIED'
                          : verificationResult.status === 'REVOKED'
                          ? 'OFFICIALLY REVOKED CREDENTIAL'
                          : 'FORGED / UNREGISTERED HASH'}
                      </h3>
                    </div>
                  </div>

                  <StatusBadge status={verificationResult.status || (verificationResult.valid ? 'AUTHENTIC' : 'FORGED_OR_UNREGISTERED')} />
                </div>

                <p className="text-xs text-slate-600 mt-4 leading-relaxed font-medium">
                  {verificationResult.message}
                </p>
              </div>

              {/* Verified Certificate Metadata */}
              {verificationResult.certificate && (
                <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Conferred Academic Credentials
                    </h4>
                    <span className="text-xs font-mono font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded">
                      {verificationResult.certificate.certificateNumber}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="p-3 bg-white rounded-xl border border-slate-200">
                      <span className="text-slate-400 text-[10px] uppercase font-bold block mb-0.5">Candidate Name:</span>
                      <span className="font-bold text-slate-900 text-sm">{verificationResult.certificate.studentName}</span>
                    </div>

                    <div className="p-3 bg-white rounded-xl border border-slate-200">
                      <span className="text-slate-400 text-[10px] uppercase font-bold block mb-0.5">Conferred Degree:</span>
                      <span className="font-bold text-slate-900 text-sm">{verificationResult.certificate.degree}</span>
                    </div>

                    <div className="p-3 bg-white rounded-xl border border-slate-200">
                      <span className="text-slate-400 text-[10px] uppercase font-bold block mb-0.5">Major / Department:</span>
                      <span className="font-bold text-slate-800">{verificationResult.certificate.major}</span>
                    </div>

                    <div className="p-3 bg-white rounded-xl border border-slate-200">
                      <span className="text-slate-400 text-[10px] uppercase font-bold block mb-0.5">Graduation Date:</span>
                      <span className="font-bold text-slate-800">{verificationResult.certificate.graduationDate}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Cryptographic Audit Trail */}
              <div className="p-5 bg-slate-50 text-slate-900 rounded-2xl border border-slate-200 space-y-3 font-mono text-xs">
                <div className="flex items-center gap-2 text-blue-700 font-bold">
                  <Cpu className="w-4 h-4 text-blue-600" />
                  On-Chain Cryptographic Proofs
                </div>

                <div className="space-y-2 text-[11px]">
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase font-semibold">Calculated SHA-256 Hash:</span>
                    <span className="text-blue-700 break-all font-semibold">
                      {verificationResult.sha256Hash || verificationResult.certificate?.sha256Hash}
                    </span>
                  </div>

                  {verificationResult.certificate?.blockchainTxHash && (
                    <div>
                      <span className="text-slate-500 block text-[10px] uppercase font-semibold">Blockchain Transaction Hash (Ethereum):</span>
                      <span className="text-slate-800 break-all">
                        {verificationResult.certificate.blockchainTxHash}
                      </span>
                    </div>
                  )}

                  {verificationResult.certificate?.ipfsCID && (
                    <div>
                      <span className="text-slate-500 block text-[10px] uppercase font-semibold">IPFS Content Identifier:</span>
                      <span className="text-slate-800 break-all">
                        {verificationResult.certificate.ipfsCID}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Informative Security Guarantee */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-start gap-3">
            <Lock className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div>
              <strong className="block text-slate-900 font-bold">Zero Fraud Tolerance</strong>
              <span className="text-slate-500 text-[11px]">Any altered byte changes the SHA-256 hash completely.</span>
            </div>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-start gap-3">
            <Cpu className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div>
              <strong className="block text-slate-900 font-bold">Smart Contract Ledger</strong>
              <span className="text-slate-500 text-[11px]">Decentralized state verification with gas audit metrics.</span>
            </div>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div>
              <strong className="block text-slate-900 font-bold">No Account Required</strong>
              <span className="text-slate-500 text-[11px]">Publicly accessible for background check agencies.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PublicVerifierPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <PublicVerifierContent />
    </Suspense>
  );
}
