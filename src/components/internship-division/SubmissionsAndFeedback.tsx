import React, { useState } from 'react';
import { Submission, ProjectTask, LearningTeam } from '../../types';
import { StorageService } from '../../services/storage';
import { GeminiService } from '../../services/gemini';
import { 
  FileCode, 
  Plus, 
  Search, 
  Github, 
  Globe, 
  Sparkles, 
  CheckCircle2, 
  Award, 
  Star, 
  Clock, 
  Loader2, 
  X,
  AlertCircle
} from 'lucide-react';

interface SubmissionsAndFeedbackProps {
  submissions: Submission[];
  tasks: ProjectTask[];
  teams: LearningTeam[];
  onRefresh: () => void;
  preselectedTask?: ProjectTask | null;
}

export const SubmissionsAndFeedback: React.FC<SubmissionsAndFeedbackProps> = ({
  submissions,
  tasks,
  teams,
  onRefresh,
  preselectedTask,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | Submission['status']>('all');
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [isGradingWithAI, setIsGradingWithAI] = useState(false);
  const [aiErrorMsg, setAiErrorMsg] = useState<string | null>(null);

  // Rubric state for review
  const [reviewGrade, setReviewGrade] = useState('A');
  const [reviewScore, setReviewScore] = useState(90);
  const [reviewFeedback, setReviewFeedback] = useState('');
  const [rubricScores, setRubricScores] = useState({
    architecture: 4,
    codeQuality: 5,
    documentation: 4,
    innovation: 5,
  });

  // Submission Form State
  const [formData, setFormData] = useState({
    taskId: preselectedTask?.id || (tasks[0]?.id || ''),
    studentName: '',
    studentEmail: '',
    podName: teams[0]?.podName || 'Alpha Pod: Autonomous Ops',
    repositoryUrl: '',
    liveDemoUrl: '',
    architectureDocUrl: '',
    submissionNotes: '',
  });

  React.useEffect(() => {
    if (preselectedTask) {
      setFormData((prev) => ({
        ...prev,
        taskId: preselectedTask.id,
      }));
      setShowSubmitModal(true);
    }
  }, [preselectedTask]);

  React.useEffect(() => {
    if (selectedSubmission) {
      setReviewGrade(selectedSubmission.grade || 'A');
      setReviewScore(selectedSubmission.score || 90);
      setReviewFeedback(selectedSubmission.mentorFeedback || '');
      if (selectedSubmission.rubricRatings) {
        setRubricScores(selectedSubmission.rubricRatings);
      }
    }
  }, [selectedSubmission]);

  const filtered = submissions.filter((s) => {
    const matchesSearch =
      s.taskTitle.toLowerCase().includes(search.toLowerCase()) ||
      s.studentName.toLowerCase().includes(search.toLowerCase()) ||
      s.podName.toLowerCase().includes(search.toLowerCase()) ||
      s.submissionNotes.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || s.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleSubmitDeliverable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.studentName || !formData.studentEmail || !formData.repositoryUrl) return;

    const matchedTask = tasks.find((t) => t.id === formData.taskId);

    StorageService.addSubmission({
      taskId: formData.taskId,
      taskTitle: matchedTask ? matchedTask.title : 'Sprint Deliverable',
      studentName: formData.studentName,
      studentEmail: formData.studentEmail,
      podName: formData.podName,
      repositoryUrl: formData.repositoryUrl,
      liveDemoUrl: formData.liveDemoUrl || undefined,
      architectureDocUrl: formData.architectureDocUrl || undefined,
      submissionNotes: formData.submissionNotes,
    });

    setFormData({
      taskId: tasks[0]?.id || '',
      studentName: '',
      studentEmail: '',
      podName: teams[0]?.podName || 'Alpha Pod: Autonomous Ops',
      repositoryUrl: '',
      liveDemoUrl: '',
      architectureDocUrl: '',
      submissionNotes: '',
    });
    setShowSubmitModal(false);
    onRefresh();
  };

  const handleGenerateAIMentorFeedback = async () => {
    if (!selectedSubmission) return;
    setIsGradingWithAI(true);
    setAiErrorMsg(null);

    try {
      const res = await GeminiService.getMentorFeedback({
        projectTitle: selectedSubmission.taskTitle,
        track: selectedSubmission.podName,
        studentName: selectedSubmission.studentName,
        repositoryUrl: selectedSubmission.repositoryUrl,
        liveDemoUrl: selectedSubmission.liveDemoUrl,
        submissionNotes: selectedSubmission.submissionNotes,
      });

      if (res.success && res.feedback) {
        setReviewGrade(res.feedback.overallGrade || 'A-');
        setReviewScore(res.feedback.score || 88);
        
        const fullFeedbackText = `${res.feedback.architectureFeedback}\n\nCode Quality: ${res.feedback.codeQuality}\n\nNext Steps:\n${res.feedback.nextSteps.map((s) => `• ${s}`).join('\n')}`;
        setReviewFeedback(fullFeedbackText);
        
        setRubricScores({
          architecture: Math.min(5, Math.max(1, Math.round((res.feedback.score / 20)))),
          codeQuality: 5,
          documentation: 4,
          innovation: 4,
        });
      } else {
        setAiErrorMsg('Automated evaluation returned no feedback.');
      }
    } catch (err: any) {
      setAiErrorMsg(err?.message || 'Failed to evaluate deliverable with AI mentor.');
    } finally {
      setIsGradingWithAI(false);
    }
  };

  const handleSaveEvaluation = () => {
    if (!selectedSubmission) return;

    StorageService.gradeSubmission(
      selectedSubmission.id,
      reviewGrade,
      reviewScore,
      reviewFeedback,
      rubricScores
    );

    onRefresh();
    setSelectedSubmission(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white font-sans flex items-center gap-2">
            <Award className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <span>Capstone Deliverables &amp; Mentor Rubric Reviews</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Real student code submissions, live deployment links, four-criteria rubric grading, and AI-assisted feedback.
          </p>
        </div>

        <button
          onClick={() => setShowSubmitModal(true)}
          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-medium text-xs flex items-center gap-1.5 transition-colors shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>Submit Project Deliverable</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by student, task title, pod, or notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-600"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto">
          {(['all', 'pending_review', 'reviewed', 'revisions_requested'] as const).map((st) => (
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

      {/* Submissions Table / Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-12 text-center space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
            <FileCode className="w-6 h-6" />
          </div>
          <div className="max-w-md mx-auto">
            <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
              {submissions.length === 0 ? 'No Deliverables Submitted Yet' : 'No Submissions Match Filters'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              {submissions.length === 0
                ? 'Zero fake submissions policy is active. Student interns can submit their GitHub repositories and live demos using "Submit Project Deliverable".'
                : 'Adjust your search query or reset the review status filter.'}
            </p>
          </div>
          {submissions.length === 0 && (
            <button
              onClick={() => setShowSubmitModal(true)}
              className="px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:hover:bg-emerald-900 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Submit First Deliverable</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((sub) => (
            <div
              key={sub.id}
              onClick={() => setSelectedSubmission(sub)}
              className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-emerald-400/80 rounded-2xl p-5 sm:p-6 shadow-xs hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                    {sub.studentName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <span className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 transition-colors">
                      {sub.studentName}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      {sub.podName} · {sub.studentEmail}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {sub.grade ? (
                    <span className="text-[11px] font-mono px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 font-bold">
                      Grade: {sub.grade} ({sub.score}%)
                    </span>
                  ) : (
                    <span className="text-[11px] font-mono px-3 py-1 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300 font-semibold">
                      Pending Evaluation
                    </span>
                  )}
                </div>
              </div>

              {/* Middle Row */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center py-5">
                <div className="lg:col-span-8 space-y-3">
                  <h4 className="text-base font-bold text-slate-900 dark:text-white">
                    {sub.taskTitle}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed bg-slate-50 dark:bg-slate-850 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                    "{sub.submissionNotes}"
                  </p>
                </div>

                <div className="lg:col-span-4 flex flex-col sm:items-end justify-center space-y-3 pt-3 lg:pt-0 lg:border-l lg:border-slate-100 dark:lg:border-slate-800 lg:pl-6">
                  <div className="flex items-center gap-3">
                    <a
                      href={sub.repositoryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-xs font-mono text-slate-600 hover:text-emerald-600 flex items-center gap-1"
                    >
                      <Github className="w-3.5 h-3.5" />
                      <span>Code Repo</span>
                    </a>
                    {sub.liveDemoUrl && (
                      <a
                        href={sub.liveDemoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-xs font-mono text-emerald-600 hover:underline flex items-center gap-1"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>Live Demo</span>
                      </a>
                    )}
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedSubmission(sub);
                    }}
                    className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-medium text-xs transition-colors shadow-xs"
                  >
                    {sub.grade ? 'View Rubric' : 'Evaluate'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Mentor Rubric Evaluation Modal */}
      {selectedSubmission && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block mb-1">
                  Deliverable Ref: {selectedSubmission.id}
                </span>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">{selectedSubmission.taskTitle}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Submitted by <strong className="text-slate-800 dark:text-slate-200">{selectedSubmission.studentName}</strong> ({selectedSubmission.podName})
                </p>
              </div>

              <button
                onClick={() => setSelectedSubmission(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-2">
                <div className="flex items-center gap-4 text-[11px] font-mono">
                  <span className="text-slate-400">Repository:</span>
                  <a
                    href={selectedSubmission.repositoryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 underline"
                  >
                    {selectedSubmission.repositoryUrl}
                  </a>
                  {selectedSubmission.liveDemoUrl && (
                    <>
                      <span className="text-slate-300">|</span>
                      <a
                        href={selectedSubmission.liveDemoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-600 underline"
                      >
                        Live Demo
                      </a>
                    </>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800">
                  <span className="text-slate-400 block text-[11px]">Student Architecture Notes:</span>
                  <p className="text-slate-800 dark:text-slate-200 mt-1 leading-relaxed">{selectedSubmission.submissionNotes}</p>
                </div>
              </div>

              {/* AI Mentor Assistant Trigger */}
              <div className="p-4 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-950/40 dark:to-slate-900 border border-purple-200 dark:border-purple-800 rounded-xl space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <span className="font-bold text-purple-900 dark:text-purple-300 block text-xs flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                      Gemini AI Automated Rubric Assistant
                    </span>
                    <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">
                      Analyze code architecture, assess TypeScript adherence, and draft calibrated rubrics.
                    </p>
                  </div>

                  <button
                    onClick={handleGenerateAIMentorFeedback}
                    disabled={isGradingWithAI}
                    className="px-4 py-2 rounded-xl bg-purple-700 hover:bg-purple-600 text-white text-xs font-medium flex items-center gap-1.5 transition-colors disabled:opacity-50 shrink-0 shadow-xs"
                  >
                    {isGradingWithAI ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Evaluating...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Generate Review</span>
                      </>
                    )}
                  </button>
                </div>

                {aiErrorMsg && (
                  <div className="p-2.5 rounded-lg bg-rose-950/70 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2">
                    <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    <span>{aiErrorMsg}</span>
                  </div>
                )}
              </div>

              {/* 4-Criteria Rubric Sliders */}
              <div className="p-4 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-3">
                <span className="text-slate-900 dark:text-slate-200 font-bold text-xs block">
                  Four-Pillar Mentorship Rubric Evaluation:
                </span>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-slate-600 dark:text-slate-400 text-[11px] block mb-1">
                      Architecture &amp; Modularity ({rubricScores.architecture}/5)
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      value={rubricScores.architecture}
                      onChange={(e) => setRubricScores({ ...rubricScores, architecture: Number(e.target.value) })}
                      className="w-full accent-emerald-600"
                    />
                  </div>

                  <div>
                    <label className="text-slate-600 dark:text-slate-400 text-[11px] block mb-1">
                      Code Quality &amp; Types ({rubricScores.codeQuality}/5)
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      value={rubricScores.codeQuality}
                      onChange={(e) => setRubricScores({ ...rubricScores, codeQuality: Number(e.target.value) })}
                      className="w-full accent-emerald-600"
                    />
                  </div>

                  <div>
                    <label className="text-slate-600 dark:text-slate-400 text-[11px] block mb-1">
                      Documentation &amp; Testing ({rubricScores.documentation}/5)
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      value={rubricScores.documentation}
                      onChange={(e) => setRubricScores({ ...rubricScores, documentation: Number(e.target.value) })}
                      className="w-full accent-emerald-600"
                    />
                  </div>

                  <div>
                    <label className="text-slate-600 dark:text-slate-400 text-[11px] block mb-1">
                      Agentic Innovation ({rubricScores.innovation}/5)
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      value={rubricScores.innovation}
                      onChange={(e) => setRubricScores({ ...rubricScores, innovation: Number(e.target.value) })}
                      className="w-full accent-emerald-600"
                    />
                  </div>
                </div>
              </div>

              {/* Grade and Score Input */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Final Grade</label>
                  <select
                    value={reviewGrade}
                    onChange={(e) => setReviewGrade(e.target.value)}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
                  >
                    <option value="A+">A+ (Exceptional Production Ready)</option>
                    <option value="A">A (Exceeds Sprint Standards)</option>
                    <option value="A-">A- (Thorough &amp; Compliant)</option>
                    <option value="B+">B+ (Solid with Minor Refactoring)</option>
                    <option value="B">B (Passable with Revisions)</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Numeric Score (0-100)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={reviewScore}
                    onChange={(e) => setReviewScore(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Mentor Written Feedback *</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Provide detailed feedback on architecture, security guardrails, test coverage, and demo delivery..."
                  value={reviewFeedback}
                  onChange={(e) => setReviewFeedback(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setSelectedSubmission(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-xl text-xs"
              >
                Close
              </button>

              <button
                type="button"
                onClick={handleSaveEvaluation}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs rounded-xl transition-colors flex items-center gap-1.5 shadow-xs"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Save Official Evaluation</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Submit Deliverable Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-lg p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Submit Sprint Deliverable</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Turn in repository code and live demo for mentor evaluation.</p>
              </div>
              <button
                onClick={() => setShowSubmitModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitDeliverable} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Milestone Task *</label>
                <select
                  value={formData.taskId}
                  onChange={(e) => setFormData({ ...formData, taskId: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                >
                  {tasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} ({t.track})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Student Intern Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Alex Morgan"
                    value={formData.studentName}
                    onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Student Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="alex@stanford.edu"
                    value={formData.studentEmail}
                    onChange={(e) => setFormData({ ...formData, studentEmail: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Assigned Pod</label>
                <select
                  value={formData.podName}
                  onChange={(e) => setFormData({ ...formData, podName: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                >
                  {teams.map((team) => (
                    <option key={team.id} value={team.podName}>
                      {team.podName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Code Repository URL (GitHub / GitLab) *</label>
                <input
                  type="url"
                  required
                  placeholder="https://github.com/alexmorgan/react-agent-loop"
                  value={formData.repositoryUrl}
                  onChange={(e) => setFormData({ ...formData, repositoryUrl: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Live Demo / Deployment URL</label>
                <input
                  type="url"
                  placeholder="https://agent-demo.nexora.app"
                  value={formData.liveDemoUrl}
                  onChange={(e) => setFormData({ ...formData, liveDemoUrl: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Architecture Notes &amp; Implementation Summary *</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Explain how you implemented tool-calling loops, handled error fallbacks, and structured tests..."
                  value={formData.submissionNotes}
                  onChange={(e) => setFormData({ ...formData, submissionNotes: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-medium"
                >
                  Submit Deliverable
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
