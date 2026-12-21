import React, { useState } from 'react';
import { SoftwareProject, ClientFeedbackItem } from '../../types';
import { StorageService } from '../../services/storage';
import { 
  Users, 
  Plus, 
  Send, 
  CheckCircle2, 
  Clock, 
  Star, 
  MessageSquare, 
  FileText, 
  Sparkles, 
  ArrowRight, 
  Layers, 
  ShieldCheck, 
  AlertCircle 
} from 'lucide-react';

interface ClientWorkspaceProps {
  projects: SoftwareProject[];
  onRefreshData: () => void;
  onOpenNewProject: () => void;
}

export const ClientWorkspace: React.FC<ClientWorkspaceProps> = ({
  projects,
  onRefreshData,
  onOpenNewProject,
}) => {
  const [selectedProjectId, setSelectedProjectId] = useState<string>(projects[0]?.id || '');
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);

  // Feedback form state
  const [fbAuthor, setFbAuthor] = useState('');
  const [fbCompany, setFbCompany] = useState('');
  const [fbRole, setFbRole] = useState('Product Owner / Client Executive');
  const [fbRating, setFbRating] = useState<number>(5);
  const [fbCategory, setFbCategory] = useState<ClientFeedbackItem['category']>('Milestone Sign-Off');
  const [fbComment, setFbComment] = useState('');

  const selectedProject = projects.find((p) => p.id === selectedProjectId) || projects[0] || null;

  const handleSendFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !fbAuthor.trim() || !fbComment.trim()) return;

    StorageService.addClientFeedback(selectedProject.id, {
      author: fbAuthor.trim(),
      company: fbCompany.trim() || selectedProject.clientCompany,
      role: fbRole.trim(),
      rating: fbRating,
      category: fbCategory,
      comment: fbComment.trim(),
    });

    onRefreshData();
    setIsFeedbackModalOpen(false);
    setFbAuthor('');
    setFbComment('');
  };

  const projectStages = [
    { id: 'intake', label: '1. Requirements Intake', done: Boolean(selectedProject) },
    { id: 'planning', label: '2. Architecture Blueprint', done: selectedProject?.status !== 'pending_intake' },
    { id: 'development', label: '3. Code Synthesis', done: selectedProject?.status === 'in_development' || selectedProject?.status === 'testing' || selectedProject?.status === 'completed' },
    { id: 'testing', label: '4. QA & Security Verification', done: selectedProject?.status === 'testing' || selectedProject?.status === 'completed' },
    { id: 'delivery', label: '5. Delivery Sign-off', done: selectedProject?.status === 'completed' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <section className="bg-gradient-to-r from-[#0c1427] to-[#080d1a] border border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-400 bg-amber-950/60 px-3 py-1 rounded-full border border-amber-800/60 mb-2">
            <Users className="w-3.5 h-3.5" />
            <span>Client Workspace &amp; Delivery Portal</span>
          </div>
          <h1 className="text-xl font-bold text-white font-sans">
            Client Portal: Project Progress &amp; Feedback
          </h1>
          <p className="text-xs text-slate-400 max-w-2xl mt-1">
            Submit new project requirements, track development milestones in real time, inspect agent architecture blueprints, and provide milestone feedback.
          </p>
        </div>

        <button
          onClick={onOpenNewProject}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-semibold text-xs flex items-center gap-2 shadow-md shadow-amber-600/20 transition-all shrink-0 self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Submit Software Project</span>
        </button>
      </section>

      {/* Project Selector Tab Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
        <span className="text-slate-400 text-[11px] font-mono uppercase tracking-wider shrink-0 mr-1">
          Select Client Project:
        </span>
        {projects.map((p) => (
          <button
            key={p.id}
            onClick={() => setSelectedProjectId(p.id)}
            className={`px-3.5 py-1.5 rounded-full font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
              selectedProject?.id === p.id
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <span className="truncate max-w-[200px]">{p.title}</span>
            {p.isDemo && (
              <span className="text-[9px] px-1 py-0.2 rounded bg-amber-950 text-amber-300 font-mono">
                DEMO
              </span>
            )}
          </button>
        ))}
      </div>

      {selectedProject ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left Column: Milestones & Project Specifications (7 cols) */}
          <div className="lg:col-span-7 bg-[#0a0f1d] border border-slate-800 rounded-2xl p-6 shadow-sm space-y-6">
            
            {/* Title & Client Badge */}
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800">
              <div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-cyan-400">
                  {selectedProject.category}
                </span>
                <h2 className="text-lg font-bold text-white font-sans mt-1">
                  {selectedProject.title}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Client: <strong className="text-white">{selectedProject.clientCompany}</strong> ({selectedProject.clientName})
                </p>
              </div>

              <div className="text-right font-mono">
                <span className="text-[10px] text-slate-500 block uppercase">Overall Progress</span>
                <span className="text-2xl font-bold text-cyan-400">{selectedProject.progressPercentage}%</span>
              </div>
            </div>

            {/* Visual Milestones Phase Bar */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
                Delivery Lifecycle Milestones:
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                {projectStages.map((stage, i) => (
                  <div
                    key={stage.id}
                    className={`p-2.5 rounded-xl border text-center transition-all ${
                      stage.done
                        ? 'bg-slate-900/90 border-cyan-500/60 text-white'
                        : 'bg-slate-900/30 border-slate-800 text-slate-500'
                    }`}
                  >
                    <div className="flex justify-center mb-1">
                      {stage.done ? (
                        <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                      ) : (
                        <Clock className="w-4 h-4 text-slate-600" />
                      )}
                    </div>
                    <span className="text-[10px] font-semibold block leading-tight">{stage.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Description & Requirements */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                Project Scope &amp; Target Specifications:
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/40 p-3 rounded-xl border border-slate-800/80">
                {selectedProject.description}
              </p>

              <div className="space-y-1.5 pt-2">
                <span className="text-[10px] uppercase font-mono font-bold text-slate-400">
                  Confirmed Deliverables:
                </span>
                <ul className="space-y-1">
                  {selectedProject.requirements.map((req, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-300">
                      <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Active Task Progress Overview */}
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white uppercase tracking-wider font-mono">
                  Agent Tasks ({selectedProject.tasks?.length || 0})
                </span>
                <span className="text-slate-400 font-mono">
                  {selectedProject.tasks?.filter((t) => t.status === 'completed').length || 0} Shipped
                </span>
              </div>

              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {selectedProject.tasks?.map((t) => (
                  <div key={t.id} className="p-2.5 bg-slate-900/70 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
                    <span className={`font-medium ${t.status === 'completed' ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                      {t.title}
                    </span>
                    <span className={`text-[9px] font-mono px-2 py-0.5 rounded uppercase font-semibold ${
                      t.status === 'completed'
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                        : 'bg-slate-800 text-slate-400'
                    }`}>
                      {t.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Right Column: Client Feedback & Review Submissions (5 cols) */}
          <div className="lg:col-span-5 bg-[#0a0f1d] border border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold text-white font-sans">
                  Client Reviews &amp; Feedback ({selectedProject.feedbacks?.length || 0})
                </h3>
              </div>

              <button
                onClick={() => setIsFeedbackModalOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs flex items-center gap-1 transition-colors shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Submit Feedback</span>
              </button>
            </div>

            {/* Feedback items list */}
            <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
              {!selectedProject.feedbacks || selectedProject.feedbacks.length === 0 ? (
                <div className="p-8 text-center bg-slate-900/40 rounded-xl border border-dashed border-slate-800 text-slate-500">
                  <MessageSquare className="w-6 h-6 text-slate-600 mx-auto mb-1.5" />
                  <p className="text-xs font-semibold text-slate-400">No client feedback submitted yet</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Submit your milestone review, sign-off, or revision request.
                  </p>
                </div>
              ) : (
                selectedProject.feedbacks.map((fb) => (
                  <div key={fb.id} className="p-3.5 bg-slate-900/80 border border-slate-800 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-bold text-white text-xs block">{fb.author}</span>
                        <span className="text-[10px] text-slate-400">{fb.role} ({fb.company})</span>
                      </div>
                      <div className="flex items-center gap-0.5 text-amber-400">
                        {Array.from({ length: fb.rating }).map((_, i) => (
                          <Star key={i} className="w-3 h-3 fill-amber-400" />
                        ))}
                      </div>
                    </div>

                    <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800/60 inline-block uppercase font-semibold">
                      {fb.category}
                    </span>

                    <p className="text-xs text-slate-300 leading-relaxed font-sans">
                      "{fb.comment}"
                    </p>

                    <span className="text-[9px] font-mono text-slate-500 block pt-1 border-t border-slate-800/60">
                      {new Date(fb.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                  </div>
                ))
              )}
            </div>

          </div>

        </div>
      ) : (
        <div className="p-12 text-center bg-[#0a0f1d] border border-slate-800 rounded-2xl text-slate-500">
          <Users className="w-10 h-10 text-slate-700 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-400">No project selected</p>
          <p className="text-xs text-slate-500 mt-1">Submit a software project to view the client portal.</p>
        </div>
      )}

      {/* Modal: Client Feedback Submission */}
      {isFeedbackModalOpen && selectedProject && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0b101f] border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-amber-400" />
                <span>Submit Client Feedback</span>
              </h3>
              <button
                onClick={() => setIsFeedbackModalOpen(false)}
                className="text-slate-400 hover:text-white text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSendFeedback} className="space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-slate-300 block mb-1">Your Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Alex Rivera"
                  value={fbAuthor}
                  onChange={(e) => setFbAuthor(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-300 block mb-1">Your Role / Title</label>
                  <input
                    type="text"
                    value={fbRole}
                    onChange={(e) => setFbRole(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-300 block mb-1">Rating</label>
                  <select
                    value={fbRating}
                    onChange={(e) => setFbRating(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value={5}>5 Stars (Exceptional)</option>
                    <option value={4}>4 Stars (Very Good)</option>
                    <option value={3}>3 Stars (Satisfactory)</option>
                    <option value={2}>2 Stars (Needs Revision)</option>
                    <option value={1}>1 Star (Critical Revisions)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-300 block mb-1">Feedback Category</label>
                <select
                  value={fbCategory}
                  onChange={(e) => setFbCategory(e.target.value as ClientFeedbackItem['category'])}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="Milestone Sign-Off">Milestone Sign-Off</option>
                  <option value="Architecture Approval">Architecture Approval</option>
                  <option value="Revision Request">Revision Request</option>
                  <option value="General Feedback">General Feedback</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-300 block mb-1">Feedback Details &amp; Notes *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Share feedback on the architecture, UI implementation, or delivery milestones..."
                  value={fbComment}
                  onChange={(e) => setFbComment(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsFeedbackModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold transition-colors"
                >
                  Submit Client Feedback
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
