'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '../../../context/AuthContext';
import Sidebar from '../../../components/common/Sidebar';
import StatusBadge from '../../../components/common/StatusBadge';
import SignaturePad from '../../../components/common/SignaturePad';
import api from '../../../lib/api';
import {
  Award,
  UploadCloud,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Sparkles,
  Link2,
  FileText,
  UserCheck,
  Palette,
  Settings2,
  Eye,
  Save,
  RotateCcw,
  Check
} from 'lucide-react';

const DEFAULT_TEMPLATE_DATA = {
  institutionName: 'SMART INSTITUTE OF TECHNOLOGY & SCIENCE',
  institutionSubtitle: 'OFFICIAL BLOCKCHAIN-VERIFIED ACADEMIC CREDENTIAL',
  certificateTitle: 'CERTIFICATE OF GRADUATION',
  certifyText: 'THIS IS TO OFFICIALLY CERTIFY THAT',
  completionText: 'has successfully completed the prescribed curriculum and fulfilled all requirements for the degree of',
  conferredText: 'Conferred on {date} with all rights, honors, and privileges thereunto appertaining.',
  issuerDivision: 'Office of the University Registrar & Blockchain Credentialing Division',
  signatory1Name: 'Dr. Eleanor Vance, Ph.D.',
  signatory1Title: 'Dean of Academic Affairs',
  signatory1Signature: null,
  signatory2Name: 'Marcus Thorne, Ed.D.',
  signatory2Title: 'University Registrar',
  signatory2Signature: null,
  showSignatures: true
};

export default function CertificateIssuancePage() {
  const { user, isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('template'); // 'template' | 'single' | 'batch'
  const [students, setStudents] = useState([]);
  const [issuedCerts, setIssuedCerts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Template Customization State
  const [templateForm, setTemplateForm] = useState(DEFAULT_TEMPLATE_DATA);
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);
  const [templateSavedMsg, setTemplateSavedMsg] = useState(false);
  const [isPreviewDownloading, setIsPreviewDownloading] = useState(false);

  // Single Issuance State
  const [singleForm, setSingleForm] = useState({
    studentId: '',
    degree: 'Bachelor of Science in Computer Science',
    major: 'Computer Science & Engineering',
    graduationDate: new Date().toISOString().split('T')[0],
    cgpa: '3.90',
    institution: ''
  });
  const [isMintingSingle, setIsMintingSingle] = useState(false);
  const [singleSuccess, setSingleSuccess] = useState(null);

  // Batch CSV State
  const [csvFile, setCsvFile] = useState(null);
  const [csvPreview, setCsvPreview] = useState([]);
  const [isProcessingBatch, setIsProcessingBatch] = useState(false);
  const [batchResult, setBatchResult] = useState(null);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [stuRes, certRes, tplRes] = await Promise.all([
        api.get('/students'),
        api.get('/certificates'),
        api.get('/certificates/template')
      ]);
      if (stuRes.success) setStudents(stuRes.students || []);
      if (certRes.success) setIssuedCerts(certRes.certificates || []);
      if (tplRes.success && tplRes.template) {
        setTemplateForm({
          ...DEFAULT_TEMPLATE_DATA,
          ...tplRes.template
        });
        setSingleForm(prev => ({
          ...prev,
          institution: tplRes.template.institutionName || prev.institution
        }));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchInitialData();
    }
  }, [isAuthenticated]);

  // Handle Save Template Settings
  const handleSaveTemplate = async (e) => {
    if (e) e.preventDefault();
    setIsSavingTemplate(true);
    setTemplateSavedMsg(false);

    try {
      const res = await api.put('/certificates/template', templateForm);
      if (res.success) {
        setTemplateSavedMsg(true);
        setTimeout(() => setTemplateSavedMsg(false), 4000);
      }
    } catch (err) {
      alert(err.message || 'Failed to save template settings');
    } finally {
      setIsSavingTemplate(false);
    }
  };

  // Download Live PDF Test Preview
  const handleDownloadPreviewPDF = async () => {
    setIsPreviewDownloading(true);
    try {
      const blob = await api.post('/certificates/template/preview-pdf', {
          ...templateForm,
          sampleStudent: 'Alexander Vance',
          sampleDegree: 'Bachelor of Science in Computer Science',
          sampleMajor: 'Distributed Systems & Software Engineering'
        }, { responseType: 'blob' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `CertiFlow_Template_Preview_${Date.now()}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      alert(err.message || 'Failed to download PDF preview');
    } finally {
      setIsPreviewDownloading(false);
    }
  };

  // Handle Single Mint
  const handleSingleMint = async (e) => {
    e.preventDefault();
    if (!singleForm.studentId) {
      alert('Please select a student');
      return;
    }

    setIsMintingSingle(true);
    setSingleSuccess(null);

    try {
      const res = await api.post('/certificates', {
        ...singleForm,
        institution: templateForm.institutionName
      });
      if (res.success) {
        setSingleSuccess(res);
        fetchInitialData();
      }
    } catch (err) {
      alert(err.message || 'Failed to mint certificate');
    } finally {
      setIsMintingSingle(false);
    }
  };

  // Handle CSV File Selection
  const handleCsvChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setCsvFile(file);
    setBatchResult(null);

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target.result;
      const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
      if (lines.length > 1) {
        const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
        const parsedRows = [];
        for (let i = 1; i < lines.length; i++) {
          const values = lines[i].split(',').map(v => v.trim());
          if (values.length >= 2) {
            const row = {};
            headers.forEach((h, idx) => { row[h] = values[idx] || ''; });
            parsedRows.push(row);
          }
        }
        setCsvPreview(parsedRows);
      }
    };
    reader.readAsText(file);
  };

  // Submit CSV Batch to Backend
  const handleProcessBatch = async () => {
    if (!csvFile && csvPreview.length === 0) return;

    setIsProcessingBatch(true);
    setBatchResult(null);

    try {
      const formData = new FormData();
      if (csvFile) {
        formData.append('file', csvFile);
      }

      const res = await api.post('/certificates/batch', formData);
      if (res.success) {
        setBatchResult(res);
        setCsvFile(null);
        setCsvPreview([]);
        fetchInitialData();
      }
    } catch (err) {
      alert(err.message || 'Batch issuance failed');
    } finally {
      setIsProcessingBatch(false);
    }
  };

  // Download Sample CSV helper
  const downloadSampleCsv = () => {
    const csvContent = 'data:text/csv;charset=utf-8,' +
      'studentname,email,studentid,degree,major,cgpa,graduationdate\n' +
      'Eleanor Vance,eleanor.v@university.edu,STU-2026-9101,Bachelor of Science in Computer Science,Computer Science,3.95,2026-06-15\n' +
      'Liam Gallagher,liam.g@university.edu,STU-2026-9102,Bachelor of Science in Data Science,Data Engineering,3.88,2026-06-15\n' +
      'Sophia Patel,sophia.p@university.edu,STU-2026-9103,Bachelor of Science in Cyber Defense,Cybersecurity,3.92,2026-06-15\n';
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'certiflow_batch_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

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
              <span className="text-xs font-semibold text-slate-500">Credential Issuance & Studio</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Certificate Studio & Issuance
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Customize institution branding, Dean / Registrar signatory titles, and e-signatures, then mint blockchain-anchored vector credentials.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={downloadSampleCsv}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 shadow-sm"
            >
              <Download className="w-4 h-4 text-blue-600" />
              Sample CSV
            </button>
          </div>
        </div>

        {/* Tab Selector */}
        <div className="flex p-1 bg-slate-200/80 rounded-2xl max-w-xl">
          <button
            onClick={() => setActiveTab('template')}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'template'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Palette className="w-4 h-4" />
            Template & E-Signatures
          </button>

          <button
            onClick={() => setActiveTab('single')}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'single'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Award className="w-4 h-4" />
            Single Issuance
          </button>

          <button
            onClick={() => setActiveTab('batch')}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'batch'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            Batch CSV
          </button>
        </div>

        {/* ========================================================================= */}
        {/* TAB 1: CERTIFICATE TEMPLATE & E-SIGNATURES STUDIO */}
        {/* ========================================================================= */}
        {activeTab === 'template' && (
          <div className="space-y-6">
            {templateSavedMsg && (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between text-xs text-emerald-800 font-bold shadow-xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Certificate Template & E-Signature Settings successfully saved! Newly generated certificates will use these credentials.
                </div>
                <button onClick={() => setTemplateSavedMsg(false)} className="text-emerald-600 hover:underline">
                  Dismiss
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left Column: Form Controls */}
              <div className="lg:col-span-6 space-y-6">
                <form onSubmit={handleSaveTemplate} className="space-y-6">
                  {/* Institutional Identity */}
                  <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
                    <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                      <Settings2 className="w-4 h-4 text-blue-600" />
                      <h3 className="text-sm font-bold text-slate-900">Institution & Header Branding</h3>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Institution / University Name
                      </label>
                      <input
                        type="text"
                        required
                        value={templateForm.institutionName}
                        onChange={(e) => setTemplateForm({ ...templateForm, institutionName: e.target.value })}
                        placeholder="e.g. SMART INSTITUTE OF TECHNOLOGY & SCIENCE"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Header Tagline / Subtitle
                      </label>
                      <input
                        type="text"
                        value={templateForm.institutionSubtitle}
                        onChange={(e) => setTemplateForm({ ...templateForm, institutionSubtitle: e.target.value })}
                        placeholder="e.g. OFFICIAL BLOCKCHAIN-VERIFIED ACADEMIC CREDENTIAL"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Certificate Main Title
                        </label>
                        <input
                          type="text"
                          value={templateForm.certificateTitle}
                          onChange={(e) => setTemplateForm({ ...templateForm, certificateTitle: e.target.value })}
                          placeholder="e.g. CERTIFICATE OF GRADUATION"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Certify Prefix Text
                        </label>
                        <input
                          type="text"
                          value={templateForm.certifyText}
                          onChange={(e) => setTemplateForm({ ...templateForm, certifyText: e.target.value })}
                          placeholder="e.g. THIS IS TO OFFICIALLY CERTIFY THAT"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Issuing Authority / Division
                      </label>
                      <input
                        type="text"
                        value={templateForm.issuerDivision}
                        onChange={(e) => setTemplateForm({ ...templateForm, issuerDivision: e.target.value })}
                        placeholder="e.g. Office of the University Registrar & Credentialing Division"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                      />
                    </div>
                  </div>

                  {/* Signatory 1: Dean / Principal */}
                  <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <Award className="w-4 h-4 text-blue-600" />
                        <h3 className="text-sm font-bold text-slate-900">Signatory 1: Dean / Principal</h3>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Signatory 1 Full Name
                        </label>
                        <input
                          type="text"
                          required
                          value={templateForm.signatory1Name}
                          onChange={(e) => setTemplateForm({ ...templateForm, signatory1Name: e.target.value })}
                          placeholder="e.g. Dr. Eleanor Vance, Ph.D."
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Signatory 1 Title / Designation
                        </label>
                        <input
                          type="text"
                          required
                          value={templateForm.signatory1Title}
                          onChange={(e) => setTemplateForm({ ...templateForm, signatory1Title: e.target.value })}
                          placeholder="e.g. Dean of Academic Affairs"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                        />
                      </div>
                    </div>

                    {/* Signature Pad */}
                    <SignaturePad
                      signatoryTitle="Dean / Principal"
                      defaultName={templateForm.signatory1Name}
                      value={templateForm.signatory1Signature}
                      onChange={(dataUrl) => setTemplateForm({ ...templateForm, signatory1Signature: dataUrl })}
                    />
                  </div>

                  {/* Signatory 2: Registrar / Controller */}
                  <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <Award className="w-4 h-4 text-blue-600" />
                        <h3 className="text-sm font-bold text-slate-900">Signatory 2: Registrar / Official</h3>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Signatory 2 Full Name
                        </label>
                        <input
                          type="text"
                          required
                          value={templateForm.signatory2Name}
                          onChange={(e) => setTemplateForm({ ...templateForm, signatory2Name: e.target.value })}
                          placeholder="e.g. Marcus Thorne, Ed.D."
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Signatory 2 Title / Designation
                        </label>
                        <input
                          type="text"
                          required
                          value={templateForm.signatory2Title}
                          onChange={(e) => setTemplateForm({ ...templateForm, signatory2Title: e.target.value })}
                          placeholder="e.g. University Registrar"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                        />
                      </div>
                    </div>

                    {/* Signature Pad */}
                    <SignaturePad
                      signatoryTitle="Registrar / Official"
                      defaultName={templateForm.signatory2Name}
                      value={templateForm.signatory2Signature}
                      onChange={(dataUrl) => setTemplateForm({ ...templateForm, signatory2Signature: dataUrl })}
                    />
                  </div>

                  {/* E-Signature Display Toggle */}
                  <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-slate-900">Enable E-Signatures on Certificates</div>
                      <div className="text-[11px] text-slate-500">
                        When enabled, the embedded digital signatures will be rendered on generated diplomas.
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={templateForm.showSignatures}
                        onChange={(e) => setTemplateForm({ ...templateForm, showSignatures: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={isSavingTemplate}
                      className="flex-1 py-3 px-4 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-500/20 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
                    >
                      <Save className="w-4 h-4" />
                      {isSavingTemplate ? 'Saving Template...' : 'Save Template Settings'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setTemplateForm(DEFAULT_TEMPLATE_DATA)}
                      className="py-3 px-4 rounded-xl text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 shadow-xs flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-4 h-4" /> Reset
                    </button>
                  </div>
                </form>
              </div>

              {/* Right Column: Live Interactive Certificate Preview */}
              <div className="lg:col-span-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-blue-600" />
                    <h3 className="text-sm font-bold text-slate-900">Live Certificate Preview</h3>
                  </div>

                  <button
                    type="button"
                    onClick={handleDownloadPreviewPDF}
                    disabled={isPreviewDownloading}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-all"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {isPreviewDownloading ? 'Generating PDF...' : 'Download Test PDF'}
                  </button>
                </div>

                {/* Certificate Canvas Mockup */}
                <div className="relative bg-[#FAFAFA] rounded-2xl p-6 sm:p-8 border-4 border-[#0F172A] shadow-xl overflow-hidden text-center select-none font-sans">
                  {/* Inner Blue Border */}
                  <div className="absolute inset-2 border-2 border-blue-600 pointer-events-none rounded-xl" />

                  {/* Corner Accents */}
                  <div className="absolute top-2 left-2 w-4 h-4 bg-blue-700 pointer-events-none" />
                  <div className="absolute top-2 right-2 w-4 h-4 bg-blue-700 pointer-events-none" />
                  <div className="absolute bottom-2 left-2 w-4 h-4 bg-blue-700 pointer-events-none" />
                  <div className="absolute bottom-2 right-2 w-4 h-4 bg-blue-700 pointer-events-none" />

                  {/* Institution Header */}
                  <div className="space-y-1 mt-2">
                    <h2 className="text-xs sm:text-sm font-extrabold text-[#0F172A] tracking-wider uppercase">
                      {templateForm.institutionName || 'INSTITUTION NAME'}
                    </h2>
                    <p className="text-[9px] sm:text-[10px] text-slate-500 font-semibold tracking-wider uppercase">
                      {templateForm.institutionSubtitle || 'OFFICIAL BLOCKCHAIN-VERIFIED ACADEMIC CREDENTIAL'}
                    </p>
                    <div className="w-32 h-0.5 bg-blue-600 mx-auto mt-2" />
                  </div>

                  {/* Main Title */}
                  <div className="my-5">
                    <h1 className="text-base sm:text-xl font-extrabold text-blue-700 tracking-wide uppercase">
                      {templateForm.certificateTitle || 'CERTIFICATE OF GRADUATION'}
                    </h1>
                    <p className="text-[10px] text-slate-500 mt-2 font-medium tracking-wide">
                      {templateForm.certifyText || 'THIS IS TO OFFICIALLY CERTIFY THAT'}
                    </p>
                  </div>

                  {/* Candidate Name */}
                  <div className="my-3">
                    <div className="text-lg sm:text-2xl font-extrabold text-slate-900 underline decoration-slate-300 decoration-1 underline-offset-8">
                      Alexander Vance
                    </div>
                  </div>

                  {/* Completion Phrasing */}
                  <div className="my-4 space-y-1">
                    <p className="text-[10px] sm:text-[11px] text-slate-600 max-w-md mx-auto">
                      {templateForm.completionText || 'has successfully completed the prescribed curriculum and fulfilled all requirements for the degree of'}
                    </p>
                    <h3 className="text-xs sm:text-sm font-extrabold text-blue-700 uppercase">
                      BACHELOR OF SCIENCE IN COMPUTER SCIENCE
                    </h3>
                    <p className="text-[10px] italic text-slate-600 font-medium">
                      Major in Computer Science & Engineering | Cumulative GPA: 3.95 / 4.00
                    </p>
                    <p className="text-[9px] text-slate-500 mt-2">
                      Conferred on September 9, 2026 with all rights, honors, and privileges thereunto appertaining.
                    </p>
                  </div>

                  {/* Bottom Signatories & QR Code Section */}
                  <div className="mt-8 pt-4 border-t border-slate-200/60 flex items-end justify-between px-2 text-left">
                    {/* Signatory 1 (Dean) */}
                    <div className="space-y-1 max-w-[140px]">
                      {templateForm.showSignatures && templateForm.signatory1Signature ? (
                        <div className="h-9 flex items-center">
                          <img src={templateForm.signatory1Signature} alt="Dean Signature" className="max-h-8 object-contain" />
                        </div>
                      ) : (
                        <div className="h-9" />
                      )}
                      <div className="w-32 border-b border-slate-400" />
                      <div className="text-[10px] font-bold text-slate-900 leading-tight">
                        {templateForm.signatory1Name || 'Dr. Eleanor Vance, Ph.D.'}
                      </div>
                      <div className="text-[8px] text-slate-500 leading-tight">
                        {templateForm.signatory1Title || 'Dean of Academic Affairs'}
                      </div>
                    </div>

                    {/* Signatory 2 (Registrar) */}
                    <div className="space-y-1 max-w-[140px]">
                      {templateForm.showSignatures && templateForm.signatory2Signature ? (
                        <div className="h-9 flex items-center">
                          <img src={templateForm.signatory2Signature} alt="Registrar Signature" className="max-h-8 object-contain" />
                        </div>
                      ) : (
                        <div className="h-9" />
                      )}
                      <div className="w-32 border-b border-slate-400" />
                      <div className="text-[10px] font-bold text-slate-900 leading-tight">
                        {templateForm.signatory2Name || 'Marcus Thorne, Ed.D.'}
                      </div>
                      <div className="text-[8px] text-slate-500 leading-tight">
                        {templateForm.signatory2Title || 'University Registrar'}
                      </div>
                    </div>

                    {/* Mock QR Code Stamp */}
                    <div className="text-center space-y-1">
                      <div className="w-16 h-16 bg-white p-1 rounded-lg border border-slate-300 shadow-2xs mx-auto flex items-center justify-center">
                        {/* CSS QR representation */}
                        <div className="grid grid-cols-4 gap-0.5 w-12 h-12">
                          <div className="bg-slate-900 rounded-2xs" />
                          <div className="bg-slate-900 rounded-2xs" />
                          <div className="bg-white" />
                          <div className="bg-slate-900 rounded-2xs" />
                          <div className="bg-slate-900 rounded-2xs" />
                          <div className="bg-white" />
                          <div className="bg-slate-900 rounded-2xs" />
                          <div className="bg-slate-900 rounded-2xs" />
                          <div className="bg-white" />
                          <div className="bg-slate-900 rounded-2xs" />
                          <div className="bg-white" />
                          <div className="bg-slate-900 rounded-2xs" />
                          <div className="bg-slate-900 rounded-2xs" />
                          <div className="bg-slate-900 rounded-2xs" />
                          <div className="bg-slate-900 rounded-2xs" />
                          <div className="bg-slate-900 rounded-2xs" />
                        </div>
                      </div>
                      <div className="text-[7px] font-bold text-slate-800 uppercase tracking-tighter">
                        SCAN TO AUTHENTICATE
                      </div>
                    </div>
                  </div>

                  {/* Security Ledger Bar */}
                  <div className="mt-4 py-1 px-3 bg-slate-100 rounded-lg text-[7px] text-slate-500 flex justify-between">
                    <span>CERTIFICATE ID: CERT-SAMPLE-2026</span>
                    <span className="truncate">ISSUER: {templateForm.issuerDivision}</span>
                    <span className="font-bold text-blue-600">VERIFY AT CERTIFLOW.EDU</span>
                  </div>
                </div>

                <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl text-xs text-blue-900 flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <p className="text-[11px] leading-relaxed">
                    <strong>Real-Time Vector Rendering:</strong> When you issue a certificate via Single or Batch Issuance, the PDFKit engine will assemble the PDF diploma with vector typography and embed your customized institution details, dean, registrar, and e-signatures.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: SINGLE ISSUANCE TAB */}
        {/* ========================================================================= */}
        {activeTab === 'single' && (
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm max-w-2xl space-y-6">
            <div>
              <h3 className="text-base font-bold text-slate-900">Single Student Certificate Issuance</h3>
              <p className="text-xs text-slate-500 mt-1">
                Confer degree for an individual graduating student and immediately broadcast transaction to the blockchain using current template ({templateForm.institutionName}).
              </p>
            </div>

            {singleSuccess && (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-2 text-xs">
                <div className="flex items-center gap-2 text-emerald-800 font-bold">
                  <CheckCircle2 className="w-4 h-4" />
                  Certificate #{singleSuccess.certificate.certificateNumber} Minted!
                </div>
                <div className="font-mono text-[11px] text-emerald-900 truncate">
                  SHA-256: {singleSuccess.certificate.sha256Hash}
                </div>
                <div className="font-mono text-[11px] text-emerald-900 truncate">
                  Tx Hash: {singleSuccess.certificate.blockchainTxHash}
                </div>
                <a
                  href={api.url(`/certificates/${singleSuccess.certificate.id}/pdf`)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-blue-700 underline mt-1"
                >
                  Download Generated PDF →
                </a>
              </div>
            )}

            <form onSubmit={handleSingleMint} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Select Student Candidate</label>
                <select
                  required
                  value={singleForm.studentId}
                  onChange={(e) => {
                    const sel = students.find(s => s.id === e.target.value);
                    setSingleForm({
                      ...singleForm,
                      studentId: e.target.value,
                      degree: sel?.degreeProgram || singleForm.degree,
                      major: sel?.department || singleForm.major,
                      cgpa: sel?.gpa ? String(sel.gpa) : singleForm.cgpa
                    });
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                >
                  <option value="">-- Choose Student from Roster --</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.studentIdNumber}) - {s.department}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Degree Title</label>
                <input
                  type="text"
                  required
                  value={singleForm.degree}
                  onChange={(e) => setSingleForm({ ...singleForm, degree: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Major / Discipline</label>
                  <input
                    type="text"
                    required
                    value={singleForm.major}
                    onChange={(e) => setSingleForm({ ...singleForm, major: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Cumulative CGPA</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="4.00"
                    required
                    value={singleForm.cgpa}
                    onChange={(e) => setSingleForm({ ...singleForm, cgpa: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Conferred Graduation Date</label>
                <input
                  type="date"
                  required
                  value={singleForm.graduationDate}
                  onChange={(e) => setSingleForm({ ...singleForm, graduationDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={isMintingSingle}
                className="w-full py-3 px-4 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-all shadow-md shadow-blue-500/20"
              >
                {isMintingSingle ? 'Minting On-Chain & Generating PDF...' : 'Sign, Hash & Mint to Blockchain'}
              </button>
            </form>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: BATCH CSV TAB */}
        {/* ========================================================================= */}
        {activeTab === 'batch' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
              <div>
                <h3 className="text-base font-bold text-slate-900">Upload Graduation Records CSV</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Upload a standard CSV file containing student names, degrees, GPAs, and graduation dates to batch mint certificates.
                </p>
              </div>

              {/* Upload Zone */}
              <div className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-2xl p-8 text-center bg-slate-50/50 transition-colors">
                <input
                  type="file"
                  id="csv-upload-input"
                  accept=".csv"
                  onChange={handleCsvChange}
                  className="hidden"
                />
                <label htmlFor="csv-upload-input" className="cursor-pointer space-y-3 block">
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto border border-blue-100">
                    <UploadCloud className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-blue-600 hover:underline">Click to upload CSV</span>
                    <span className="text-xs text-slate-500"> or drag and drop file here</span>
                  </div>
                  <p className="text-[11px] text-slate-400">Supported format: .csv (Max 1000 records per batch)</p>
                </label>
              </div>

              {/* CSV Preview */}
              {csvPreview.length > 0 && (
                <div className="space-y-4 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">Preview Parsed Records:</span>
                      <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                        {csvPreview.length} Candidates Found
                      </span>
                    </div>

                    <button
                      onClick={handleProcessBatch}
                      disabled={isProcessingBatch}
                      className="flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-500/20 disabled:opacity-50 transition-all"
                    >
                      <Sparkles className="w-4 h-4" />
                      {isProcessingBatch ? 'Minting Certificates on Blockchain...' : 'Execute Batch Blockchain Issuance'}
                    </button>
                  </div>

                  <div className="max-h-60 overflow-y-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-500 font-bold uppercase sticky top-0 border-b border-slate-200">
                        <tr>
                          <th className="p-3">Student Name</th>
                          <th className="p-3">Email</th>
                          <th className="p-3">Degree</th>
                          <th className="p-3">CGPA</th>
                          <th className="p-3">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {csvPreview.map((row, idx) => (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="p-3 font-semibold text-slate-900">{row.studentname || row.name || 'Candidate'}</td>
                            <td className="p-3 text-slate-500">{row.email || 'N/A'}</td>
                            <td className="p-3 text-slate-800">{row.degree || 'B.S.'}</td>
                            <td className="p-3 font-bold text-blue-700">{row.cgpa || row.gpa || '3.80'}</td>
                            <td className="p-3 text-slate-500">{row.graduationdate || row.date || '2026-06-15'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Batch Success Output */}
              {batchResult && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-2">
                  <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs">
                    <CheckCircle2 className="w-4 h-4" />
                    {batchResult.message}
                  </div>
                  <p className="text-[11px] text-emerald-700">
                    All student certificates have been sealed with SHA-256 hashes on the Sepolia smart contract ledger, and PDFs are available in the repository.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Recently Minted Registry */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-900">Recently Minted Certificates ({issuedCerts.length})</h3>
            </div>
            <Link href="/admin/blockchain" className="text-xs font-bold text-blue-600 hover:underline">
              Inspect on Blockchain Explorer →
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase border-b border-slate-200">
                <tr>
                  <th className="p-3">Cert ID</th>
                  <th className="p-3">Student Recipient</th>
                  <th className="p-3">Degree</th>
                  <th className="p-3">Block # / Tx</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {issuedCerts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-4 text-center text-slate-400">
                      No certificates minted yet.
                    </td>
                  </tr>
                ) : (
                  issuedCerts.slice(0, 10).map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="p-3 font-mono font-bold text-blue-700">{c.certificateNumber}</td>
                      <td className="p-3 font-bold text-slate-900">{c.studentName}</td>
                      <td className="p-3 text-slate-700">{c.degree}</td>
                      <td className="p-3 font-mono text-[11px] text-slate-500">
                        Blk #{c.blockNumber} • <span className="truncate max-w-[120px] inline-block align-bottom">{c.blockchainTxHash}</span>
                      </td>
                      <td className="p-3">
                        <StatusBadge status={c.isRevoked ? 'REVOKED' : 'AUTHENTIC'} size="small" />
                      </td>
                      <td className="p-3 text-right">
                        <a
                          href={api.url(`/certificates/${c.id}/pdf`)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-blue-600 hover:underline"
                        >
                          <Download className="w-3.5 h-3.5" /> PDF
                        </a>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
