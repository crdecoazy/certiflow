'use client';
import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useAuth } from '../../../context/AuthContext';
import Sidebar from '../../../components/common/Sidebar';
import StatusBadge from '../../../components/common/StatusBadge';
import Modal from '../../../components/common/Modal';
import api from '../../../lib/api';
import {
  Users,
  Plus,
  Search,
  Edit2,
  Trash2,
  CheckCircle2,
  ArrowLeft,
  BookOpen,
  GraduationCap,
  Mail,
  Upload,
  Download,
  FileSpreadsheet,
  FileText,
  AlertCircle,
  X,
  Sparkles,
  RefreshCw,
  Eye,
  Phone,
  MapPin,
  Calendar,
  ShieldCheck,
  Award,
  Clock,
  AtSign,
  Lock,
  ExternalLink,
  Layers,
  UserCheck
} from 'lucide-react';

export default function AdminStudentsPage() {
  const { user, isAuthenticated } = useAuth();
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [degrees, setDegrees] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Single Student Create/Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    studentIdNumber: '',
    joiningDate: new Date().toISOString().split('T')[0],
    department: 'Computer Science & Engineering',
    degreeProgram: 'Bachelor of Science in Computer Science',
    currentSemester: 1,
    gpa: 3.80,
    assignedCourseId: ''
  });
  const [saving, setSaving] = useState(false);

  // View Student Profile Modal State
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [viewingStudent, setViewingStudent] = useState(null);

  // Bulk Import Modal State
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importTab, setImportTab] = useState('file'); // 'file' | 'paste'
  const [pastedText, setPastedText] = useState('');
  const [parsedStudents, setParsedStudents] = useState([]);
  const [sendInvitations, setSendInvitations] = useState(true);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState('');
  const fileInputRef = useRef(null);

  const [actionNotice, setActionNotice] = useState('');

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const [stuRes, crsRes, degRes] = await Promise.all([
        api.get(`/students${search ? `?search=${encodeURIComponent(search)}` : ''}`),
        api.get('/courses'),
        api.get('/degrees')
      ]);

      if (stuRes.success) setStudents(stuRes.students || []);
      if (crsRes.success) setCourses(crsRes.courses || []);
      if (degRes.success) setDegrees(degRes.degrees || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchStudents();
    }
  }, [isAuthenticated, search]);

  const handleOpenCreate = () => {
    setEditingStudent(null);
    setFormData({
      fullName: '',
      email: '',
      studentIdNumber: `STU-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      joiningDate: new Date().toISOString().split('T')[0],
      department: 'Computer Science & Engineering',
      degreeProgram: 'Bachelor of Science in Computer Science',
      currentSemester: 1,
      gpa: 3.80,
      assignedCourseId: courses.length > 0 ? courses[0].id : ''
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (stu) => {
    setEditingStudent(stu);
    setFormData({
      fullName: stu.fullName || '',
      email: stu.email || '',
      studentIdNumber: stu.studentIdNumber || '',
      joiningDate: stu.joiningDate || new Date().toISOString().split('T')[0],
      department: stu.department || 'Computer Science & Engineering',
      degreeProgram: stu.degreeProgram || 'Bachelor of Science in Computer Science',
      currentSemester: stu.currentSemester || 1,
      gpa: stu.gpa || 3.80,
      assignedCourseId: stu.assignedCourseId || ''
    });
    setIsModalOpen(true);
  };

  const handleOpenView = (stu) => {
    setViewingStudent(stu);
    setIsViewModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setActionNotice('');

    try {
      if (editingStudent) {
        await api.put(`/students/${editingStudent.id}`, formData);
        setActionNotice(`Student record for "${formData.fullName}" updated successfully.`);
      } else {
        const res = await api.post('/students', formData);
        setActionNotice(res.message || `Student pre-enrolled! Invitation email dispatched to ${formData.email}.`);
      }
      setIsModalOpen(false);
      fetchStudents();
    } catch (err) {
      alert(err.message || 'Failed to save student record');
    } finally {
      setSaving(false);
    }
  };

  const handleResendInvite = async (stu) => {
    try {
      const res = await api.post(`/students/${stu.id}/resend-invite`);
      setActionNotice(res.message || `Activation invitation email re-sent to ${stu.email}`);
    } catch (err) {
      alert(err.message || 'Failed to resend invitation email');
    }
  };

  const handleDelete = async (id, name) => {
    if (!confirm(`Are you sure you want to delete the student record for "${name}"?`)) return;
    try {
      await api.delete(`/students/${id}`);
      setActionNotice(`Student record for "${name}" deleted.`);
      fetchStudents();
    } catch (err) {
      alert(err.message || 'Failed to delete student');
    }
  };

  const previewFirstName = formData.fullName.trim().split(/\s+/)[0]?.toLowerCase().replace(/[^a-z0-9]/g, '') || '';
  const previewDigits = (formData.studentIdNumber || '').replace(/[^0-9]/g, '');
  const previewLast4 = previewDigits.length >= 4 ? previewDigits.slice(-4) : (formData.studentIdNumber.slice(-4) || '3556');
  const previewUsername = previewFirstName ? `${previewFirstName}_${previewLast4}` : 'firstname_XXXX';

  const handleDownloadTemplate = () => {
    const csvContent =
      'fullName,email,studentIdNumber,joiningDate,degreeProgram,department,currentSemester,gpa,assignedCourseCode\n' +
      'Alice Johnson,alice.johnson@university.edu,STU-2026-1011,2026-09-01,Bachelor of Science in Computer Science,Computer Science & Engineering,1,3.85,CS-201\n' +
      'Robert Smith,robert.smith@university.edu,STU-2026-1012,2026-09-01,Bachelor of Science in Data Science,Data Science & Analytics,1,3.70,CS-201\n' +
      'Elena Rostova,elena.rostova@university.edu,STU-2026-1013,2026-09-01,Bachelor of Science in Cyber Defense,Cyber Security & Forensics,1,3.92,CS-201';

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'students_bulk_import_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const parseCSVContent = (rawText) => {
    setImportError('');
    if (!rawText || !rawText.trim()) {
      setParsedStudents([]);
      return;
    }

    if (rawText.trim().startsWith('[') && rawText.trim().endsWith(']')) {
      try {
        const jsonList = JSON.parse(rawText);
        if (Array.isArray(jsonList)) {
          const formatted = jsonList.map((item, idx) => {
            const fName = (item.fullName || item.name || '').trim();
            const email = (item.email || item.emailAddress || '').trim().toLowerCase();
            const idNum = (item.studentIdNumber || item.studentId || `STU-2026-${Math.floor(1000 + Math.random() * 9000)}`).trim();
            const fNamePart = fName.split(/\s+/)[0]?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'student';
            const digits = idNum.replace(/[^0-9]/g, '');
            const last4 = digits.length >= 4 ? digits.slice(-4) : '3556';
            const autoUser = `${fNamePart}_${last4}`;
            return {
              id: `parsed_${idx}_${Date.now()}`,
              fullName: fName,
              email,
              studentIdNumber: idNum,
              suggestedUsername: autoUser,
              joiningDate: item.joiningDate || new Date().toISOString().split('T')[0],
              degreeProgram: item.degreeProgram || 'Bachelor of Science in Computer Science',
              department: item.department || 'Computer Science & Engineering',
              currentSemester: item.currentSemester || 1,
              gpa: item.gpa || 3.50,
              assignedCourseCode: item.assignedCourseCode || 'CS-201',
              isValid: !!(fName && email.includes('@'))
            };
          });
          setParsedStudents(formatted);
          return;
        }
      } catch (e) {}
    }

    const lines = rawText.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length === 0) {
      setParsedStudents([]);
      return;
    }

    const firstLine = lines[0];
    const delimiter = firstLine.includes('\t') ? '\t' : firstLine.includes(';') ? ';' : ',';

    const parseRow = (line) => {
      const pattern = new RegExp(`(?:"((?:[^"]|"")*)"|([^${delimiter}"]*))(${delimiter}|$)`, 'g');
      const fields = [];
      let match;
      while ((match = pattern.exec(line)) !== null) {
        let val = match[1] !== undefined ? match[1].replace(/""/g, '"') : match[2];
        fields.push(val ? val.trim() : '');
        if (match[3] === '') break;
      }
      return fields;
    };

    const headerFields = parseRow(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
    let nameIdx = headerFields.findIndex((h) => h.includes('fullname') || h.includes('name') || h.includes('studentname'));
    let emailIdx = headerFields.findIndex((h) => h.includes('email'));
    let idIdx = headerFields.findIndex((h) => h.includes('studentid') || h.includes('idnumber') || h.includes('id'));
    let joinIdx = headerFields.findIndex((h) => h.includes('joining') || h.includes('joindate') || h.includes('date'));
    let degreeIdx = headerFields.findIndex((h) => h.includes('degree') || h.includes('program'));
    let deptIdx = headerFields.findIndex((h) => h.includes('dept') || h.includes('department'));
    let semIdx = headerFields.findIndex((h) => h.includes('sem') || h.includes('semester'));
    let gpaIdx = headerFields.findIndex((h) => h.includes('gpa'));
    let courseIdx = headerFields.findIndex((h) => h.includes('course'));

    const startRow = (nameIdx >= 0 || emailIdx >= 0) ? 1 : 0;
    if (nameIdx === -1) nameIdx = 0;
    if (emailIdx === -1) emailIdx = 1;
    if (idIdx === -1) idIdx = 2;
    if (joinIdx === -1) joinIdx = 3;

    const parsed = [];
    for (let i = startRow; i < lines.length; i++) {
      const cols = parseRow(lines[i]);
      if (cols.length === 0 || cols.every((c) => !c)) continue;
      const fName = (cols[nameIdx] || '').trim();
      const email = (cols[emailIdx] || '').trim().toLowerCase();
      const idNum = (cols[idIdx] || `STU-2026-${Math.floor(1000 + Math.random() * 9000)}`).trim();
      const joinDate = (cols[joinIdx] || new Date().toISOString().split('T')[0]).trim();
      const degree = (degreeIdx >= 0 && cols[degreeIdx] ? cols[degreeIdx] : 'Bachelor of Science in Computer Science').trim();
      const dept = (deptIdx >= 0 && cols[deptIdx] ? cols[deptIdx] : 'Computer Science & Engineering').trim();
      const sem = semIdx >= 0 && cols[semIdx] ? parseInt(cols[semIdx], 10) || 1 : 1;
      const gpa = gpaIdx >= 0 && cols[gpaIdx] ? parseFloat(cols[gpaIdx]) || 3.50 : 3.50;
      const courseCode = (courseIdx >= 0 && cols[courseIdx] ? cols[courseIdx] : 'CS-201').trim();
      const fNamePart = fName.split(/\s+/)[0]?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'student';
      const digits = idNum.replace(/[^0-9]/g, '');
      const last4 = digits.length >= 4 ? digits.slice(-4) : '3556';
      const autoUser = `${fNamePart}_${last4}`;
      parsed.push({
        id: `parsed_${i}_${Date.now()}`,
        fullName: fName,
        email,
        studentIdNumber: idNum,
        suggestedUsername: autoUser,
        joiningDate: joinDate,
        degreeProgram: degree,
        department: dept,
        currentSemester: sem,
        gpa,
        assignedCourseCode: courseCode,
        isValid: !!(fName && email.includes('@'))
      });
    }
    setParsedStudents(parsed);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target.result;
      parseCSVContent(text);
    };
    reader.readAsText(file);
  };

  const handleRemoveParsedRow = (rowId) => {
    setParsedStudents((prev) => prev.filter((r) => r.id !== rowId));
  };

  const handleExecuteBulkImport = async () => {
    if (parsedStudents.length === 0) {
      setImportError('No student records found to import.');
      return;
    }
    const validStudents = parsedStudents.filter((s) => s.isValid);
    if (validStudents.length === 0) {
      setImportError('All parsed records are missing required Name or Email.');
      return;
    }
    setImporting(true);
    setImportError('');
    try {
      const res = await api.post('/students/bulk-import', {
        students: validStudents,
        sendInvitations
      });
      if (res.success) {
        setActionNotice(res.message || `Successfully imported ${res.importedCount} student(s)!`);
        setIsImportModalOpen(false);
        setParsedStudents([]);
        setPastedText('');
        fetchStudents();
      }
    } catch (err) {
      setImportError(err.message || 'Failed to complete bulk import');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-slate-50">
      <Sidebar />
      <div className="flex-1 p-4 sm:p-8 max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Link href="/admin" className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1">
                <ArrowLeft className="w-3.5 h-3.5" /> Command Center
              </Link>
              <span className="text-slate-300">/</span>
              <span className="text-xs font-semibold text-slate-500">Student Roster</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Student Records & Course Alignment
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Pre-enroll students, bulk import records, map courses, and dispatch secure email activation invitations.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => {
                setImportError('');
                setIsImportModalOpen(true);
              }}
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-all"
            >
              <Upload className="w-4 h-4 text-blue-600" />
              Import Students (CSV/Excel)
            </button>
            <button
              onClick={handleOpenCreate}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-500/20 transition-all"
            >
              <Plus className="w-4 h-4" />
              Add Single Student
            </button>
          </div>
        </div>

        {actionNotice && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs flex items-center justify-between animate-fade-in">
            <div className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{actionNotice}</span>
            </div>
            <button onClick={() => setActionNotice('')} className="text-emerald-700 hover:text-emerald-900 font-bold text-xs ml-4">✕</button>
          </div>
        )}

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search students by name, email, student ID, or username..."
            className="w-full text-xs text-slate-900 focus:outline-none bg-transparent"
          />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-6">Student Info & User ID</th>
                  <th className="py-3.5 px-6">Degree & Department</th>
                  <th className="py-3.5 px-6">Assigned Course</th>
                  <th className="py-3.5 px-6">Account Status</th>
                  <th className="py-3.5 px-6">Certificate</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={6} className="py-8 text-center text-slate-400">Loading student roster...</td></tr>
                ) : students.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center">
                      <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                      <p className="text-xs font-semibold text-slate-700">No student records found</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">Use &quot;Add Single Student&quot; or &quot;Import Students&quot; to pre-enroll.</p>
                    </td>
                  </tr>
                ) : (
                  students.map((stu) => (
                    <tr key={stu.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-6">
                        <div
                          onClick={() => handleOpenView(stu)}
                          className="font-bold text-slate-900 hover:text-blue-600 cursor-pointer transition-colors inline-flex items-center gap-1.5 group"
                          title="Click to view full student profile"
                        >
                          <span>{stu.fullName}</span>
                          <Eye className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity text-blue-600" />
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                          {stu.studentIdNumber} • <span className="text-blue-700 font-bold">@{stu.currentUsername || stu.suggestedUsername}</span> • {stu.email}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          Joined: {stu.joiningDate || '2026-09-09'}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="font-semibold text-slate-800">{stu.degreeProgram}</div>
                        <div className="text-[11px] text-slate-500">{stu.department}</div>
                      </td>
                      <td className="py-4 px-6">
                        <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                          {stu.assignedCourseCode || 'N/A'}
                        </span>
                        <div className="text-[11px] text-slate-500 mt-1">{stu.assignedCourseTitle || 'None Assigned'}</div>
                      </td>
                      <td className="py-4 px-6">
                        {stu.accountStatus === 'ACTIVATED' ? (
                          <StatusBadge status="ACTIVATED" size="small" />
                        ) : (
                          <div className="flex flex-col gap-1 items-start">
                            <StatusBadge status="INVITED" size="small" />
                            <button onClick={() => handleResendInvite(stu)} className="text-[10px] text-blue-600 hover:underline font-bold">Resend Invite</button>
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-6">
                        {stu.hasCertificate ? <span className="text-[10px] font-bold text-blue-700">Issued</span> : <span className="text-[11px] text-slate-400">Pending</span>}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenView(stu)}
                            className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="View Full Student Profile"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(stu)}
                            className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition-colors"
                            title="Edit Record"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(stu.id, stu.fullName)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete Record"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* SINGLE STUDENT CREATE / EDIT MODAL */}
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title={editingStudent ? 'Edit Student Record' : 'Add New Student Record'}
        >
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Legal Name</label>
              <input
                type="text"
                required
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                placeholder="e.g. Vignesh Pandian"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
              />
            </div>

            {/* Auto-Generated User ID Hint Preview */}
            <div className="p-2.5 bg-blue-50/80 border border-blue-200/80 rounded-xl flex items-center justify-between text-xs">
              <span className="text-slate-600 font-medium">Auto-Generated User ID:</span>
              <span className="font-mono font-bold text-blue-700 bg-white px-2 py-0.5 rounded border border-blue-200 shadow-sm">
                @{previewUsername}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="student@university.edu"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Student ID #</label>
                <input
                  type="text"
                  required
                  value={formData.studentIdNumber}
                  onChange={(e) => setFormData({ ...formData, studentIdNumber: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Joining Date</label>
                <input
                  type="date"
                  required
                  value={formData.joiningDate}
                  onChange={(e) => setFormData({ ...formData, joiningDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
                <input
                  type="text"
                  required
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Degree Program</label>
              <select
                value={formData.degreeProgram}
                onChange={(e) => {
                  const selectedProg = e.target.value;
                  const matchedDegree = degrees.find((d) => d.name === selectedProg);
                  const matchingCourses = courses.filter(
                    (c) => c.degreeProgramName === selectedProg || (matchedDegree && c.degreeProgramId === matchedDegree.id)
                  );
                  setFormData({
                    ...formData,
                    degreeProgram: selectedProg,
                    department: matchedDegree ? matchedDegree.department : formData.department,
                    assignedCourseId: matchingCourses.length > 0 ? matchingCourses[0].id : ''
                  });
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
              >
                {degrees.length > 0 ? (
                  degrees.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name} ({d.code})
                    </option>
                  ))
                ) : (
                  <>
                    <option value="Bachelor of Science in Computer Science">Bachelor of Science in Computer Science</option>
                    <option value="Bachelor of Science in Data Science">Bachelor of Science in Data Science</option>
                    <option value="Bachelor of Science in Cyber Defense">Bachelor of Science in Cyber Defense</option>
                  </>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Course</label>
              <select
                value={formData.assignedCourseId}
                onChange={(e) => setFormData({ ...formData, assignedCourseId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
              >
                <option value="">-- Choose Course Assignment --</option>
                {courses
                  .filter((c) => {
                    const matchedDegree = degrees.find((d) => d.name === formData.degreeProgram);
                    if (!matchedDegree && !formData.degreeProgram) return true;
                    return (
                      !c.degreeProgramId ||
                      c.degreeProgramName === formData.degreeProgram ||
                      (matchedDegree && c.degreeProgramId === matchedDegree.id)
                    );
                  })
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} - {c.title} (Sem {c.semester || 1} • {c.section || 'Sec-A'})
                    </option>
                  ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Current Semester (1-8)</label>
                <input
                  type="number"
                  min="1"
                  max="8"
                  value={formData.currentSemester}
                  onChange={(e) => setFormData({ ...formData, currentSemester: parseInt(e.target.value, 10) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">GPA (0.00 - 4.00)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="4.00"
                  value={formData.gpa}
                  onChange={(e) => setFormData({ ...formData, gpa: parseFloat(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 shadow-md shadow-blue-500/20 transition-all"
              >
                {saving ? 'Saving Record...' : 'Save Student'}
              </button>
            </div>
          </form>
        </Modal>

        {/* BULK IMPORT STUDENTS MODAL */}
        <Modal
          isOpen={isImportModalOpen}
          onClose={() => setIsImportModalOpen(false)}
          title="Bulk Import Students (CSV / Excel / JSON)"
        >
          <div className="space-y-4 max-h-[80vh] overflow-y-auto pr-1">
            {importError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {importError}
              </div>
            )}

            {/* Template Download Banner */}
            <div className="p-3.5 bg-blue-50/70 border border-blue-200/80 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                  <FileSpreadsheet className="w-4 h-4 text-blue-600" />
                  Standard CSV Format Template
                </h4>
                <p className="text-[11px] text-blue-700 mt-0.5">
                  Columns: <code>fullName</code>, <code>email</code>, <code>studentIdNumber</code>, <code>joiningDate</code>, <code>degreeProgram</code>, <code>assignedCourseCode</code>
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-blue-100/60 border border-blue-200 text-blue-700 text-xs font-bold shadow-sm transition-all whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Download Sample CSV
              </button>
            </div>

            {/* Import Mode Tabs */}
            <div className="flex border-b border-slate-200">
              <button
                type="button"
                onClick={() => setImportTab('file')}
                className={`py-2 px-4 text-xs font-bold border-b-2 transition-all ${
                  importTab === 'file'
                    ? 'border-blue-600 text-blue-700'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
              >
                Upload File (.csv, .xlsx, .json)
              </button>
              <button
                type="button"
                onClick={() => setImportTab('paste')}
                className={`py-2 px-4 text-xs font-bold border-b-2 transition-all ${
                  importTab === 'paste'
                    ? 'border-blue-600 text-blue-700'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
              >
                Paste CSV / Text Data
              </button>
            </div>

            {/* TAB 1: File Upload */}
            {importTab === 'file' && (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="p-8 border-2 border-dashed border-slate-300 hover:border-blue-500 bg-slate-50/60 hover:bg-blue-50/20 rounded-2xl cursor-pointer text-center transition-all group"
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept=".csv,.txt,.json,.tsv"
                  className="hidden"
                />
                <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 text-blue-600 flex items-center justify-center mx-auto mb-3 group-hover:scale-110 shadow-sm transition-transform">
                  <Upload className="w-6 h-6" />
                </div>
                <p className="text-xs font-bold text-slate-800">
                  Click to choose CSV file or drag and drop here
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Supports .csv, .tsv, .txt, and JSON array format
                </p>
              </div>
            )}

            {/* TAB 2: Paste Raw Data */}
            {importTab === 'paste' && (
              <div className="space-y-2">
                <textarea
                  rows={5}
                  value={pastedText}
                  onChange={(e) => {
                    setPastedText(e.target.value);
                    parseCSVContent(e.target.value);
                  }}
                  placeholder="Paste rows copied from Excel or CSV here... e.g.&#10;Alice Johnson,alice@college.edu,STU-2026-1011,2026-09-01,Bachelor of Science in Computer Science,CS-201&#10;Bob Williams,bob@college.edu,STU-2026-1012,2026-09-01,Bachelor of Science in Data Science,CS-201"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs font-mono text-slate-900 bg-white"
                />
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>Comma, tab, or semicolon separated lines.</span>
                  <button
                    type="button"
                    onClick={() => {
                      setPastedText('');
                      setParsedStudents([]);
                    }}
                    className="text-red-600 hover:underline font-semibold"
                  >
                    Clear Text
                  </button>
                </div>
              </div>
            )}

            {/* Live Parsed Preview Table */}
            {parsedStudents.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-blue-600" />
                    Detected {parsedStudents.length} Student Record{parsedStudents.length !== 1 ? 's' : ''} for Import:
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    {parsedStudents.filter((s) => s.isValid).length} Valid
                  </span>
                </div>

                <div className="max-h-52 overflow-y-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-slate-100 text-slate-600 font-bold sticky top-0">
                      <tr>
                        <th className="py-2 px-3">Student Name</th>
                        <th className="py-2 px-3">Auto User ID</th>
                        <th className="py-2 px-3">Email</th>
                        <th className="py-2 px-3">Student ID</th>
                        <th className="py-2 px-3">Joining Date</th>
                        <th className="py-2 px-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {parsedStudents.map((s) => (
                        <tr key={s.id} className={s.isValid ? 'hover:bg-slate-50' : 'bg-rose-50/60'}>
                          <td className="py-2 px-3 font-semibold text-slate-900">
                            {s.fullName || <span className="text-rose-600 italic">Missing Name</span>}
                          </td>
                          <td className="py-2 px-3 font-mono font-bold text-blue-700">
                            @{s.suggestedUsername}
                          </td>
                          <td className="py-2 px-3 text-slate-600">
                            {s.email || <span className="text-rose-600 italic">Missing Email</span>}
                          </td>
                          <td className="py-2 px-3 font-mono text-slate-500">{s.studentIdNumber}</td>
                          <td className="py-2 px-3 text-slate-500">{s.joiningDate}</td>
                          <td className="py-2 px-2 text-right">
                            <button
                              type="button"
                              onClick={() => handleRemoveParsedRow(s.id)}
                              className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors"
                              title="Remove from import"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Options */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-2">
              <input
                type="checkbox"
                id="check-send-invitations"
                checked={sendInvitations}
                onChange={(e) => setSendInvitations(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
              />
              <label htmlFor="check-send-invitations" className="text-xs text-slate-700 font-medium cursor-pointer">
                Automatically dispatch secure email invitations with one-click activation links to all imported students
              </label>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setIsImportModalOpen(false);
                  setParsedStudents([]);
                  setPastedText('');
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={importing || parsedStudents.filter((s) => s.isValid).length === 0}
                onClick={handleExecuteBulkImport}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 shadow-md shadow-blue-500/20 transition-all flex items-center gap-2"
              >
                {importing ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Importing Records...
                  </>
                ) : (
                  `Import ${parsedStudents.filter((s) => s.isValid).length} Student(s)`
                )}
              </button>
            </div>
          </div>
        </Modal>

        {/* VIEW FULL STUDENT PROFILE MODAL */}
        <Modal
          isOpen={isViewModalOpen}
          onClose={() => setIsViewModalOpen(false)}
          title="Student Profile & Academic Record"
        >
          {viewingStudent && (
            <div className="space-y-5 max-h-[80vh] overflow-y-auto pr-1">
              {/* Profile Header Card */}
              <div className="p-4 bg-gradient-to-r from-blue-50 via-sky-50/50 to-indigo-50/60 rounded-2xl text-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-blue-200/80 shadow-sm">
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center font-bold text-xl shadow-md border border-white/20">
                    {viewingStudent.fullName?.charAt(0) || 'S'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900 leading-snug">
                        {viewingStudent.fullName}
                      </h3>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-300 text-[10px] font-bold">
                        <ShieldCheck className="w-3 h-3 text-blue-600" />
                        Verified
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <span className="text-xs font-mono font-bold bg-white text-slate-700 border border-slate-200 px-2 py-0.5 rounded shadow-2xs">
                        {viewingStudent.studentIdNumber}
                      </span>
                      <span className="text-xs font-mono font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-300">
                        @{viewingStudent.currentUsername || viewingStudent.suggestedUsername}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <StatusBadge status={viewingStudent.accountStatus || 'INVITED'} />
                </div>
              </div>

              {/* Grid 1: Academic Overview */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-0.5">
                    Degree Program
                  </span>
                  <span className="text-xs font-bold text-slate-900 line-clamp-1">
                    {viewingStudent.degreeProgram}
                  </span>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-0.5">
                    Department
                  </span>
                  <span className="text-xs font-bold text-slate-900 line-clamp-1">
                    {viewingStudent.department}
                  </span>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-0.5">
                    Current Semester
                  </span>
                  <span className="text-xs font-bold text-slate-900">
                    Semester {viewingStudent.currentSemester || 1} of 8
                  </span>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-0.5">
                    Cumulative GPA
                  </span>
                  <span className="text-xs font-bold text-blue-700 font-mono">
                    {viewingStudent.gpa ? Number(viewingStudent.gpa).toFixed(2) : '3.80'} / 4.00
                  </span>
                </div>
              </div>

              {/* Grid 2: Course Alignment & Schedule */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block mb-2 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                  Assigned Lecture Group & Course Mapping
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[11px] text-slate-400 block">Course Subject:</span>
                    <span className="font-bold text-slate-900">
                      {viewingStudent.assignedCourseCode || 'CS-201'} - {viewingStudent.assignedCourseTitle || viewingStudent.courseDetails?.title || 'Data Structures & Algorithms'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 block">Assigned Section:</span>
                    <span className="font-bold text-slate-900">
                      {viewingStudent.section || viewingStudent.courseDetails?.section || 'Sec-A'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 block">Faculty Instructor:</span>
                    <span className="font-semibold text-slate-700">
                      {viewingStudent.courseDetails?.instructor || 'Faculty Advisor'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 block">Class Schedule:</span>
                    <span className="font-semibold text-slate-700">
                      {viewingStudent.courseDetails?.schedule || 'Mon/Wed 10:00 AM'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Grid 3: Personal & Contact Information (Self-Managed by Student) */}
              <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="text-[11px] font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-blue-600" />
                    Personal & Contact Information
                  </span>
                  <span className="text-[10px] text-blue-600 bg-blue-50 px-2 py-0.5 rounded font-semibold">
                    Student Portal Synchronized
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-slate-400" /> Date of Birth (DOB):
                    </span>
                    <span className={`font-bold mt-0.5 block ${viewingStudent.dob ? 'text-slate-900' : 'text-amber-700 italic'}`}>
                      {viewingStudent.dob || 'Not provided by student yet'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Phone className="w-3 h-3 text-slate-400" /> Contact Phone:
                    </span>
                    <span className={`font-bold mt-0.5 block ${viewingStudent.phone ? 'text-slate-900' : 'text-amber-700 italic'}`}>
                      {viewingStudent.phone || 'Not provided by student yet'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Mail className="w-3 h-3 text-slate-400" /> Institutional Email:
                    </span>
                    <span className="font-bold text-slate-900 mt-0.5 block">
                      {viewingStudent.email}
                    </span>
                  </div>

                  <div>
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-slate-400" /> Official Joining Date:
                    </span>
                    <span className="font-bold text-slate-900 mt-0.5 block">
                      {viewingStudent.joiningDate || '2026-09-09'}
                    </span>
                  </div>

                  <div className="sm:col-span-2">
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-slate-400" /> Residential Address:
                    </span>
                    <span className={`font-medium mt-0.5 block ${viewingStudent.address ? 'text-slate-800' : 'text-amber-700 italic'}`}>
                      {viewingStudent.address || 'No residential address recorded yet.'}
                    </span>
                  </div>

                  {viewingStudent.bio && (
                    <div className="sm:col-span-2 p-2.5 bg-slate-50 rounded-lg">
                      <span className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">Bio / Notes:</span>
                      <p className="text-slate-700 text-[11px]">{viewingStudent.bio}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Grid 4: Blockchain Credential Status */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-blue-600" />
                    Blockchain Degree Credential
                  </span>
                  {viewingStudent.hasCertificate ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3" /> Sealed on Blockchain
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-400 font-semibold">
                      Pending Graduation Approval
                    </span>
                  )}
                </div>

                {viewingStudent.hasCertificate ? (
                  <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Certificate #:</span>
                      <span className="font-mono font-bold text-blue-700">{viewingStudent.certificateId}</span>
                    </div>
                    {viewingStudent.certificateDetails?.blockchainTxHash && (
                      <div className="flex justify-between">
                        <span className="text-slate-500">Tx Hash:</span>
                        <span className="font-mono text-[10px] text-slate-600 truncate max-w-[200px]">
                          {viewingStudent.certificateDetails.blockchainTxHash}
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    No degree certificate has been minted for this student yet. Minting occurs via the Issuance Command Center upon graduation review.
                  </p>
                )}
              </div>

              {/* Modal Footer Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                <div>
                  {viewingStudent.accountStatus !== 'ACTIVATED' && (
                    <button
                      type="button"
                      onClick={() => {
                        handleResendInvite(viewingStudent);
                        setIsViewModalOpen(false);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold transition-colors"
                    >
                      <Mail className="w-3.5 h-3.5 text-amber-600" />
                      Resend Invitation Email
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const stuToEdit = viewingStudent;
                      setIsViewModalOpen(false);
                      handleOpenEdit(stuToEdit);
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors flex items-center gap-1.5"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    Edit Student Record
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsViewModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}
        </Modal>
      </div>
    </div>
  );
}

