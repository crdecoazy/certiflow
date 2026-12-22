'use client';
import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import Sidebar from '../../../components/common/Sidebar';
import StatusBadge from '../../../components/common/StatusBadge';
import Modal from '../../../components/common/Modal';
import api from '../../../lib/api';
import {
  AlertOctagon,
  Plus,
  Clock,
  CheckCircle2,
  Calendar,
  MessageSquare,
  Search,
  Filter,
  Layers,
  ArrowLeft
} from 'lucide-react';
import Link from 'next/link';

export default function StudentGrievancesPage() {
  const { user, isAuthenticated } = useAuth();
  const [grievances, setGrievances] = useState([]);
  const [availableCourses, setAvailableCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('ALL');

  // New Grievance Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState({
    category: 'Course Assignment',
    title: '',
    description: '',
    requestedCourseId: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchGrievances = async () => {
    try {
      setLoading(true);
      const [grvRes, crsRes] = await Promise.all([
        api.get('/grievances'),
        api.get('/courses')
      ]);
      if (grvRes.success) setGrievances(grvRes.tickets || []);
      if (crsRes.success) setAvailableCourses(crsRes.courses || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchGrievances();
    }
  }, [isAuthenticated]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/grievances', form);
      if (res.success) {
        setIsModalOpen(false);
        setForm({ category: 'Course Assignment', title: '', description: '', requestedCourseId: '' });
        fetchGrievances();
      }
    } catch (err) {
      alert(err.message || 'Failed to submit grievance');
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = grievances.filter(g =>
    filterStatus === 'ALL' ? true : g.status === filterStatus
  );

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
              <span className="text-xs font-semibold text-slate-500">Grievance Ticketing</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Academic Grievance System
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Submit tickets to the academic administration to correct course mappings, sections, or academic audit notations.
            </p>
          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-500/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            Raise New Complaint
          </button>
        </div>

        {/* Filters */}
        <div className="flex items-center justify-between gap-4 p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-bold text-slate-700">Filter Status:</span>
            {['ALL', 'OPEN', 'IN_REVIEW', 'RESOLVED', 'REJECTED'].map((st) => (
              <button
                key={st}
                onClick={() => setFilterStatus(st)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  filterStatus === st
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st.replace('_', ' ')}
              </button>
            ))}
          </div>

          <span className="text-xs text-slate-500 font-semibold">
            Showing {filtered.length} of {grievances.length} tickets
          </span>
        </div>

        {/* Tickets List */}
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-500">Loading grievance records...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-slate-900">No Tickets in this View</h3>
            <p className="text-xs text-slate-500 mt-1">You have no complaints under the selected filter.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((ticket) => (
              <div
                key={ticket.id}
                className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4 transition-all hover:border-blue-200"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                        #{ticket.id}
                      </span>
                      <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">
                        {ticket.category}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        • {new Date(ticket.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900">{ticket.title}</h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{ticket.description}</p>
                  </div>

                  <StatusBadge status={ticket.status} />
                </div>

                {/* Course Details Info Tag */}
                {ticket.currentCourseCode && (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 p-2.5 bg-slate-50 rounded-xl">
                    <span>Current Enrollment: <strong>{ticket.currentCourseCode}</strong></span>
                    {ticket.requestedCourseCode && (
                      <>
                        <span className="text-slate-400">→</span>
                        <span>Requested: <strong>{ticket.requestedCourseCode}</strong></span>
                      </>
                    )}
                  </div>
                )}

                {/* Administrative Resolution Box */}
                {ticket.adminNotes && (
                  <div className="p-3.5 bg-blue-50/70 border border-blue-200/80 rounded-xl">
                    <div className="flex items-center gap-2 text-xs font-bold text-blue-900 mb-1">
                      <MessageSquare className="w-3.5 h-3.5 text-blue-700" />
                      Helpdesk Administrator Resolution Notes
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{ticket.adminNotes}</p>
                    {ticket.resolvedCourseTitle && (
                      <div className="mt-2 text-xs font-semibold text-blue-800">
                        Updated Database Mapping: {ticket.resolvedCourseTitle} ({ticket.resolvedCourseCode})
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Modal */}
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title="Raise Grievance / Course Assignment Complaint"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Grievance Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
              >
                <option value="Course Assignment">Course Assignment (Wrong Elective)</option>
                <option value="Class Section">Class Section / Schedule Conflict</option>
                <option value="Degree Audit">Degree Audit / Honors Notation</option>
                <option value="Personal Detail Correction">Personal Detail / Typo</option>
                <option value="Other">Other Academic Issue</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Select Target Course (Optional)</label>
              <select
                value={form.requestedCourseId}
                onChange={(e) => {
                  const sel = availableCourses.find(c => c.id === e.target.value);
                  setForm({
                    ...form,
                    requestedCourseId: e.target.value,
                    requestedCourseCode: sel ? sel.code : ''
                  });
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
              >
                <option value="">-- Select Course to Map --</option>
                {availableCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} - {c.title} ({c.section})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Assigned to Section C instead of Section B"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
              <textarea
                rows={4}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Provide complete details for administrative verification..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Complaint'}
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </div>
  );
}
