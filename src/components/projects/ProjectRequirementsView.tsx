import React, { useState, useEffect } from 'react';
import { 
  SoftwareProject, 
  ManagerProjectAnalysis 
} from '../../types';
import { StorageService } from '../../services/storage';
import { 
  ClipboardList, 
  CheckCircle2, 
  Plus, 
  Workflow, 
  ShieldCheck, 
  Database, 
  Lock, 
  Server, 
  Layers, 
  ArrowRight,
  ExternalLink,
  Code2,
  Cpu,
  Calculator,
  DollarSign
} from 'lucide-react';
import { ProjectCostCalculator } from './ProjectCostCalculator';

interface ProjectRequirementsViewProps {
  projects: SoftwareProject[];
  activeProjectId?: string;
  onRefreshData: () => void;
  onNavigateToManager?: () => void;
  onNavigateToCreate?: () => void;
}

export const ProjectRequirementsView: React.FC<ProjectRequirementsViewProps> = ({
  projects,
  activeProjectId,
  onRefreshData,
  onNavigateToManager,
  onNavigateToCreate
}) => {
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    activeProjectId || projects[0]?.id || ''
  );

  useEffect(() => {
    if (activeProjectId && projects.some((p) => p.id === activeProjectId)) {
      setSelectedProjectId(activeProjectId);
    } else if (!projects.some((p) => p.id === selectedProjectId) && projects[0]?.id) {
      setSelectedProjectId(projects[0].id);
    }
  }, [activeProjectId, projects]);

  const activeProject = projects.find(p => p.id === selectedProjectId) || projects[0];

  const [newRequirementText, setNewRequirementText] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [viewMode, setViewMode] = useState<'specifications' | 'cost_estimator'>('specifications');

  const analysis: ManagerProjectAnalysis | undefined = activeProject?.managerAnalysis;

  const handleAddRequirement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRequirementText.trim() || !activeProject) return;

    const updatedRequirements = [...(activeProject.requirements || []), newRequirementText.trim()];
    StorageService.updateSoftwareProject(activeProject.id, {
      requirements: updatedRequirements
    });

    setNewRequirementText('');
    setIsAdding(false);
    onRefreshData();
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="bg-gradient-to-r from-[#070b1c] via-[#0d1433] to-[#040612] border border-purple-500/30 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-purple-950/80 border border-purple-500/40 text-purple-400">
              <ClipboardList className="w-5 h-5" />
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-purple-300 uppercase tracking-wider">
                System Specifications Matrix
              </span>
              <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-cyan-950/80 text-cyan-400 border border-cyan-500/40 font-semibold">
                MODULE 3: REQUIREMENTS
              </span>
            </div>
          </div>
          <h1 className="text-xl font-bold text-white">
            Project Requirements &amp; Architecture Constraints
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Detailed requirements breakdown for client software projects. Outlines business objectives, target users, security baselines, and subsystem architectural constraints analyzed by the NEXORA Manager Agent.
          </p>
        </div>

        {/* Project Selector & Quick Actions */}
        <div className="shrink-0 bg-[#060919] border border-purple-900/40 rounded-xl p-3 space-y-2">
          <label className="text-[10px] uppercase font-mono font-bold text-slate-400 block">
            Target Project Scope
          </label>
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="w-full bg-[#0a0f26] border border-purple-700/40 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-purple-400 cursor-pointer font-sans"
          >
            {projects.map(p => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2 pt-1">
            <button
              onClick={() => setViewMode(viewMode === 'cost_estimator' ? 'specifications' : 'cost_estimator')}
              className={`w-full py-1.5 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 shadow-md transition-all ${
                viewMode === 'cost_estimator'
                  ? 'bg-cyan-600 text-white border-cyan-500'
                  : 'bg-purple-950/80 hover:bg-purple-900/80 text-purple-200 border-purple-800'
              }`}
            >
              <Calculator className="w-3.5 h-3.5 text-cyan-400" />
              <span>{viewMode === 'cost_estimator' ? 'View Specifications' : 'AI Cost Estimator'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* View Mode Sub-navigation Tabs */}
      <div className="flex items-center justify-between gap-4 border-b border-purple-900/30 pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewMode('specifications')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
              viewMode === 'specifications'
                ? 'bg-purple-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white bg-slate-900/40'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Specifications &amp; Constraints</span>
          </button>

          <button
            onClick={() => setViewMode('cost_estimator')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
              viewMode === 'cost_estimator'
                ? 'bg-cyan-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white bg-slate-900/40'
            }`}
          >
            <Calculator className="w-3.5 h-3.5 text-cyan-400" />
            <span>AI Cost &amp; Complexity Estimator</span>
            {activeProject?.budgetTier && (
              <span className="text-[10px] font-mono bg-cyan-950 text-cyan-300 px-2 py-0.2 rounded border border-cyan-800 hidden sm:inline-block">
                {activeProject.budgetTier.split('·')[0]}
              </span>
            )}
          </button>
        </div>

        {activeProject && (
          <div className="hidden md:flex items-center gap-3 text-xs font-mono text-slate-400">
            <span>Budget: <strong className="text-emerald-400">{activeProject.budgetTier || 'Pending'}</strong></span>
            <span>·</span>
            <span>Timeline: <strong className="text-white">{activeProject.targetTimeline}</strong></span>
          </div>
        )}
      </div>

      {/* Embedded Cost Estimator View */}
      {viewMode === 'cost_estimator' ? (
        <div className="rounded-2xl bg-[#070b1c] border border-purple-900/30 p-5">
          <ProjectCostCalculator
            variant="embedded"
            projectId={activeProject?.id}
            initialTitle={activeProject?.title}
            initialCategory={activeProject?.category}
            initialDescription={activeProject?.description}
            initialRequirements={activeProject?.requirements}
            initialTimeline={activeProject?.targetTimeline}
            onApplyEstimate={({ budgetTier, timeline }) => {
              onRefreshData();
            }}
          />
        </div>
      ) : (
        /* Main Grid: Client Requirements List on Left, Architectural Specs on Right */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Requirements Checklist & Intake */}
          <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl bg-[#070b1c] border border-purple-900/30 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-purple-900/30 pb-3">
              <h3 className="text-xs font-bold text-white uppercase font-mono flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-cyan-400" />
                <span>Declared Requirements ({(activeProject?.requirements || []).length})</span>
              </h3>

              <button
                onClick={() => setIsAdding(!isAdding)}
                className="px-2.5 py-1 rounded-lg bg-[#040614] border border-purple-900/40 hover:border-cyan-400 text-slate-300 hover:text-white text-xs font-mono flex items-center gap-1 transition-all"
              >
                <Plus className="w-3.5 h-3.5 text-cyan-400" />
                <span>Add Req</span>
              </button>
            </div>

            {isAdding && (
              <form onSubmit={handleAddRequirement} className="p-3 rounded-xl bg-[#030612] border border-cyan-500/40 space-y-2 text-xs">
                <label className="font-semibold text-slate-300 block">New Technical Requirement</label>
                <textarea
                  rows={2}
                  required
                  placeholder="e.g. Integrate Redis cluster for token bucket rate limiting..."
                  value={newRequirementText}
                  onChange={(e) => setNewRequirementText(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070b1c] border border-purple-900/30 text-white focus:outline-none focus:border-cyan-400 resize-none font-sans"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAdding(false)}
                    className="px-3 py-1 text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold"
                  >
                    Save Requirement
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-2.5 max-h-[480px] overflow-y-auto">
              {(activeProject?.requirements || []).map((req, i) => (
                <div
                  key={i}
                  className="p-3.5 rounded-xl bg-[#030612] border border-purple-900/20 text-xs text-slate-200 flex items-start gap-3"
                >
                  <span className="w-5 h-5 rounded-md bg-purple-950/80 border border-purple-800 text-purple-300 flex items-center justify-center font-mono text-[10px] shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <div className="space-y-1">
                    <p className="leading-relaxed font-sans">{req}</p>
                    <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Scope Verified
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Architectural Specifications */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl bg-[#070b1c] border border-purple-900/30 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-purple-900/30 pb-3">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-purple-400" />
                <h3 className="text-xs font-bold text-white uppercase font-mono">
                  12-Dimension Architectural Constraints
                </h3>
              </div>

              <span className="text-[10px] font-mono text-purple-300 bg-purple-950/80 px-2 py-0.5 rounded border border-purple-800">
                Manager Agent Verified
              </span>
            </div>

            {analysis ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-[#030612] border border-purple-900/20 space-y-1">
                    <div className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1.5">
                      <Code2 className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Frontend Specs</span>
                    </div>
                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      {analysis.frontendRequirements}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#030612] border border-purple-900/20 space-y-1">
                    <div className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1.5">
                      <Server className="w-3.5 h-3.5 text-teal-400" />
                      <span>Backend Specs</span>
                    </div>
                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      {analysis.backendRequirements}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#030612] border border-purple-900/20 space-y-1">
                    <div className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1.5">
                      <Database className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Database Specs</span>
                    </div>
                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      {analysis.databaseRequirements}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#030612] border border-purple-900/20 space-y-1">
                    <div className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
                      <span>Security Baselines</span>
                    </div>
                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      {analysis.securityRequirements}
                    </p>
                  </div>
                </div>

                {/* Tech Recommendations */}
                {analysis.techRecommendations && analysis.techRecommendations.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-purple-900/20">
                    <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">
                      Recommended Engineering Stack:
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {analysis.techRecommendations.map((tr, idx) => (
                        <div key={idx} className="p-2.5 rounded-lg bg-[#030612] border border-purple-900/20 text-xs">
                          <span className="text-[10px] font-mono text-cyan-400 block">{tr.category}</span>
                          <span className="font-bold text-white block">{tr.recommendation}</span>
                          <span className="text-[10px] text-slate-400 block">{tr.rationale}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-8 text-center text-slate-400 space-y-2">
                <Workflow className="w-8 h-8 text-slate-600 mx-auto" />
                <p className="text-xs">Architectural analysis pending for this project.</p>
                {onNavigateToManager && (
                  <button
                    onClick={onNavigateToManager}
                    className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
                  >
                    Run Manager Analysis Now
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      )}
    </div>
  );
};
export default ProjectRequirementsView;
