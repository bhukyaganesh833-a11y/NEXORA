import React, { useState } from 'react';
import { StudentApplication, InternshipTrack, LearningTeam } from '../../types';
import { StorageService } from '../../services/storage';
import { 
  GraduationCap, 
  Plus, 
  Search, 
  CheckCircle2, 
  X, 
  Clock, 
  Github, 
  Globe, 
  UserCheck, 
  ChevronRight,
  BookOpen
} from 'lucide-react';

interface StudentApplicationsProps {
  applications: StudentApplication[];
  teams: LearningTeam[];
  onRefresh: () => void;
}

export const StudentApplications: React.FC<StudentApplicationsProps> = ({
  applications,
  teams,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | StudentApplication['status']>('all');
  const [selectedApp, setSelectedApp] = useState<StudentApplication | null>(null);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [assignedPodId, setAssignedPodId] = useState('');

  // Application Form State
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    university: '',
    graduationYear: 2026,
    track: 'agentic_systems' as InternshipTrack,
    githubUrl: '',
    portfolioUrl: '',
    statement: '',
    skillsInput: 'TypeScript, Python, PyTorch, LangChain, Vector Search',
  });

  const filtered = applications.filter((app) => {
    const matchesSearch =
      app.fullName.toLowerCase().includes(search.toLowerCase()) ||
      app.university.toLowerCase().includes(search.toLowerCase()) ||
      app.email.toLowerCase().includes(search.toLowerCase()) ||
      app.statement.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || app.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const trackLabels: Record<InternshipTrack, string> = {
    agentic_systems: 'Autonomous Agentic Systems',
    fullstack_ai: 'Full-Stack AI & UX Engineering',
    llm_eval: 'Automated LLM Evaluation',
    data_engineering: 'Vector Search & Data Systems',
    web_engineering: 'Web Engineering & Scalable Systems',
  };

  const handleSubmitApplication = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName || !formData.email || !formData.university || !formData.githubUrl) return;

    StorageService.addApplication({
      fullName: formData.fullName,
      email: formData.email,
      university: formData.university,
      graduationYear: Number(formData.graduationYear) || 2026,
      track: formData.track,
      githubUrl: formData.githubUrl,
      portfolioUrl: formData.portfolioUrl || undefined,
      statement: formData.statement,
      skills: formData.skillsInput.split(',').map((s) => s.trim()).filter(Boolean),
    });

    setFormData({
      fullName: '',
      email: '',
      university: '',
      graduationYear: 2026,
      track: 'agentic_systems',
      githubUrl: '',
      portfolioUrl: '',
      statement: '',
      skillsInput: 'TypeScript, Python, PyTorch, LangChain, Vector Search',
    });
    setShowApplyModal(false);
    onRefresh();
  };

  const handleUpdateStatus = (appId: string, status: StudentApplication['status'], notes?: string) => {
    StorageService.updateApplicationStatus(appId, status, notes);
    
    // If accepted and pod is selected, add to pod
    if (status === 'accepted' && assignedPodId && selectedApp) {
      StorageService.addStudentToPod(assignedPodId, selectedApp.fullName);
    }

    onRefresh();
    if (selectedApp && selectedApp.id === appId) {
      setSelectedApp({ ...selectedApp, status, reviewNotes: notes ?? selectedApp.reviewNotes });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white font-sans flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <span>Student Applications &amp; Admissions Pipeline</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Intake pipeline for student engineering fellows across specialized AI disciplines.
          </p>
        </div>

        <button
          onClick={() => setShowApplyModal(true)}
          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-medium text-xs flex items-center gap-1.5 transition-colors shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>Submit Student Application</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by student name, university, track, or statement..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-600"
          />
        </div>

        {/* Status Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {(['all', 'submitted', 'under_review', 'interview_scheduled', 'accepted', 'rejected'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 text-xs font-medium rounded-full transition-all whitespace-nowrap capitalize ${
                statusFilter === st
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Applications Cards Grid or Clean Empty State */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-12 text-center space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div className="max-w-md mx-auto">
            <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
              {applications.length === 0 ? 'No Student Applications Recorded' : 'No Applications Match Filter'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              {applications.length === 0
                ? 'Zero fake students policy is active. Prospective interns can submit authentic candidate applications via "Submit Student Application".'
                : 'Try adjusting your search criteria or switching the filter tab.'}
            </p>
          </div>
          {applications.length === 0 && (
            <button
              onClick={() => setShowApplyModal(true)}
              className="px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:hover:bg-emerald-900 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Submit First Application</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((app) => (
            <div
              key={app.id}
              onClick={() => setSelectedApp(app)}
              className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-emerald-400/80 dark:hover:border-emerald-600 rounded-2xl p-5 sm:p-6 shadow-xs hover:shadow-md transition-all cursor-pointer group"
            >
              {/* Top Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                    {app.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <span className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 transition-colors">
                      {app.fullName}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      {app.university} · Class of {app.graduationYear}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-semibold">
                    {trackLabels[app.track]}
                  </span>
                  <span
                    className={`text-[11px] font-mono px-2.5 py-0.5 rounded-full capitalize font-semibold ${
                      app.status === 'accepted'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                        : app.status === 'interview_scheduled'
                        ? 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300'
                        : app.status === 'under_review'
                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                        : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                    }`}
                  >
                    {app.status.replace('_', ' ')}
                  </span>
                </div>
              </div>

              {/* Middle Row: Admissions Journey Timeline */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center py-5">
                <div className="lg:col-span-8 space-y-4">
                  <div className="relative flex items-center justify-between">
                    <div className="absolute left-3 right-3 top-2.5 h-0.5 bg-slate-200 dark:bg-slate-700 -z-0" />

                    <div className="relative z-10 text-center">
                      <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] mx-auto">✓</div>
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block mt-1">Applied</span>
                      <span className="text-[10px] text-slate-400 font-mono tabular-nums">{new Date(app.appliedAt).toLocaleDateString()}</span>
                    </div>

                    <div className="relative z-10 text-center">
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] mx-auto ${
                        app.status !== 'submitted' ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-500'
                      }`}>
                        {app.status !== 'submitted' ? '✓' : '2'}
                      </div>
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block mt-1">Screening</span>
                      <span className="text-[10px] text-slate-400">Review</span>
                    </div>

                    <div className="relative z-10 text-center">
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] mx-auto ${
                        app.status === 'interview_scheduled' || app.status === 'accepted' ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-500'
                      }`}>
                        {app.status === 'interview_scheduled' || app.status === 'accepted' ? '✓' : '3'}
                      </div>
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block mt-1">Interview</span>
                      <span className="text-[10px] text-slate-400">Technical</span>
                    </div>

                    <div className="relative z-10 text-center">
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] mx-auto ${
                        app.status === 'accepted' ? 'bg-emerald-600 text-white ring-4 ring-emerald-100' : 'bg-slate-200 dark:bg-slate-700 text-slate-500'
                      }`}>
                        {app.status === 'accepted' ? '★' : '4'}
                      </div>
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block mt-1">Admitted</span>
                      <span className="text-[10px] text-slate-400">Pod Assigned</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed bg-slate-50 dark:bg-slate-850 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                    "{app.statement}"
                  </p>
                </div>

                {/* Right: Code Links & Select Button */}
                <div className="lg:col-span-4 flex flex-col sm:items-end justify-center space-y-3 pt-3 lg:pt-0 lg:border-l lg:border-slate-100 dark:lg:border-slate-800 lg:pl-6">
                  <div className="flex items-center gap-3">
                    <a
                      href={app.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-xs font-mono text-slate-600 hover:text-emerald-600 flex items-center gap-1"
                    >
                      <Github className="w-3.5 h-3.5" />
                      <span>GitHub</span>
                    </a>
                    {app.portfolioUrl && (
                      <a
                        href={app.portfolioUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-xs font-mono text-slate-600 hover:text-emerald-600 flex items-center gap-1"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>Portfolio</span>
                      </a>
                    )}
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedApp(app);
                    }}
                    className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-medium text-xs transition-colors shadow-xs"
                  >
                    Select Candidate
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Application Detail & Review Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block mb-1">
                  Candidate ID: {selectedApp.id}
                </span>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">{selectedApp.fullName}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {selectedApp.university} · Class of {selectedApp.graduationYear}
                </p>
              </div>

              <button
                onClick={() => setSelectedApp(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/80 dark:border-slate-800">
                  <span className="text-slate-400 text-[11px] block font-mono">Curriculum Track</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold block mt-1">
                    {trackLabels[selectedApp.track]}
                  </span>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/80 dark:border-slate-800">
                  <span className="text-slate-400 text-[11px] block font-mono">Portfolio &amp; Code Links</span>
                  <div className="flex items-center gap-3 mt-1.5">
                    <a
                      href={selectedApp.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline flex items-center gap-1 font-mono text-[11px]"
                    >
                      <Github className="w-3.5 h-3.5" />
                      <span>GitHub</span>
                    </a>
                    {selectedApp.portfolioUrl && (
                      <a
                        href={selectedApp.portfolioUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-600 hover:underline flex items-center gap-1 font-mono text-[11px]"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>Portfolio</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-1">
                <span className="text-slate-400 font-medium block">Statement of Purpose &amp; Motivation:</span>
                <p className="text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">{selectedApp.statement}</p>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-400 text-[11px] block font-mono mb-1.5">Declared Technical Skills:</span>
                <div className="flex flex-wrap gap-1 text-slate-700 dark:text-slate-300 text-[11px]">
                  {selectedApp.skills.map((skill, i) => (
                    <React.Fragment key={skill}>
                      <span>{skill}</span>
                      {i < selectedApp.skills.length - 1 && <span aria-hidden="true" className="text-slate-400">·</span>}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              {/* Admissions Decision */}
              <div className="p-4 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-3">
                <span className="text-slate-900 dark:text-slate-200 font-bold block text-xs">
                  Admissions Decision &amp; Pod Assignment:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-500 text-[11px] block mb-1">Update Status</label>
                    <select
                      value={selectedApp.status}
                      onChange={(e) => handleUpdateStatus(selectedApp.id, e.target.value as StudentApplication['status'])}
                      className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs rounded-lg px-2.5 py-1.5 text-slate-800 dark:text-slate-200"
                    >
                      <option value="submitted">Submitted</option>
                      <option value="under_review">Under Review</option>
                      <option value="interview_scheduled">Interview Scheduled</option>
                      <option value="accepted">Accepted</option>
                      <option value="rejected">Declined</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-slate-500 text-[11px] block mb-1">Assign to Learning Pod (if accepted)</label>
                    <select
                      value={assignedPodId}
                      onChange={(e) => setAssignedPodId(e.target.value)}
                      className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs rounded-lg px-2.5 py-1.5 text-slate-800 dark:text-slate-200"
                    >
                      <option value="">-- Choose Pod --</option>
                      {teams.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.podName} ({t.track})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
              <span className="text-[11px] text-slate-400 font-mono">
                Applied on: {new Date(selectedApp.appliedAt).toLocaleDateString()}
              </span>

              <div className="flex items-center gap-2">
                {selectedApp.status !== 'accepted' && (
                  <button
                    onClick={() => handleUpdateStatus(selectedApp.id, 'accepted', 'Accepted into internship cohort')}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs rounded-xl transition-colors flex items-center gap-1.5 shadow-xs"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Accept Candidate</span>
                  </button>
                )}
                <button
                  onClick={() => setSelectedApp(null)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-xs rounded-xl transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Apply Modal */}
      {showApplyModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Apply to NEXORA AI Internship</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Join our advanced apprentice incubator program.</p>
              </div>
              <button
                onClick={() => setShowApplyModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitApplication} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Alex Morgan"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Student Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="alex@stanford.edu"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">University / Institute *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Stanford University"
                    value={formData.university}
                    onChange={(e) => setFormData({ ...formData, university: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Graduation Year</label>
                  <input
                    type="number"
                    min="2024"
                    max="2030"
                    value={formData.graduationYear}
                    onChange={(e) => setFormData({ ...formData, graduationYear: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Curriculum Track</label>
                <select
                  value={formData.track}
                  onChange={(e) => setFormData({ ...formData, track: e.target.value as InternshipTrack })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                >
                  <option value="agentic_systems">Autonomous Agentic Systems</option>
                  <option value="fullstack_ai">Full-Stack AI &amp; UX Engineering</option>
                  <option value="llm_eval">Automated LLM Evaluation &amp; Safety</option>
                  <option value="data_engineering">Vector Search &amp; Distributed Data</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">GitHub Profile URL *</label>
                  <input
                    type="url"
                    required
                    placeholder="https://github.com/username"
                    value={formData.githubUrl}
                    onChange={(e) => setFormData({ ...formData, githubUrl: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Portfolio Link</label>
                  <input
                    type="url"
                    placeholder="https://alexmorgan.dev"
                    value={formData.portfolioUrl}
                    onChange={(e) => setFormData({ ...formData, portfolioUrl: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Skills (comma-separated)</label>
                <input
                  type="text"
                  value={formData.skillsInput}
                  onChange={(e) => setFormData({ ...formData, skillsInput: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Statement of Purpose *</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Why do you want to build autonomous systems at NEXORA AI? Mention projects you have built..."
                  value={formData.statement}
                  onChange={(e) => setFormData({ ...formData, statement: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowApplyModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-medium"
                >
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
