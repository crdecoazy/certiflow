'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/common/Sidebar';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import api from '../../lib/api';
import {
  User,
  BookOpen,
  GraduationCap,
  Award,
  AlertOctagon,
  Clock,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowUpRight,
  Sparkles,
  ShieldCheck,
  ChevronRight,
  Phone,
  MapPin,
  Mail,
  Edit3,
  AtSign,
  Lock,
  AlertCircle,
  FileText,
  CalendarCheck
} from 'lucide-react';

export default function StudentDashboard() {
  const { user, isAuthenticated, isLoading, refreshUser } = useAuth();
  const router = useRouter();
  const [profileData, setProfileData] = useState(null);
  const [grievances, setGrievances] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);

  // Grievance modal state
  const [isGrievanceModalOpen, setIsGrievanceModalOpen] = useState(false);
  const [grievanceForm, setGrievanceForm] = useState({
    category: 'Course Assignment',
    title: '',
    description: '',
    requestedCourseId: ''
  });
  const [submittingGrievance, setSubmittingGrievance] = useState(false);
  const [grievanceSuccess, setGrievanceSuccess] = useState('');

  // Personal Profile Edit modal state
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({
    username: '',
    dob: '',
    phone: '',
    address: '',
    bio: ''
  });
  const [updatingProfile, setUpdatingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/');
    }
  }, [isLoading, isAuthenticated, router]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [profRes, grvRes, certRes] = await Promise.all([
        api.get('/students/profile'),
        api.get('/grievances'),
        api.get('/certificates')
      ]);

      if (profRes.success) {
        setProfileData(profRes);
        if (profRes.profile) {
          setProfileForm({
            username: user?.username || profRes.profile.suggestedUsername || '',
            dob: profRes.profile.dob || '',
            phone: profRes.profile.phone || '',
            address: profRes.profile.address || '',
            bio: profRes.profile.bio || ''
          });
        }
      }
      if (grvRes.success) setGrievances(grvRes.tickets || []);
      if (certRes.success) setCertificates(certRes.certificates || []);
    } catch (err) {
      console.error('Error loading student dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadDashboardData();
    }
  }, [isAuthenticated]);

  // Sync profile form if profileData changes
  useEffect(() => {
    if (profileData?.profile) {
      const p = profileData.profile;
      setProfileForm({
        username: user?.username || p.suggestedUsername || '',
        dob: p.dob || '',
        phone: p.phone || '',
        address: p.address || '',
        bio: p.bio || ''
      });
    }
  }, [profileData, user]);

  const handleRaiseGrievance = async (e) => {
    e.preventDefault();
    setSubmittingGrievance(true);
    setGrievanceSuccess('');

    try {
      const res = await api.post('/grievances', grievanceForm);
      if (res.success) {
        setGrievanceSuccess('Grievance ticket submitted to Academic Administration!');
        setGrievanceForm({ category: 'Course Assignment', title: '', description: '', requestedCourseId: '' });
        loadDashboardData();
        setTimeout(() => {
          setIsGrievanceModalOpen(false);
          setGrievanceSuccess('');
        }, 1800);
      }
    } catch (err) {
      alert(err.message || 'Failed to submit grievance ticket');
    } finally {
      setSubmittingGrievance(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setUpdatingProfile(true);
    setProfileSuccess('');
    setProfileError('');

    try {
      const res = await api.put('/students/profile', profileForm);
      if (res.success) {
        setProfileSuccess('Personal profile details updated successfully!');
        if (res.profile) {
          setProfileData(prev => ({
            ...prev,
            profile: {
              ...prev.profile,
              ...res.profile
            }
          }));
        }
        if (refreshUser) {
          await refreshUser();
        }
        setTimeout(() => {
          setIsProfileModalOpen(false);
          setProfileSuccess('');
        }, 1400);
      }
    } catch (err) {
      setProfileError(err.message || 'Failed to update profile details');
    } finally {
      setUpdatingProfile(false);
    }
  };

  if (isLoading || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-semibold text-slate-500">Loading Student Dashboard...</span>
        </div>
      </div>
    );
  }

  const profile = profileData?.profile;
  const assignedCourse = profile?.assignedCourse;
  const currentUsername = user?.username || profile?.suggestedUsername || 'student';

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-slate-50">
      <Sidebar />

      <div className="flex-1 p-4 sm:p-8 max-w-7xl mx-auto space-y-8">
        {/* Welcome Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold mb-2">
              <span className="w-2 h-2 rounded-full bg-blue-600" />
              Verified Student Identity
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Academic Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Welcome back, {profile?.fullName || user?.fullName}. Manage your personal details, academic alignment, and verified blockchain credentials.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              id="btn-edit-profile-header"
              onClick={() => {
                setProfileError('');
                setProfileSuccess('');
                setIsProfileModalOpen(true);
              }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 shadow-sm transition-all duration-200"
            >
              <Edit3 className="w-4 h-4 text-blue-600" />
              Edit Personal Details
            </button>

            <button
              id="btn-raise-grievance"
              onClick={() => setIsGrievanceModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-500/20 transition-all duration-200"
            >
              <AlertOctagon className="w-4 h-4" />
              Raise Complaint
            </button>

            <Link
              href="/student/wallet"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 shadow-sm transition-all duration-200"
            >
              <Award className="w-4 h-4 text-blue-600" />
              Digital Wallet ({certificates.length})
            </Link>
          </div>
        </div>

        {/* Profile & Course Mapping Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* PROFILE & DEGREE CARD */}
          <div
            id="student-profile-card"
            className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm relative overflow-hidden"
          >
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-700 to-blue-900 text-white flex items-center justify-center font-bold text-xl shadow-md">
                  {profile?.fullName?.charAt(0) || 'S'}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 leading-tight">
                    {profile?.fullName}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <span className="text-xs font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-semibold">
                      {profile?.studentIdNumber || 'STU-2026-8891'}
                    </span>
                    <span className="text-xs font-mono bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-semibold">
                      @{currentUsername}
                    </span>
                    <span className="text-xs text-slate-500">{profile?.department}</span>
                  </div>
                </div>
              </div>

              <StatusBadge status={profile?.academicStatus || 'GOOD_STANDING'} />
            </div>

            {/* Academic Metrics Row */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-[11px] font-semibold text-slate-500 block mb-0.5">Enrolled Degree</span>
                <span className="text-xs font-bold text-slate-900 line-clamp-1">
                  {profile?.degreeProgram || 'B.S. Computer Science'}
                </span>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-[11px] font-semibold text-slate-500 block mb-0.5">Cumulative GPA</span>
                <span className="text-xs font-bold text-blue-700">
                  {profile?.gpa ? Number(profile.gpa).toFixed(2) : '3.88'} / 4.00
                </span>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl col-span-2 sm:col-span-1">
                <span className="text-[11px] font-semibold text-slate-500 block mb-0.5">Current Progress</span>
                <span className="text-xs font-bold text-slate-900">
                  Semester {profile?.currentSemester || 6} of 8
                </span>
              </div>
            </div>

            {/* Semester Progress Bar */}
            <div className="mt-5">
              <div className="flex justify-between text-xs text-slate-500 font-semibold mb-1.5">
                <span>Degree Completion</span>
                <span>{Math.round(((profile?.currentSemester || 6) / 8) * 100)}%</span>
              </div>
              <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-blue-600 to-blue-400 h-full rounded-full transition-all duration-500"
                  style={{ width: `${((profile?.currentSemester || 6) / 8) * 100}%` }}
                />
              </div>
            </div>
          </div>

          {/* DYNAMIC COURSE MAPPING CARD */}
          <div
            id="student-assigned-course"
            className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  Assigned Lecture Group
                </span>
                <span className="text-xs font-mono font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-200">
                  {assignedCourse?.section || profile?.section || 'Sec-A'}
                </span>
              </div>

              <h4 className="text-base font-bold text-slate-900 mb-1">
                {assignedCourse?.code || profile?.assignedCourseCode || 'CS-401'}
              </h4>
              <p className="text-xs font-semibold text-slate-700 mb-3">
                {assignedCourse?.title || profile?.assignedCourseTitle || 'Distributed Systems & Cloud Architecture'}
              </p>

              <div className="space-y-2 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  <span>Instructor: <strong>{assignedCourse?.instructor || 'Faculty Advisor'}</strong></span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Schedule: {assignedCourse?.schedule || 'Mon/Wed 10:00 AM'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5 text-slate-400" />
                  <span>Credits: {assignedCourse?.credits || 4} Semester Units</span>
                </div>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">Incorrect class mapping?</span>
              <button
                onClick={() => setIsGrievanceModalOpen(true)}
                className="text-xs font-bold text-blue-600 hover:text-blue-800"
              >
                Flag Issue →
              </button>
            </div>
          </div>
        </div>

        {/* PERSONAL DETAILS & CONTACT INFORMATION SECTION */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">Personal Information & Identity Details</h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Manage your student portal User ID, Date of Birth, contact phone, and residential address.
              </p>
            </div>

            <button
              id="btn-open-edit-profile"
              onClick={() => {
                setProfileError('');
                setProfileSuccess('');
                setIsProfileModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition-colors w-fit"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit Personal Info
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* User ID / Username */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                    <AtSign className="w-3 h-3 text-slate-400" /> User ID / Username
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-blue-800">
                    Editable
                  </span>
                </div>
                <div className="text-sm font-bold font-mono text-blue-900">
                  @{currentUsername}
                </div>
              </div>
              <span className="text-[10px] text-slate-400 mt-2 block">
                Auto-generated formula: first_name_XXXX
              </span>
            </div>

            {/* Joining Date */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                    <CalendarCheck className="w-3 h-3 text-slate-400" /> Joining Date
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 flex items-center gap-0.5">
                    <Lock className="w-2.5 h-2.5" /> Admin
                  </span>
                </div>
                <div className="text-sm font-bold text-slate-900">
                  {profile?.joiningDate || 'Enrollment Date'}
                </div>
              </div>
              <span className="text-[10px] text-slate-400 mt-2 block">
                Official institutional admission date
              </span>
            </div>

            {/* Date of Birth */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-slate-400" /> Date of Birth (DOB)
                  </span>
                  {!profile?.dob && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                      Pending
                    </span>
                  )}
                </div>
                <div className={`text-sm font-bold ${profile?.dob ? 'text-slate-900' : 'text-amber-700 italic'}`}>
                  {profile?.dob || 'Not provided yet'}
                </div>
              </div>
              <span className="text-[10px] text-slate-400 mt-2 block">
                {profile?.dob ? 'Verified student DOB' : 'Click "Edit Personal Info" to fill'}
              </span>
            </div>

            {/* Contact / Phone */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                    <Phone className="w-3 h-3 text-slate-400" /> Contact Phone
                  </span>
                  {!profile?.phone && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                      Pending
                    </span>
                  )}
                </div>
                <div className={`text-sm font-bold ${profile?.phone ? 'text-slate-900' : 'text-amber-700 italic'}`}>
                  {profile?.phone || 'Not provided yet'}
                </div>
              </div>
              <span className="text-[10px] text-slate-400 mt-2 block">
                {profile?.phone ? 'Direct student contact' : 'Click "Edit Personal Info" to fill'}
              </span>
            </div>
          </div>

          {/* Address & Email Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="md:col-span-2 p-4 bg-slate-50 rounded-xl border border-slate-100">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-slate-400" /> Residential Address
                </span>
                {!profile?.address && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                    Pending
                  </span>
                )}
              </div>
              <p className={`text-xs font-medium mt-1 ${profile?.address ? 'text-slate-800' : 'text-amber-700 italic'}`}>
                {profile?.address || 'No residential address recorded yet. Please update your current postal address.'}
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1 mb-1">
                <Mail className="w-3 h-3 text-slate-400" /> Institutional Email
              </span>
              <p className="text-xs font-mono font-bold text-slate-800 truncate">
                {profile?.email || user?.email}
              </p>
              <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1 mt-1">
                <CheckCircle2 className="w-3 h-3" /> Verified Channel
              </span>
            </div>
          </div>

          {profile?.bio && (
            <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100">
              <span className="text-[11px] font-bold text-blue-900 block mb-0.5">Bio / Academic Interests</span>
              <p className="text-xs text-slate-700">{profile.bio}</p>
            </div>
          )}
        </div>

        {/* GRIEVANCE STATUS & DIGITAL WALLET PREVIEWS */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Active Grievances Preview */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <AlertOctagon className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">Grievance Ticket Queue</h3>
              </div>
              <Link
                href="/student/grievances"
                className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1"
              >
                View All ({grievances.length}) <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {grievances.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-700">No Open Grievances</p>
                <p className="text-[11px] text-slate-500 mt-0.5">Your academic alignments are confirmed.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {grievances.slice(0, 3).map((t) => (
                  <div key={t.id} className="p-3.5 bg-slate-50 hover:bg-blue-50/40 rounded-xl border border-slate-200/80 transition-colors">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">
                          {t.category}
                        </span>
                        <h4 className="text-xs font-bold text-slate-900 mt-0.5">{t.title}</h4>
                        <p className="text-[11px] text-slate-600 line-clamp-1 mt-0.5">{t.description}</p>
                      </div>
                      <StatusBadge status={t.status} size="small" />
                    </div>
                    {t.adminNotes && (
                      <div className="mt-2 p-2 bg-white rounded-lg border border-slate-200 text-[11px] text-slate-700">
                        <strong className="text-blue-900">Admin Resolution:</strong> {t.adminNotes}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Digital Wallet Preview */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">Digital Certificate Wallet</h3>
              </div>
              <Link
                href="/student/wallet"
                className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1"
              >
                Open Wallet <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {certificates.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <GraduationCap className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-700">No Certificates Issued Yet</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Degree credentials will appear here upon official graduation approval.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {certificates.map((cert) => (
                  <div key={cert.id} className="p-4 bg-gradient-to-br from-blue-50/90 via-sky-50/50 to-indigo-50/60 text-slate-900 rounded-xl border border-blue-200/80 shadow-sm">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-[10px] font-mono text-blue-800 bg-blue-100/90 px-2 py-0.5 rounded border border-blue-300 font-bold">
                          {cert.certificateNumber}
                        </span>
                        <h4 className="text-sm font-bold text-slate-900 mt-1.5">{cert.degree}</h4>
                        <p className="text-xs text-slate-600 mt-0.5 font-medium">{cert.major} • Conferred {cert.graduationDate}</p>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-100/80 border border-blue-300 text-[10px] font-bold text-blue-800">
                        <ShieldCheck className="w-3 h-3 text-blue-600" />
                        Blockchain Sealed
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-3 mt-3 border-t border-blue-200/60 text-xs">
                      <span className="text-[10px] text-slate-500 font-mono truncate max-w-[200px]">
                        Tx: {cert.blockchainTxHash}
                      </span>
                      <a
                        href={api.url(`/certificates/${cert.id}/pdf`)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-bold text-blue-600 hover:text-blue-800 transition-colors"
                      >
                        Download PDF →
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* EDIT PERSONAL PROFILE & USERNAME MODAL */}
        <Modal
          isOpen={isProfileModalOpen}
          onClose={() => setIsProfileModalOpen(false)}
          title="Edit Personal Information & User ID"
        >
          <form onSubmit={handleSaveProfile} className="space-y-4">
            {profileSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                {profileSuccess}
              </div>
            )}

            {profileError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {profileError}
              </div>
            )}

            {/* Institutional Verified Badge Banner */}
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="text-[11px] text-blue-900 leading-relaxed">
                <strong>Institutional Identity:</strong> Legal Name (<code>{profile?.fullName}</code>) and Student ID (<code>{profile?.studentIdNumber}</code>) are verified by the university registrar. You may customize your User ID, contact details, DOB, and address below.
              </div>
            </div>

            {/* Username / User ID Field */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                User ID / Username <span className="text-blue-600 font-normal">(Portal Handle)</span>
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 font-mono text-xs">
                  @
                </span>
                <input
                  type="text"
                  required
                  value={profileForm.username}
                  onChange={(e) => setProfileForm({ ...profileForm, username: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') })}
                  placeholder="username_1234"
                  className="w-full pl-7 pr-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs font-mono text-slate-900 bg-white"
                />
              </div>
              <p className="text-[10px] text-slate-400 mt-1">
                Letters, numbers, and underscores only. Must be unique across all students.
              </p>
            </div>

            {/* DOB & Phone 2-Column Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Date of Birth (DOB)
                </label>
                <input
                  type="date"
                  value={profileForm.dob}
                  onChange={(e) => setProfileForm({ ...profileForm, dob: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Contact Phone Number
                </label>
                <input
                  type="tel"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  placeholder="+1 (555) 019-2834"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                />
              </div>
            </div>

            {/* Residential Address */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Residential Address
              </label>
              <textarea
                rows={2}
                value={profileForm.address}
                onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                placeholder="Street address, City, State, Postal Code"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
              />
            </div>

            {/* Bio / Notes */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Bio / Academic Interests (Optional)
              </label>
              <textarea
                rows={2}
                value={profileForm.bio}
                onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                placeholder="e.g. Specializing in Cryptography and Distributed Systems."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsProfileModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={updatingProfile}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 shadow-md shadow-blue-500/20 transition-all"
              >
                {updatingProfile ? 'Saving Details...' : 'Save Profile Changes'}
              </button>
            </div>
          </form>
        </Modal>

        {/* RAISE GRIEVANCE MODAL */}
        <Modal
          isOpen={isGrievanceModalOpen}
          onClose={() => setIsGrievanceModalOpen(false)}
          title="Raise Grievance / Course Assignment Complaint"
        >
          <form onSubmit={handleRaiseGrievance} className="space-y-4">
            {grievanceSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                {grievanceSuccess}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Grievance Category
              </label>
              <select
                value={grievanceForm.category}
                onChange={(e) => setGrievanceForm({ ...grievanceForm, category: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
              >
                <option value="Course Assignment">Course Assignment (Incorrect Elective)</option>
                <option value="Class Section">Class Section / Timing Conflict</option>
                <option value="Degree Audit">Degree Audit / Honors Notation</option>
                <option value="Personal Detail Correction">Personal Detail / Name Typo</option>
                <option value="Other">Other Academic Concern</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Requested Course (Optional)
              </label>
              <select
                value={grievanceForm.requestedCourseId}
                onChange={(e) => setGrievanceForm({ ...grievanceForm, requestedCourseId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
              >
                <option value="">-- Select Preferred Course --</option>
                {profileData?.availableCourses?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} - {c.title} ({c.section})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Subject Title
              </label>
              <input
                type="text"
                required
                value={grievanceForm.title}
                onChange={(e) => setGrievanceForm({ ...grievanceForm, title: e.target.value })}
                placeholder="e.g. Mapped to CS-401 instead of CS-402 Blockchain Track"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Detailed Explanation
              </label>
              <textarea
                rows={4}
                required
                value={grievanceForm.description}
                onChange={(e) => setGrievanceForm({ ...grievanceForm, description: e.target.value })}
                placeholder="Explain the conflict or requested curriculum modification..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsGrievanceModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingGrievance}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 shadow-md shadow-blue-500/20 transition-all"
              >
                {submittingGrievance ? 'Submitting...' : 'Submit Grievance Ticket'}
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </div>
  );
}
