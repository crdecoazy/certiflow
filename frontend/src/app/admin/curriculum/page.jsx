'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '../../../context/AuthContext';
import Sidebar from '../../../components/common/Sidebar';
import Modal from '../../../components/common/Modal';
import api from '../../../lib/api';
import {
  BookOpen,
  GraduationCap,
  Plus,
  Search,
  Edit2,
  Trash2,
  ArrowLeft,
  Layers,
  Clock,
  User,
  CheckCircle2,
  Calendar,
  Sparkles,
  ChevronRight,
  School,
  FileText
} from 'lucide-react';

export default function AdminCurriculumPage() {
  const { isAuthenticated } = useAuth();
  const [degrees, setDegrees] = useState([]);
  const [courses, setCourses] = useState([]);
  const [selectedDegreeId, setSelectedDegreeId] = useState(null);
  const [selectedSemester, setSelectedSemester] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Modals
  const [isDegreeModalOpen, setIsDegreeModalOpen] = useState(false);
  const [editingDegree, setEditingDegree] = useState(null);
  const [degreeForm, setDegreeForm] = useState({
    name: '',
    code: '',
    department: 'Computer Science & Engineering',
    durationYears: 4,
    totalSemesters: 8,
    totalCredits: 120,
    description: ''
  });

  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [courseMode, setCourseMode] = useState('EXISTING'); // 'EXISTING' or 'CUSTOM'
  const [selectedCatalogCourseCode, setSelectedCatalogCourseCode] = useState('');
  const [courseForm, setCourseForm] = useState({
    degreeProgramId: '',
    code: '',
    title: '',
    department: 'Computer Science & Engineering',
    credits: 3,
    semester: '1',
    section: 'Sec-A',
    instructor: '',
    schedule: 'Mon/Wed 10:00 AM',
    description: ''
  });

  const [saving, setSaving] = useState(false);

  // Compute unique catalog courses (distinct by course code)
  const uniqueCatalogCourses = React.useMemo(() => {
    const seen = new Set();
    const list = [];
    courses.forEach((c) => {
      const codeKey = (c.code || '').trim().toUpperCase();
      if (codeKey && !seen.has(codeKey)) {
        seen.add(codeKey);
        list.push(c);
      }
    });
    return list;
  }, [courses]);

  // Fetch all data
  const fetchData = async () => {
    try {
      setLoading(true);
      const [degRes, crsRes] = await Promise.all([
        api.get('/degrees'),
        api.get('/courses')
      ]);

      if (degRes.success) {
        const loadedDegrees = degRes.degrees || [];
        setDegrees(loadedDegrees);
        if (loadedDegrees.length > 0 && !selectedDegreeId) {
          setSelectedDegreeId(loadedDegrees[0].id);
        }
      }

      if (crsRes.success) {
        setCourses(crsRes.courses || []);
      }
    } catch (err) {
      console.error('Error fetching curriculum data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchData();
    }
  }, [isAuthenticated]);

  // Selected Degree Object
  const activeDegree = degrees.find((d) => d.id === selectedDegreeId) || degrees[0] || null;

  // Filter courses by active degree and semester filter
  const displayedCourses = courses.filter((c) => {
    const matchesDegree = activeDegree
      ? c.degreeProgramId === activeDegree.id || c.degreeProgramName === activeDegree.name
      : true;

    const matchesSemester = selectedSemester === 'ALL' || String(c.semester) === String(selectedSemester);

    const matchesSearch = searchQuery
      ? (c.code && c.code.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (c.title && c.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (c.instructor && c.instructor.toLowerCase().includes(searchQuery.toLowerCase()))
      : true;

    return matchesDegree && matchesSemester && matchesSearch;
  });

  // Degree CRUD Handlers
  const handleOpenCreateDegree = () => {
    setEditingDegree(null);
    setDegreeForm({
      name: '',
      code: '',
      department: 'Computer Science & Engineering',
      durationYears: 4,
      totalSemesters: 8,
      totalCredits: 120,
      description: ''
    });
    setIsDegreeModalOpen(true);
  };

  const handleOpenEditDegree = (deg) => {
    setEditingDegree(deg);
    setDegreeForm({
      name: deg.name || '',
      code: deg.code || '',
      department: deg.department || 'Computer Science & Engineering',
      durationYears: deg.durationYears || 4,
      totalSemesters: deg.totalSemesters || 8,
      totalCredits: deg.totalCredits || 120,
      description: deg.description || ''
    });
    setIsDegreeModalOpen(true);
  };

  const handleSaveDegree = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingDegree) {
        await api.put(`/degrees/${editingDegree.id}`, degreeForm);
      } else {
        const res = await api.post('/degrees', degreeForm);
        if (res.success && res.degree) {
          setSelectedDegreeId(res.degree.id);
        }
      }
      setIsDegreeModalOpen(false);
      fetchData();
    } catch (err) {
      alert(err.message || 'Failed to save degree program');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDegree = async (deg) => {
    if (!confirm(`Are you sure you want to delete '${deg.name}' (${deg.code})? Associated courses will be detached.`)) return;
    try {
      await api.delete(`/degrees/${deg.id}`);
      setSelectedDegreeId(null);
      fetchData();
    } catch (err) {
      alert(err.message || 'Failed to delete degree program');
    }
  };

  // Course CRUD Handlers
  const handleOpenCreateCourse = () => {
    setEditingCourse(null);
    setCourseMode(uniqueCatalogCourses.length > 0 ? 'EXISTING' : 'CUSTOM');
    setSelectedCatalogCourseCode('');
    setCourseForm({
      degreeProgramId: activeDegree ? activeDegree.id : '',
      code: '',
      title: '',
      department: activeDegree ? activeDegree.department : 'Computer Science & Engineering',
      credits: 3,
      semester: selectedSemester !== 'ALL' ? selectedSemester : '1',
      section: 'Sec-A',
      instructor: '',
      schedule: 'Mon/Wed 10:00 AM',
      description: ''
    });
    setIsCourseModalOpen(true);
  };

  const handleSelectExistingCourse = (code) => {
    setSelectedCatalogCourseCode(code);
    if (!code) return;
    const found = uniqueCatalogCourses.find((c) => (c.code || '').toUpperCase() === code.toUpperCase());
    if (found) {
      setCourseForm((prev) => ({
        ...prev,
        code: found.code,
        title: found.title,
        department: found.department || prev.department,
        credits: found.credits || 3,
        instructor: found.instructor || prev.instructor,
        schedule: found.schedule || prev.schedule,
        description: found.description || ''
      }));
    }
  };

  const handleOpenEditCourse = (course) => {
    setEditingCourse(course);
    setCourseMode('CUSTOM');
    setSelectedCatalogCourseCode(course.code || '');
    setCourseForm({
      degreeProgramId: course.degreeProgramId || (activeDegree ? activeDegree.id : ''),
      code: course.code || '',
      title: course.title || '',
      department: course.department || (activeDegree ? activeDegree.department : 'Computer Science & Engineering'),
      credits: course.credits || 3,
      semester: course.semester || '1',
      section: course.section || 'Sec-A',
      instructor: course.instructor || '',
      schedule: course.schedule || 'Mon/Wed 10:00 AM',
      description: course.description || ''
    });
    setIsCourseModalOpen(true);
  };

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingCourse) {
        await api.put(`/courses/${editingCourse.id}`, courseForm);
      } else {
        await api.post('/courses', courseForm);
      }
      setIsCourseModalOpen(false);
      fetchData();
    } catch (err) {
      alert(err.message || 'Failed to save course');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCourse = async (course) => {
    if (!confirm(`Delete course '${course.code} - ${course.title}'?`)) return;
    try {
      await api.delete(`/courses/${course.id}`);
      fetchData();
    } catch (err) {
      alert(err.message || 'Failed to delete course');
    }
  };

  const totalCatalogCredits = courses.reduce((sum, c) => sum + (parseInt(c.credits, 10) || 0), 0);

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-slate-50">
      <Sidebar />

      <div className="flex-1 p-4 sm:p-8 max-w-7xl mx-auto space-y-6">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Link href="/admin" className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1">
                <ArrowLeft className="w-3.5 h-3.5" /> Command Center
              </Link>
              <span className="text-slate-300">/</span>
              <span className="text-xs font-semibold text-slate-500">Curriculum & Programs</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Degree Programs & Course Catalog
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Manage academic degree programs and configure assigned courses per semester for every curriculum.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleOpenCreateDegree}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-500/20 transition-all"
            >
              <Plus className="w-4 h-4" />
              Add Degree Program
            </button>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Degree Programs</span>
              <span className="text-xl font-extrabold text-slate-900">{degrees.length} Active</span>
            </div>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Catalog Courses</span>
              <span className="text-xl font-extrabold text-slate-900">{courses.length} Mapped</span>
            </div>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Total Units</span>
              <span className="text-xl font-extrabold text-slate-900">{totalCatalogCredits} Credit Hours</span>
            </div>
          </div>
        </div>

        {/* Main Content Layout: Degrees on Left / Courses on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Degree Programs List (4 Cols) */}
          <div className="lg:col-span-4 space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Academic Degrees ({degrees.length})
              </h2>
            </div>

            {loading ? (
              <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-400 text-xs">
                Loading programs...
              </div>
            ) : degrees.length === 0 ? (
              <div className="p-8 text-center bg-white rounded-2xl border border-dashed border-slate-200 space-y-3">
                <School className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-xs font-bold text-slate-700">No Degree Programs Added</p>
                <p className="text-[11px] text-slate-500">Create your first degree to start adding courses.</p>
                <button
                  onClick={handleOpenCreateDegree}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" /> Create Program
                </button>
              </div>
            ) : (
              degrees.map((deg) => {
                const isSelected = activeDegree?.id === deg.id;
                return (
                  <div
                    key={deg.id}
                    onClick={() => setSelectedDegreeId(deg.id)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer relative group ${
                      isSelected
                        ? 'bg-blue-50/70 border-blue-500 shadow-sm'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-mono font-bold text-[10px] px-2 py-0.5 rounded border ${
                            isSelected
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {deg.code}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500">{deg.department}</span>
                      </div>

                      <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenEditDegree(deg);
                          }}
                          className="p-1 text-slate-400 hover:text-blue-600 rounded hover:bg-slate-200/60 transition-colors"
                          title="Edit Program"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteDegree(deg);
                          }}
                          className="p-1 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 transition-colors"
                          title="Delete Program"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                      {deg.name}
                    </h3>

                    <div className="flex items-center gap-3 mt-3 pt-2.5 border-t border-slate-200/60 text-[11px] text-slate-500">
                      <span><strong>{deg.courseCount || 0}</strong> Courses</span>
                      <span>•</span>
                      <span><strong>{deg.totalSemesters || 8}</strong> Semesters</span>
                      <span>•</span>
                      <span><strong>{deg.totalCredits || 120}</strong> Credits</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Courses for Selected Degree Program (8 Cols) */}
          <div className="lg:col-span-8 space-y-4">
            {activeDegree ? (
              <>
                {/* Active Degree Banner */}
                <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono font-bold text-xs bg-blue-100 text-blue-800 px-2.5 py-0.5 rounded-full">
                          {activeDegree.code}
                        </span>
                        <span className="text-xs font-semibold text-slate-500">{activeDegree.department}</span>
                      </div>
                      <h2 className="text-lg font-extrabold text-slate-900">
                        {activeDegree.name}
                      </h2>
                    </div>

                    <button
                      onClick={handleOpenCreateCourse}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition-all self-start sm:self-auto"
                    >
                      <Plus className="w-4 h-4" />
                      Add Course to this Degree
                    </button>
                  </div>

                  {activeDegree.description && (
                    <p className="text-xs text-slate-600 mt-2 bg-slate-50 p-3 rounded-xl border border-slate-100">
                      {activeDegree.description}
                    </p>
                  )}

                  {/* Semester Filter Tabs & Search */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-4 pt-4 border-t border-slate-100">
                    <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
                      <button
                        onClick={() => setSelectedSemester('ALL')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                          selectedSemester === 'ALL'
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        All Semesters
                      </button>
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                        <button
                          key={sem}
                          onClick={() => setSelectedSemester(String(sem))}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                            selectedSemester === String(sem)
                              ? 'bg-blue-600 text-white shadow-sm'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          Sem {sem}
                        </button>
                      ))}
                    </div>

                    <div className="relative w-full sm:w-48">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search courses..."
                        className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-900 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Courses List */}
                <div className="space-y-3">
                  {displayedCourses.length === 0 ? (
                    <div className="p-10 text-center bg-white rounded-2xl border border-dashed border-slate-200 space-y-3">
                      <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
                      <p className="text-xs font-bold text-slate-700">No Courses Found</p>
                      <p className="text-[11px] text-slate-500">
                        {selectedSemester === 'ALL'
                          ? `No courses have been added to ${activeDegree.name} yet.`
                          : `No courses assigned to Semester ${selectedSemester}.`}
                      </p>
                      <button
                        onClick={handleOpenCreateCourse}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700"
                      >
                        <Plus className="w-4 h-4" /> Add Course Now
                      </button>
                    </div>
                  ) : (
                    displayedCourses.map((course) => (
                      <div
                        key={course.id}
                        className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm hover:border-slate-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1.5 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-bold text-xs bg-blue-50 text-blue-700 px-2.5 py-0.5 rounded border border-blue-200">
                              {course.code}
                            </span>
                            <span className="text-[11px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                              Semester {course.semester || 1}
                            </span>
                            <span className="text-[11px] font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                              {course.credits || 3} Units
                            </span>
                            <span className="text-[11px] font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                              {course.section || 'Sec-A'}
                            </span>
                          </div>

                          <h3 className="text-sm font-bold text-slate-900 leading-tight">
                            {course.title}
                          </h3>

                          {course.description && (
                            <p className="text-xs text-slate-500 line-clamp-1">{course.description}</p>
                          )}

                          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 pt-1">
                            <div className="flex items-center gap-1.5">
                              <User className="w-3.5 h-3.5 text-slate-400" />
                              <span>{course.instructor || 'Faculty Advisor'}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-slate-400" />
                              <span>{course.schedule || 'Mon/Wed 10:00 AM'}</span>
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2 self-end sm:self-center">
                          <button
                            onClick={() => handleOpenEditCourse(course)}
                            className="p-2 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-xl transition-colors"
                            title="Edit Course"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteCourse(course)}
                            className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                            title="Delete Course"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </>
            ) : (
              <div className="p-12 text-center bg-white rounded-2xl border border-dashed border-slate-200">
                <GraduationCap className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <h3 className="text-sm font-bold text-slate-700">No Degree Selected</h3>
                <p className="text-xs text-slate-400 mt-1">Please add or select a degree program on the left.</p>
              </div>
            )}
          </div>
        </div>

        {/* CREATE / EDIT DEGREE MODAL */}
        <Modal
          isOpen={isDegreeModalOpen}
          onClose={() => setIsDegreeModalOpen(false)}
          title={editingDegree ? 'Edit Degree Program' : 'Add New Degree Program'}
        >
          <form onSubmit={handleSaveDegree} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Degree Program Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Bachelor of Science in Computer Science"
                value={degreeForm.name}
                onChange={(e) => setDegreeForm({ ...degreeForm, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Program Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. BSCS, MSAI"
                  value={degreeForm.code}
                  onChange={(e) => setDegreeForm({ ...degreeForm, code: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white uppercase font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Computer Science & Engineering"
                  value={degreeForm.department}
                  onChange={(e) => setDegreeForm({ ...degreeForm, department: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Duration (Years)</label>
                <input
                  type="number"
                  min="1"
                  max="6"
                  required
                  value={degreeForm.durationYears}
                  onChange={(e) => setDegreeForm({ ...degreeForm, durationYears: parseInt(e.target.value, 10) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Total Semesters</label>
                <input
                  type="number"
                  min="1"
                  max="12"
                  required
                  value={degreeForm.totalSemesters}
                  onChange={(e) => setDegreeForm({ ...degreeForm, totalSemesters: parseInt(e.target.value, 10) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Total Credits</label>
                <input
                  type="number"
                  min="30"
                  max="240"
                  required
                  value={degreeForm.totalCredits}
                  onChange={(e) => setDegreeForm({ ...degreeForm, totalCredits: parseInt(e.target.value, 10) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Program Description (Optional)</label>
              <textarea
                rows={3}
                placeholder="Overview of the curriculum, core competencies, and career tracks..."
                value={degreeForm.description}
                onChange={(e) => setDegreeForm({ ...degreeForm, description: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsDegreeModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : editingDegree ? 'Update Degree' : 'Create Degree'}
              </button>
            </div>
          </form>
        </Modal>

        {/* CREATE / EDIT COURSE MODAL */}
        <Modal
          isOpen={isCourseModalOpen}
          onClose={() => setIsCourseModalOpen(false)}
          title={editingCourse ? 'Edit Course Record' : `Add Course to ${activeDegree?.name || 'Degree Program'}`}
        >
          {/* Mode Selector (Only shown when adding new course) */}
          {!editingCourse && (
            <div className="flex rounded-xl bg-slate-100 p-1 border border-slate-200 mb-4">
              <button
                type="button"
                onClick={() => setCourseMode('EXISTING')}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  courseMode === 'EXISTING'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                Choose Existing Catalog Course ({uniqueCatalogCourses.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setCourseMode('CUSTOM');
                  setSelectedCatalogCourseCode('');
                }}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  courseMode === 'CUSTOM'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                Create Brand New Course
              </button>
            </div>
          )}

          <form onSubmit={handleSaveCourse} className="space-y-4">
            {/* Target Degree Program */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Degree Program</label>
              <select
                required
                value={courseForm.degreeProgramId}
                onChange={(e) => setCourseForm({ ...courseForm, degreeProgramId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white font-semibold"
              >
                <option value="">-- Choose Degree Program --</option>
                {degrees.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </select>
            </div>

            {/* EXISTING CATALOG MODE */}
            {!editingCourse && courseMode === 'EXISTING' ? (
              <div className="space-y-4 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Select Existing Course from Catalog
                  </label>
                  <select
                    required
                    value={selectedCatalogCourseCode}
                    onChange={(e) => handleSelectExistingCourse(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-blue-300 bg-blue-50/60 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 font-semibold"
                  >
                    <option value="">-- Select an Existing Course ({uniqueCatalogCourses.length} available) --</option>
                    {uniqueCatalogCourses.map((c) => (
                      <option key={c.id || c.code} value={c.code}>
                        {c.code}: {c.title} ({c.credits || 3} Credits • {c.department})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Selected Course Preview Card */}
                {selectedCatalogCourseCode ? (
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-xs bg-blue-600 text-white px-2.5 py-0.5 rounded">
                        {courseForm.code}
                      </span>
                      <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                        {courseForm.credits} Credit Units
                      </span>
                    </div>

                    <h4 className="text-xs font-bold text-slate-900">{courseForm.title}</h4>
                    <p className="text-[11px] text-slate-500">{courseForm.department}</p>

                    {courseForm.description && (
                      <p className="text-[11px] text-slate-600 italic line-clamp-2 pt-1 border-t border-slate-200">
                        "{courseForm.description}"
                      </p>
                    )}

                    <div className="pt-2 flex items-center justify-between text-[11px] text-slate-500">
                      <span>Instructor: <strong>{courseForm.instructor || 'Faculty Advisor'}</strong></span>
                      <span>Schedule: {courseForm.schedule || 'Mon/Wed 10:00 AM'}</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs flex items-center gap-2">
                    <BookOpen className="w-4 h-4 flex-shrink-0 text-amber-600" />
                    <span>Choose an existing course above to link it to this degree program.</span>
                  </div>
                )}

                {/* Target Semester & Section for this Degree */}
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Assign to Semester (1-8)
                    </label>
                    <select
                      value={courseForm.semester}
                      onChange={(e) => setCourseForm({ ...courseForm, semester: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white font-semibold"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                        <option key={s} value={String(s)}>Semester {s}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Section Code</label>
                    <input
                      type="text"
                      placeholder="e.g. Sec-A, Sec-B"
                      value={courseForm.section}
                      onChange={(e) => setCourseForm({ ...courseForm, section: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Instructor (Optional Override)</label>
                    <input
                      type="text"
                      placeholder="e.g. Dr. Alan Turing"
                      value={courseForm.instructor}
                      onChange={(e) => setCourseForm({ ...courseForm, instructor: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Class Schedule (Optional Override)</label>
                    <input
                      type="text"
                      placeholder="e.g. Mon/Wed 10:00 AM"
                      value={courseForm.schedule}
                      onChange={(e) => setCourseForm({ ...courseForm, schedule: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                    />
                  </div>
                </div>
              </div>
            ) : (
              /* CUSTOM / EDIT FORM MODE */
              <div className="space-y-4">
                {/* Quick Auto-fill dropdown if creating custom */}
                {!editingCourse && uniqueCatalogCourses.length > 0 && (
                  <div className="p-2.5 bg-blue-50/70 border border-blue-200 rounded-xl flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-blue-800 flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                      Quick fill from existing:
                    </span>
                    <select
                      value=""
                      onChange={(e) => handleSelectExistingCourse(e.target.value)}
                      className="text-xs py-1 px-2.5 rounded-lg border border-blue-300 bg-white text-slate-800"
                    >
                      <option value="">-- Select to Auto-Fill --</option>
                      {uniqueCatalogCourses.map((c) => (
                        <option key={c.id || c.code} value={c.code}>
                          {c.code}: {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Course Code</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. CS-101, DS-204"
                      value={courseForm.code}
                      onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white font-mono uppercase"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Semester</label>
                    <select
                      value={courseForm.semester}
                      onChange={(e) => setCourseForm({ ...courseForm, semester: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                        <option key={s} value={String(s)}>Semester {s}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Course Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Data Structures & Algorithm Design"
                    value={courseForm.title}
                    onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Credit Units</label>
                    <input
                      type="number"
                      min="1"
                      max="6"
                      required
                      value={courseForm.credits}
                      onChange={(e) => setCourseForm({ ...courseForm, credits: parseInt(e.target.value, 10) })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Section Code</label>
                    <input
                      type="text"
                      placeholder="e.g. Sec-A, Sec-B"
                      value={courseForm.section}
                      onChange={(e) => setCourseForm({ ...courseForm, section: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Instructor Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Dr. Ada Lovelace"
                      value={courseForm.instructor}
                      onChange={(e) => setCourseForm({ ...courseForm, instructor: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Class Schedule</label>
                    <input
                      type="text"
                      placeholder="e.g. Mon/Wed 10:00 AM"
                      value={courseForm.schedule}
                      onChange={(e) => setCourseForm({ ...courseForm, schedule: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Course Description (Optional)</label>
                  <textarea
                    rows={2}
                    placeholder="Topics covered, lab assignments, and prerequisites..."
                    value={courseForm.description}
                    onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 bg-white"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsCourseModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || (!editingCourse && courseMode === 'EXISTING' && !selectedCatalogCourseCode)}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-all shadow-sm shadow-blue-500/20"
              >
                {saving
                  ? 'Saving...'
                  : editingCourse
                  ? 'Update Course'
                  : courseMode === 'EXISTING'
                  ? 'Add Selected Course to Degree'
                  : 'Add New Course'}
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </div>
  );
}
