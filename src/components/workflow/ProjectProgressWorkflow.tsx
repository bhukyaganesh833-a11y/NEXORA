import React, { useState, useEffect } from 'react';
import { 
  SoftwareProject, 
  ProjectWorkflowStage, 
  WorkflowStageInfo, 
  AgentRole 
} from '../../types';
import { StorageService } from '../../services/storage';
import { 
  GitBranch, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  ArrowRight, 
  User, 
  Workflow, 
  Code2, 
  Database, 
  CheckSquare, 
  Wrench, 
  Send, 
  ShieldCheck, 
  FileCode, 
  Sparkles, 
  RefreshCw,
  Layers,
  ChevronRight
} from 'lucide-react';

interface ProjectProgressWorkflowProps {
  projects: SoftwareProject[];
  activeProjectId?: string;
  onRefreshData: () => void;
  onNavigateToAgent?: (agent: AgentRole) => void;
  onNavigateToFiles?: () => void;
  onNavigateToTesting?: () => void;
  onNavigateToDelivery?: () => void;
}

export const ProjectProgressWorkflow: React.FC<ProjectProgressWorkflowProps> = ({
  projects,
  activeProjectId,
  onRefreshData,
  onNavigateToAgent,
  onNavigateToFiles,
  onNavigateToTesting,
  onNavigateToDelivery,
}) => {
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    activeProjectId || projects[0]?.id || ''
  );

  useEffect(() => {
    if (activeProjectId) {
      setSelectedProjectId(activeProjectId);
    } else if (!selectedProjectId && projects[0]?.id) {
      setSelectedProjectId(projects[0].id);
    }
  }, [activeProjectId, projects]);

  const activeProject = projects.find(p => p.id === selectedProjectId) || projects[0];

  const currentStage: ProjectWorkflowStage = activeProject?.workflowStage || 'development';

  const stages: {
    id: ProjectWorkflowStage;
    label: string;
    subLabel: string;
    description: string;
    agentOwner: AgentRole | 'client';
    icon: React.ReactNode;
    deliverables: string[];
  }[] = [
    {
      id: 'client_input',
      label: 'Client Input',
      subLabel: 'Intake & Brief',
      description: 'Client submits project requirements, business objectives, target audience, budget, and timeline.',
      agentOwner: 'client',
      icon: <User className="w-4 h-4" />,
      deliverables: ['Client Brief Document', 'Target Timeline & Budget Tier', 'Raw Requirements List']
    },
    {
      id: 'manager_analysis',
      label: 'Manager Analysis',
      subLabel: 'PRD & Architecture',
      description: 'Manager Agent analyzes 12 engineering dimensions, asks clarification questions, and decomposes into tasks.',
      agentOwner: 'manager',
      icon: <Workflow className="w-4 h-4" />,
      deliverables: ['12-Dimension Architecture Blueprint', 'Clarification Q&A Resolution', 'Multi-Agent Task Queue (FE/BE/QA)']
    },
    {
      id: 'development',
      label: 'Frontend + Backend Dev',
      subLabel: 'Code Synthesis',
      description: 'Frontend Agent builds responsive React 19 UI; Backend Agent constructs Express APIs and PostgreSQL schemas.',
      agentOwner: 'frontend',
      icon: <Code2 className="w-4 h-4" />,
      deliverables: ['React 19 TypeScript Components', 'Express REST API Routers', 'PostgreSQL Schema Migrations']
    },
    {
      id: 'testing',
      label: 'Testing',
      subLabel: 'Automated QA Harness',
      description: 'Testing Agent executes Vitest unit suites, Playwright E2E flows, OWASP security header audits, and rate-limit checks.',
      agentOwner: 'testing',
      icon: <CheckSquare className="w-4 h-4" />,
      deliverables: ['Automated Unit & E2E Assertion Matrix', 'OWASP Security Headers Verification', 'p95 Concurrency Latency Benchmark']
    },
    {
      id: 'fix_issues',
      label: 'Fix Issues',
      subLabel: 'Vulnerability Remediation',
      description: 'Testing Agent and engineering agents patch flagged security edge-cases and resolve regressions before release.',
      agentOwner: 'testing',
      icon: <Wrench className="w-4 h-4" />,
      deliverables: ['Security Vulnerability Patches', 'Sanitization Guardrails Verified', 'Regression Retest Pass']
    },
    {
      id: 'client_delivery',
      label: 'Client Delivery',
      subLabel: 'Handover & Production',
      description: 'Final production build packaging, documentation generation, client sign-off, and cloud deployment.',
      agentOwner: 'manager',
      icon: <Send className="w-4 h-4" />,
      deliverables: ['Production Artifact Package (.zip / repo)', 'API Documentation & Runbooks', 'Formal Client Sign-Off Acceptance']
    }
  ];

  const stageOrder: ProjectWorkflowStage[] = [
    'client_input',
    'manager_analysis',
    'development',
    'testing',
    'fix_issues',
    'client_delivery'
  ];

  const currentStageIndex = stageOrder.indexOf(currentStage);

  const getStageStatus = (stageId: ProjectWorkflowStage) => {
    const idx = stageOrder.indexOf(stageId);
    if (idx < currentStageIndex) return 'completed';
    if (idx === currentStageIndex) return 'in_progress';
    return 'pending';
  };

  const handleAdvanceStage = () => {
    if (!activeProject) return;
    if (currentStageIndex < stageOrder.length - 1) {
      const nextStage = stageOrder[currentStageIndex + 1];
      StorageService.updateWorkflowStage(activeProject.id, nextStage);
      onRefreshData();
    }
  };

  const handleSelectStageDirectly = (stage: ProjectWorkflowStage) => {
    if (!activeProject) return;
    StorageService.updateWorkflowStage(activeProject.id, stage);
    onRefreshData();
  };

  const activeStageInfo = stages.find(s => s.id === currentStage) || stages[2];

  const generatedFiles = StorageService.getGeneratedFiles(activeProject?.id);
  const testReports = StorageService.getTestReports(activeProject?.id);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="bg-gradient-to-r from-[#070b1c] via-[#0d1433] to-[#040612] border border-purple-500/30 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-purple-950/80 border border-purple-500/40 text-purple-400">
              <GitBranch className="w-5 h-5" />
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-purple-300 uppercase tracking-wider">
                Autonomous Development Pipeline
              </span>
              <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-cyan-950/80 text-cyan-400 border border-cyan-500/40 font-semibold">
                STAGE {currentStageIndex + 1} OF 6
              </span>
            </div>
          </div>
          <h1 className="text-xl font-bold text-white">
            Project Workflow &amp; Progress Pipeline
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            The autonomous lifecycle of NEXORA AI: From initial Client Input through Manager PRD analysis, concurrent Frontend + Backend code synthesis, rigorous Testing, Issue Remediation, to Final Client Delivery.
          </p>
        </div>

        {/* Project Selector & Advance Action */}
        <div className="shrink-0 bg-[#060919] border border-purple-900/40 rounded-xl p-3 space-y-2">
          <label className="text-[10px] uppercase font-mono font-bold text-slate-400 block">
            Active Software Project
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

          {currentStageIndex < stageOrder.length - 1 ? (
            <button
              onClick={handleAdvanceStage}
              className="w-full py-1.5 px-3 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-md transition-all"
            >
              <span>Advance to Next Stage</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <div className="text-[11px] text-emerald-400 font-mono text-center font-bold">
              ✓ Ready for Client Delivery
            </div>
          )}
        </div>
      </section>

      {/* 6-Stage Interactive Stepper */}
      <div className="rounded-2xl bg-[#070b1c] border border-purple-900/30 p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-purple-900/30 pb-3">
          <h3 className="text-xs font-bold text-white uppercase font-mono flex items-center gap-2">
            <Layers className="w-3.5 h-3.5 text-purple-400" />
            <span>Workflow Stages</span>
          </h3>
          <span className="text-xs font-mono text-cyan-400">
            Overall Completion: {activeProject?.progressPercentage || 10}%
          </span>
        </div>

        {/* Linear Stage Indicators */}
        <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
          {stages.map((stage, idx) => {
            const status = getStageStatus(stage.id);
            const isCurrent = stage.id === currentStage;

            return (
              <button
                key={stage.id}
                onClick={() => handleSelectStageDirectly(stage.id)}
                className={`p-3.5 rounded-xl border text-left transition-all relative flex flex-col justify-between space-y-3 cursor-pointer ${
                  isCurrent
                    ? 'bg-purple-950/70 border-purple-500 shadow-lg shadow-purple-950/50'
                    : status === 'completed'
                    ? 'bg-[#040714] border-emerald-900/40 hover:border-emerald-500/50'
                    : 'bg-[#030510] border-purple-900/20 hover:border-purple-800/40 opacity-70'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold font-mono ${
                    isCurrent
                      ? 'bg-purple-500 text-white'
                      : status === 'completed'
                      ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                      : 'bg-slate-900 text-slate-500'
                  }`}>
                    {idx + 1}
                  </span>

                  {status === 'completed' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : isCurrent ? (
                    <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 text-slate-600" />
                  )}
                </div>

                <div>
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">
                    {stage.subLabel}
                  </span>
                  <div className="text-xs font-bold text-white mt-0.5 leading-tight">
                    {stage.label}
                  </div>
                </div>

                <div className="pt-2 border-t border-purple-900/20 flex items-center justify-between text-[10px] font-mono">
                  <span className="text-purple-300 capitalize">
                    {stage.agentOwner}
                  </span>
                  <span className={`uppercase font-semibold ${
                    isCurrent
                      ? 'text-cyan-400'
                      : status === 'completed'
                      ? 'text-emerald-400'
                      : 'text-slate-500'
                  }`}>
                    {status.replace('_', ' ')}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Stage Deep Dive */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Stage Details & Required Deliverables */}
        <div className="lg:col-span-7 rounded-2xl bg-[#070b1c] border border-purple-900/30 p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-purple-900/30 pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
                {activeStageInfo.icon}
              </div>
              <div>
                <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-wider">
                  CURRENT ACTIVE PHASE
                </span>
                <h2 className="text-base font-bold text-white font-sans">
                  {activeStageInfo.label} — {activeStageInfo.subLabel}
                </h2>
              </div>
            </div>

            <span className="px-3 py-1 rounded-full bg-purple-950 text-purple-300 border border-purple-700/50 text-xs font-mono font-semibold">
              Owner: {activeStageInfo.agentOwner.toUpperCase()} AGENT
            </span>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed font-sans">
            {activeStageInfo.description}
          </p>

          {/* Deliverables Checklist */}
          <div className="space-y-2 pt-2">
            <h4 className="text-xs font-bold text-white uppercase font-mono tracking-wider">
              Phase Key Deliverables &amp; Artifacts:
            </h4>
            <div className="space-y-2">
              {activeStageInfo.deliverables.map((item, i) => (
                <div key={i} className="p-3 rounded-xl bg-[#030510] border border-purple-900/20 flex items-center justify-between text-xs">
                  <span className="text-slate-200 flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{item}</span>
                  </span>
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-900/40">
                    Active
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Action Buttons for This Stage */}
          <div className="pt-4 border-t border-purple-900/30 flex flex-wrap gap-2.5">
            {activeStageInfo.id === 'manager_analysis' && onNavigateToAgent && (
              <button
                onClick={() => onNavigateToAgent('manager')}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-xs font-semibold flex items-center gap-2 shadow-md"
              >
                <Workflow className="w-3.5 h-3.5" />
                <span>Open Manager Agent PRD Workspace</span>
              </button>
            )}

            {activeStageInfo.id === 'development' && onNavigateToAgent && (
              <>
                <button
                  onClick={() => onNavigateToAgent('frontend')}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 text-white text-xs font-semibold flex items-center gap-2 shadow-md"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>Frontend Agent Console</span>
                </button>
                <button
                  onClick={() => onNavigateToAgent('backend')}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-semibold flex items-center gap-2 shadow-md"
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>Backend Agent Console</span>
                </button>
              </>
            )}

            {(activeStageInfo.id === 'testing' || activeStageInfo.id === 'fix_issues') && onNavigateToTesting && (
              <button
                onClick={onNavigateToTesting}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-semibold flex items-center gap-2 shadow-md"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>Launch Testing Agent QA Harness</span>
              </button>
            )}

            {activeStageInfo.id === 'client_delivery' && onNavigateToDelivery && (
              <button
                onClick={onNavigateToDelivery}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 via-indigo-600 to-purple-600 text-white text-xs font-semibold flex items-center gap-2 shadow-md"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Review Final Client Delivery Package</span>
              </button>
            )}

            {onNavigateToFiles && (
              <button
                onClick={onNavigateToFiles}
                className="px-3.5 py-2 rounded-xl bg-[#040614] border border-purple-900/40 text-slate-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <FileCode className="w-3.5 h-3.5" />
                <span>Inspect Generated Codebase ({generatedFiles.length} files)</span>
              </button>
            )}
          </div>
        </div>

        {/* Right Column: Codebase & Telemetry Overview */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl bg-[#070b1c] border border-purple-900/30 p-5 space-y-4">
            <h3 className="text-xs font-bold text-white uppercase font-mono border-b border-purple-900/30 pb-2">
              Phase Telemetry &amp; Codebase Health
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-[#030510] border border-purple-900/20">
                <span className="text-[10px] font-mono uppercase text-slate-400">Synthesized Files</span>
                <div className="text-xl font-bold font-mono text-cyan-300 mt-1">
                  {generatedFiles.length} files
                </div>
                <span className="text-[10px] text-slate-400">
                  {generatedFiles.reduce((acc, f) => acc + f.linesOfCode, 0)} Total LOC
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-[#030510] border border-purple-900/20">
                <span className="text-[10px] font-mono uppercase text-slate-400">QA Pass Rate</span>
                {testReports.length > 0 ? (
                  <>
                    <div className={`text-xl font-bold font-mono mt-1 ${testReports[0].status === 'passed' ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {testReports[0].passedCount}/{testReports[0].totalTests}
                    </div>
                    <span className={`text-[10px] ${testReports[0].status === 'passed' ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {testReports[0].status === 'passed'
                        ? 'All checks passed'
                        : `${testReports[0].failedCount} failed assertion(s)`}
                    </span>
                  </>
                ) : (
                  <>
                    <div className="text-xl font-bold font-mono text-amber-400 mt-1">
                      Not Run
                    </div>
                    <span className="text-[10px] text-slate-400">No QA tests executed</span>
                  </>
                )}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#030510] border border-purple-900/20 space-y-2 text-xs">
              <div className="text-[10px] font-mono uppercase text-slate-400 font-bold">
                Assigned Team Subsystems:
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span>Manager Agent</span>
                <span className="text-emerald-400 font-mono">Blueprint Approved</span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span>Frontend Agent</span>
                <span className="text-cyan-400 font-mono">React 19 Components</span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span>Backend Agent</span>
                <span className="text-teal-400 font-mono">PostgreSQL &amp; Express</span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span>Testing Agent</span>
                <span className="text-purple-400 font-mono">Vitest Automated QA</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default ProjectProgressWorkflow;
