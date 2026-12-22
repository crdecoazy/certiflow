'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '../../../context/AuthContext';
import Sidebar from '../../../components/common/Sidebar';
import StatusBadge from '../../../components/common/StatusBadge';
import Modal from '../../../components/common/Modal';
import api from '../../../lib/api';
import {
  AlertOctagon,
  CheckCircle2,
  Filter,
  Search,
  MessageSquare,
  ArrowLeft,
  BookOpen,
  ArrowRight,
  Clock,
  Check,
  X
} from 'lucide-react';

export default function AdminGrievancesPage() {
  const { user, isAuthenticated } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [courses, setCourses] = useState([]);
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [loading, setLoading] = useState(true);

  // Resolution Modal State
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [resolutionForm, setResolutionForm] = useState({
    status: 'RESOLVED',
    adminNotes: '',
    reassignCourseId: ''
  });
  const [saving, setSaving] = useState(false);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const [grvRes, crsRes] = await Promise.all([
        api.get('/grievances'),
        api.get('/courses')
      ]);

      if (grvRes.success) setTickets(grvRes.tickets || []);
      if (crsRes.success) setCourses(crsRes.courses || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchTickets();
    }
  }, [isAuthenticated]);

  const handleOpenResolve = (ticket) => {
    setSelectedTicket(ticket);
    setResolutionForm({
      status: 'RESOLVED',
      adminNotes: `Grievance evaluated. Student reallocated to requested course curriculum.`,
      reassignCourseId: ticket.requestedCourseId || (courses.length > 0 ? courses[0].id : '')
    });
  };

  const handleExecuteResolution = async (e) => {
    e.preventDefault();
    if (!selectedTicket) return;

    setSaving(true);
    try {
      const res = await api.post(`/grievances/${selectedTicket.id}/resolve`, resolutionForm);
      if (res.success) {
        setSelectedTicket(null);
        fetchTickets();
      }
    } catch (err) {
      alert(err.message || 'Failed to resolve grievance');
    } finally {
      setSaving(false);
    }
  };

  const filtered = tickets.filter(t =>
    filterStatus === 'ALL' ? true : t.status === filterStatus
  );

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-slate-50">
      <Sidebar />

      <div className="flex-1 p-4 sm:p-8 max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Link href="/admin" className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1">
                <ArrowLeft className="w-3.5 h-3.5" /> Command Center
              </Link>
              <span className="text-slate-300">/</span>
              <span className="text-xs font-semibold text-slate-500">Helpdesk Resolution</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Grievance Resolution Engine
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Review student course complaints, reassign class database records inline, and trigger automated webhook notifications.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-800">
              {tickets.filter(t => t.status === 'OPEN').length} Open Ticket(s)
            </span>
          </div>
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
            Showing {filtered.length} of {tickets.length} tickets
          </span>
        </div>

        {/* Grievances Queue Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-6">Ticket & Date</th>
                  <th className="py-3.5 px-6">Student Information</th>
                  <th className="py-3.5 px-6">Category & Concern</th>
                  <th className="py-3.5 px-6">Course Mapping Discrepancy</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">Loading helpdesk queue...</td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">No tickets found.</td>
                  </tr>
                ) : (
                  filtered.map((ticket) => (
                    <tr key={ticket.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-6">
                        <div className="font-mono font-bold text-slate-900">#{ticket.id}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {new Date(ticket.createdAt).toLocaleDateString()}
                        </div>
                      </td>

                      <td className="py-4 px-6">
                        <div className="font-bold text-slate-900">{ticket.studentName}</div>
                        <div className="text-[11px] text-slate-500 font-mono mt-0.5">{ticket.studentIdNumber || ticket.studentEmail}</div>
                      </td>

                      <td className="py-4 px-6 max-w-xs">
                        <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 uppercase">
                          {ticket.category}
                        </span>
                        <div className="font-semibold text-slate-800 mt-1">{ticket.title}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{ticket.description}</div>
                      </td>

                      <td className="py-4 px-6">
                        <div className="flex items-center gap-1.5 font-mono text-[11px]">
                          <span className="text-slate-700 font-bold">{ticket.currentCourseCode || 'Current'}</span>
                          {ticket.requestedCourseCode && (
                            <>
                              <span className="text-slate-400">→</span>
                              <span className="text-blue-600 font-bold bg-blue-50 px-1.5 py-0.5 rounded">
                                {ticket.requestedCourseCode}
                              </span>
                            </>
                          )}
                        </div>
                      </td>

                      <td className="py-4 px-6">
                        <StatusBadge status={ticket.status} size="small" />
                      </td>

                      <td className="py-4 px-6 text-right">
                        <button
                          onClick={() => handleOpenResolve(ticket)}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition-all"
                        >
                          {ticket.status === 'RESOLVED' ? 'Inspect / Reopen' : 'Resolve Ticket'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Resolution Modal */}
        {selectedTicket && (
          <Modal
            isOpen={!!selectedTicket}
            onClose={() => setSelectedTicket(null)}
            title={`Resolve Grievance #${selectedTicket.id}`}
          >
            <form onSubmit={handleExecuteResolution} className="space-y-4">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                <div><strong>Student:</strong> {selectedTicket.studentName} ({selectedTicket.studentEmail})</div>
                <div><strong>Category:</strong> {selectedTicket.category}</div>
                <div><strong>Issue:</strong> {selectedTicket.description}</div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Corrected Course Assignment (Updates Student Database Record)
                </label>
                <select
                  value={resolutionForm.reassignCourseId}
                  onChange={(e) => setResolutionForm({ ...resolutionForm, reassignCourseId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                >
                  <option value="">-- No Course Reassignment --</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} - {c.title} ({c.section}) - {c.instructor}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Resolution Decision / Status
                </label>
                <select
                  value={resolutionForm.status}
                  onChange={(e) => setResolutionForm({ ...resolutionForm, status: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                >
                  <option value="RESOLVED">Resolved (Approve Correction)</option>
                  <option value="IN_REVIEW">Under Review / Pending Committee</option>
                  <option value="REJECTED">Reject Grievance</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Administrator Resolution Remarks
                </label>
                <textarea
                  rows={3}
                  required
                  value={resolutionForm.adminNotes}
                  onChange={(e) => setResolutionForm({ ...resolutionForm, adminNotes: e.target.value })}
                  placeholder="Notes sent to student dashboard and recorded on history..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedTicket(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 shadow-sm"
                >
                  {saving ? 'Processing Resolution...' : 'Save & Trigger Student Webhook'}
                </button>
              </div>
            </form>
          </Modal>
        )}
      </div>
    </div>
  );
}
