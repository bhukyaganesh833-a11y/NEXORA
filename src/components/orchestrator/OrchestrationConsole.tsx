import React, { useEffect, useMemo, useState } from 'react';
import {
  AgentRole,
  GeneratedFile,
  OrchestrationRun,
  OrchestrationStepNumber,
  SoftwareProject,
} from '../../types';
import { ORCHESTRATION_STEPS, OrchestrationService } from '../../services/orchestrator';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  Clock,
  Download,
  FileCode,
  FolderGit2,
  GitBranch,
  Lock,
  Play,
  RefreshCw,
  RotateCcw,
  Wrench,
  XCircle,
} from 'lucide-react';

interface OrchestrationConsoleProps {
  projects: SoftwareProject[];
  activeProjectId?: string;
  onRefreshData: () => void;
  onOpenNewProject: () => void;
  onNavigateToFiles?: () => void;
  onNavigateToDelivery?: () => void;
}

type InspectorTab = 'tasks' | 'artifacts' | 'testing' | 'logs' | 'delivery';

export const OrchestrationConsole: React.FC<OrchestrationConsoleProps> = ({
  projects,
  activeProjectId,
  onRefreshData,
  onOpenNewProject,
  onNavigateToFiles,
  onNavigateToDelivery,
}) => {
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    activeProjectId || projects[0]?.id || ''
  );
  const [currentRun, setCurrentRun] = useState<OrchestrationRun | null>(() =>
    selectedProjectId ? OrchestrationService.getLatestRunForProject(selectedProjectId) : null
  );
  const [isBusy, setIsBusy] = useState(false);
  const [supervisedMode, setSupervisedMode] = useState<boolean>(true);
  const [maxFixCycles, setMaxFixCycles] = useState<number>(2);
  const [maxRetries, setMaxRetries] = useState<number>(3);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('tasks');
  const [selectedFile, setSelectedFile] = useState<GeneratedFile | null>(null);
  const [revisionInput, setRevisionInput] = useState('');
  const [showRevisionBox, setShowRevisionBox] = useState(false);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) || projects[0] || null,
    [projects, selectedProjectId]
  );

  useEffect(() => {
    if (activeProjectId && projects.some((p) => p.id === activeProjectId)) {
      setSelectedProjectId(activeProjectId);
    } else if (!selectedProjectId && projects[0]) {
      setSelectedProjectId(projects[0].id);
    }
  }, [activeProjectId, projects, selectedProjectId]);

  useEffect(() => {
    if (!selectedProject) {
      setCurrentRun(null);
      return;
    }
    const existing = OrchestrationService.getLatestRunForProject(selectedProject.id);
    setCurrentRun(existing);
    if (existing) {
      setSupervisedMode(existing.supervisedMode);
      setMaxFixCycles(existing.maxFixCycles);
      setMaxRetries(existing.maxRetries);
    }
  }, [selectedProject?.id]);

  useEffect(() => {
    const sync = () => {
      if (selectedProject) {
        setCurrentRun(OrchestrationService.getLatestRunForProject(selectedProject.id));
      }
    };
    window.addEventListener('nexora-orchestration-updated', sync);
    return () => window.removeEventListener('nexora-orchestration-updated', sync);
  }, [selectedProject]);

  const handleRunUpdate = (updated: OrchestrationRun) => {
    setCurrentRun(updated);
    onRefreshData();

    if (updated.currentStep >= 4 && updated.frontendOutputs.length + updated.backendOutputs.length > 0 && !selectedFile) {
      setSelectedFile(updated.frontendOutputs[0] || updated.backendOutputs[0] || null);
    }
    if (updated.status === 'completed') {
      setInspectorTab('delivery');
    } else if (updated.currentStep === 7 || updated.currentStep === 8 || updated.latestTestReport) {
      if (updated.pendingApprovalGate === 'before_fix_dispatch' || updated.status === 'halted_loop_limit') {
        setInspectorTab('testing');
      }
    }
  };

  const handleStartOrchestration = async () => {
    if (!selectedProject || isBusy) return;
    setIsBusy(true);
    setShowRevisionBox(false);
    setInspectorTab('tasks');
    try {
      const run = OrchestrationService.createRun(selectedProject, {
        supervisedMode,
        maxRetries,
        maxFixCycles,
      });
      setCurrentRun(run);
      await OrchestrationService.runUntilGateOrCompletion(run.id, {
        onUpdate: handleRunUpdate,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleApproveGate = async () => {
    if (!currentRun || isBusy) return;
    setIsBusy(true);
    setShowRevisionBox(false);
    try {
      await OrchestrationService.approveAndContinue(currentRun.id, handleRunUpdate);
    } finally {
      setIsBusy(false);
    }
  };

  const handleRequestRevision = async () => {
    if (!currentRun || isBusy || !revisionInput.trim()) return;
    setIsBusy(true);
    setShowRevisionBox(false);
    try {
      await OrchestrationService.requestRevisionFromPlanGate(
        currentRun.id,
        revisionInput.trim(),
        handleRunUpdate
      );
      setRevisionInput('');
    } finally {
      setIsBusy(false);
    }
  };

  const handleRetryStep = async () => {
    if (!currentRun || isBusy) return;
    setIsBusy(true);
    try {
      await OrchestrationService.retryFailedStep(currentRun.id, handleRunUpdate);
    } finally {
      setIsBusy(false);
    }
  };

  const handleResetRun = () => {
    if (!selectedProject || isBusy) return;
    if (currentRun) {
      OrchestrationService.deleteRun(currentRun.id);
    }
    setCurrentRun(null);
    setSelectedFile(null);
    setShowRevisionBox(false);
  };

  const handleToggleSupervised = (next: boolean) => {
    setSupervisedMode(next);
    if (currentRun && currentRun.status !== 'completed') {
      const updated = OrchestrationService.updateSettings(currentRun.id, { supervisedMode: next });
      if (updated) setCurrentRun(updated);
    }
  };

  const handleDownloadMarkdownReport = () => {
    if (!currentRun?.deliveryReport) return;
    const blob = new Blob([currentRun.deliveryReport.markdownReport], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedProject?.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'nexora'}-delivery-report.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!selectedProject) {
    return (
      <div className="bg-[#070b1c] border border-purple-900/30 rounded-2xl p-10 text-center space-y-4">
        <FolderGit2 className="w-10 h-10 text-slate-500 mx-auto" />
        <div className="space-y-1">
          <h2 className="text-base font-bold text-white">No Client Project Selected</h2>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Submit a software project first so the Manager, Frontend, Backend, and Testing agents can execute the 9-step orchestration workflow.
          </p>
        </div>
        <button
          onClick={onOpenNewProject}
          className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold"
        >
          Create Client Project
        </button>
      </div>
    );
  }

  // Real progress computed strictly from completed steps out of 9
  const completedCount = currentRun ? currentRun.completedSteps.length : 0;
  const realProgressPct = currentRun
    ? currentRun.status === 'completed'
      ? 100
      : Math.round((completedCount / 9) * 100)
    : 0;

  const allArtifacts = currentRun
    ? [...currentRun.backendOutputs, ...currentRun.frontendOutputs]
    : [];

  const getStepVisualState = (stepNum: OrchestrationStepNumber) => {
    if (!currentRun) return 'pending' as const;
    if (currentRun.status === 'completed') {
      // Steps 7 and 8 are skipped when QA passes on first try
      if ((stepNum === 7 || stepNum === 8) && !currentRun.completedSteps.includes(stepNum)) {
        return 'skipped' as const;
      }
      return 'completed' as const;
    }
    if (currentRun.completedSteps.includes(stepNum)) {
      if (currentRun.currentStep === stepNum && currentRun.status === 'running') return 'running' as const;
      return 'completed' as const;
    }
    if (currentRun.currentStep === stepNum) {
      if (currentRun.status === 'paused_error') return 'error' as const;
      if (currentRun.status === 'halted_loop_limit') return 'halted' as const;
      if (currentRun.status === 'awaiting_approval') return 'approval' as const;
      if (currentRun.status === 'running') return 'running' as const;
    }
    return 'pending' as const;
  };

  const agentBadgeStyles = (agent: string) => {
    if (agent === 'manager') return 'bg-blue-950/70 text-blue-300 border-blue-800/60';
    if (agent === 'frontend') return 'bg-cyan-950/70 text-cyan-300 border-cyan-800/60';
    if (agent === 'backend') return 'bg-emerald-950/70 text-emerald-300 border-emerald-800/60';
    if (agent === 'testing') return 'bg-pink-950/70 text-pink-300 border-pink-800/60';
    return 'bg-slate-900 text-slate-300 border-slate-700';
  };

  return (
    <div className="space-y-5">
      {/* 1. ORCHESTRATION COMMAND BAR */}
      <section className="bg-[#070b1c] border border-purple-900/30 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-mono text-purple-300">
              <GitBranch className="w-3.5 h-3.5 text-purple-400" />
              <span>9-STEP COORDINATED MULTI-AGENT PIPELINE</span>
            </div>
            <h2 className="text-lg font-bold text-white tracking-tight">
              {selectedProject.title}
            </h2>
            <p className="text-xs text-slate-400">
              {selectedProject.clientCompany} · {selectedProject.category} ·{' '}
              <span className="font-mono text-slate-300 tabular-nums">
                {selectedProject.requirements.length} requirements
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Project Picker */}
            <select
              value={selectedProject.id}
              disabled={isBusy}
              onChange={(e) => {
                setSelectedProjectId(e.target.value);
                setSelectedFile(null);
              }}
              className="px-3 py-2 rounded-xl bg-[#040714] border border-purple-900/40 text-xs text-slate-200 focus:outline-none focus:border-purple-500 max-w-[240px]"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>

            {/* Approval Gates Toggle */}
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleToggleSupervised(!supervisedMode)}
              className={`px-3 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-colors ${
                supervisedMode
                  ? 'bg-purple-950/60 border-purple-700/60 text-purple-200'
                  : 'bg-[#040714] border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
              title="Pause for human approval after Manager Plan, before Fix Dispatch, and before Final Delivery"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Approval Gates: {supervisedMode ? 'ON' : 'OFF'}</span>
            </button>

            {/* Start / Reset Controls */}
            {!currentRun || currentRun.status === 'idle' || currentRun.status === 'cancelled' ? (
              <button
                onClick={handleStartOrchestration}
                disabled={isBusy}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Start Orchestration</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                {currentRun.status === 'awaiting_approval' && (
                  <button
                    onClick={handleApproveGate}
                    disabled={isBusy}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Approve & Continue</span>
                  </button>
                )}

                {currentRun.status === 'paused_error' && currentRun.retryCount <= currentRun.maxRetries && (
                  <button
                    onClick={handleRetryStep}
                    disabled={isBusy}
                    className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                    <span>Retry Step</span>
                  </button>
                )}

                <button
                  onClick={handleResetRun}
                  disabled={isBusy}
                  className="px-3 py-2 rounded-xl bg-[#040714] hover:bg-slate-900 border border-slate-800 text-slate-300 text-xs font-medium flex items-center gap-1.5 disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Real Progress Strip & Bounded Guardrail Counters */}
        <div className="pt-3 border-t border-purple-900/30 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          <div className="md:col-span-7 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300 font-medium truncate pr-3">
                {currentRun
                  ? currentRun.activeStepLabel
                  : 'Configure safeguards and launch the 9-step pipeline.'}
              </span>
              <span className="font-mono tabular-nums text-cyan-300 font-semibold shrink-0">
                {completedCount}/9 steps · {realProgressPct}%
              </span>
            </div>
            <div className="w-full h-2 bg-[#040714] rounded-full overflow-hidden border border-purple-900/30">
              <div
                className={`h-full transition-all duration-300 rounded-full ${
                  currentRun?.status === 'paused_error' || currentRun?.status === 'halted_loop_limit'
                    ? 'bg-amber-500'
                    : currentRun?.status === 'completed'
                    ? 'bg-emerald-500'
                    : 'bg-gradient-to-r from-purple-500 via-indigo-400 to-cyan-400'
                }`}
                style={{ width: `${realProgressPct}%` }}
              />
            </div>
          </div>

          <div className="md:col-span-5 grid grid-cols-3 gap-2 text-xs">
            <div className="px-3 py-2 rounded-xl bg-[#040714] border border-purple-900/20">
              <span className="text-[10px] font-mono uppercase text-slate-400 block">Fix Cycles</span>
              <div className="flex items-center justify-between mt-0.5">
                <span className="font-mono tabular-nums font-bold text-white">
                  {currentRun ? currentRun.fixCycleCount : 0} / {maxFixCycles}
                </span>
                {!currentRun && (
                  <select
                    value={maxFixCycles}
                    onChange={(e) => setMaxFixCycles(Number(e.target.value))}
                    className="bg-transparent text-[10px] font-mono text-purple-300 focus:outline-none"
                    title="Max Fix Loop Cycles"
                  >
                    <option value={1} className="bg-slate-950">Cap 1</option>
                    <option value={2} className="bg-slate-950">Cap 2</option>
                    <option value={3} className="bg-slate-950">Cap 3</option>
                  </select>
                )}
              </div>
            </div>

            <div className="px-3 py-2 rounded-xl bg-[#040714] border border-purple-900/20">
              <span className="text-[10px] font-mono uppercase text-slate-400 block">Retries Used</span>
              <div className="flex items-center justify-between mt-0.5">
                <span className="font-mono tabular-nums font-bold text-white">
                  {currentRun ? currentRun.retryCount : 0} / {maxRetries}
                </span>
                {!currentRun && (
                  <select
                    value={maxRetries}
                    onChange={(e) => setMaxRetries(Number(e.target.value))}
                    className="bg-transparent text-[10px] font-mono text-purple-300 focus:outline-none"
                    title="Max Error Retries"
                  >
                    <option value={2} className="bg-slate-950">Max 2</option>
                    <option value={3} className="bg-slate-950">Max 3</option>
                    <option value={5} className="bg-slate-950">Max 5</option>
                  </select>
                )}
              </div>
            </div>

            <div className="px-3 py-2 rounded-xl bg-[#040714] border border-purple-900/20">
              <span className="text-[10px] font-mono uppercase text-slate-400 block">Artifacts</span>
              <span className="font-mono tabular-nums font-bold text-cyan-300 block mt-0.5">
                {allArtifacts.length} files
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. APPROVAL GATE / ERROR / LOOP-GUARD BANNER */}
      {currentRun?.status === 'awaiting_approval' && currentRun.pendingApprovalGate && (
        <section className="bg-[#0b132b] border border-amber-500/40 rounded-2xl p-5 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-white">
                  {currentRun.pendingApprovalGate === 'after_manager_plan' &&
                    'User Approval Gate: Review Manager PRD & Task Assignments'}
                  {currentRun.pendingApprovalGate === 'before_fix_dispatch' &&
                    `User Approval Gate: Dispatch ${currentRun.flaggedIssues.length} QA Failure(s) Back to Dev Agents`}
                  {currentRun.pendingApprovalGate === 'before_final_delivery' &&
                    'User Approval Gate: Compile Final Client Delivery Report'}
                </h3>
                <p className="text-xs text-slate-300">
                  {currentRun.pendingApprovalGate === 'after_manager_plan' &&
                    `Manager Agent generated ${currentRun.tasks.length} dependency-ordered tasks. Inspect the task graph below before Frontend and Backend Agents begin implementation.`}
                  {currentRun.pendingApprovalGate === 'before_fix_dispatch' &&
                    `Testing Agent flagged ${currentRun.flaggedIssues.length} issue(s) (Cycle ${currentRun.fixCycleCount + 1} of ${currentRun.maxFixCycles}). Approve to route issues back to the responsible agent(s).`}
                  {currentRun.pendingApprovalGate === 'before_final_delivery' &&
                    'All QA checks passed. Approve to finalize the Manager delivery report and mark the workflow complete.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {currentRun.pendingApprovalGate === 'after_manager_plan' && (
                <button
                  onClick={() => setShowRevisionBox(!showRevisionBox)}
                  disabled={isBusy}
                  className="px-3 py-2 rounded-xl bg-[#040714] border border-slate-700 hover:border-slate-500 text-slate-200 text-xs font-medium"
                >
                  Request Revision
                </button>
              )}
              <button
                onClick={handleApproveGate}
                disabled={isBusy}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Approve & Continue</span>
              </button>
            </div>
          </div>

          {showRevisionBox && (
            <div className="pt-3 border-t border-amber-500/20 flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={revisionInput}
                onChange={(e) => setRevisionInput(e.target.value)}
                placeholder="Describe adjustments for Manager Agent (e.g., Add RBAC audit table task)..."
                className="flex-1 px-3 py-2 rounded-xl bg-[#040714] border border-slate-700 text-xs text-white focus:outline-none focus:border-purple-500"
              />
              <button
                onClick={handleRequestRevision}
                disabled={isBusy || !revisionInput.trim()}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-semibold"
              >
                Re-Run Step 2
              </button>
            </div>
          )}
        </section>
      )}

      {currentRun?.status === 'paused_error' && (
        <section className="bg-red-950/25 border border-red-500/40 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-white">
                Step {currentRun.currentStep} Execution Failed (Attempt {currentRun.retryCount}/{currentRun.maxRetries})
              </h3>
              <p className="text-xs text-red-200 font-mono break-all">{currentRun.lastError}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {currentRun.retryCount <= currentRun.maxRetries ? (
              <button
                onClick={handleRetryStep}
                disabled={isBusy}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry Step</span>
              </button>
            ) : (
              <span className="text-xs font-mono text-red-300 px-3 py-1.5 rounded-lg bg-red-950/60 border border-red-800">
                Retry limit reached
              </span>
            )}
            <button
              onClick={handleResetRun}
              className="px-3 py-2 rounded-xl bg-[#040714] border border-slate-700 text-slate-300 text-xs font-medium"
            >
              Reset Run
            </button>
          </div>
        </section>
      )}

      {currentRun?.status === 'halted_loop_limit' && (
        <section className="bg-amber-950/25 border border-amber-500/40 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-white">
                Infinite Loop Prevention Triggered ({currentRun.fixCycleCount}/{currentRun.maxFixCycles} Fix Cycles)
              </h3>
              <p className="text-xs text-amber-200">
                Testing Agent still reported {currentRun.flaggedIssues.length} unresolved issue(s) after reaching the fix cycle limit. Review the QA tab below or reset the run.
              </p>
            </div>
          </div>
          <button
            onClick={handleResetRun}
            className="px-3.5 py-2 rounded-xl bg-[#040714] border border-amber-700/60 text-amber-200 text-xs font-semibold shrink-0"
          >
            Reset Pipeline
          </button>
        </section>
      )}

      {/* 3. 9-STEP COORDINATED PIPELINE MAP */}
      <section className="bg-[#070b1c] border border-purple-900/30 rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold">
            Coordinated Workflow Stages (Steps 1 → 9)
          </h3>
          <span className="text-[11px] text-slate-400">
            Click any inspection tab below to audit outputs
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-9 gap-2">
          {ORCHESTRATION_STEPS.map((s) => {
            const state = getStepVisualState(s.step);
            return (
              <div
                key={s.step}
                onClick={() => {
                  if (s.step <= 3) setInspectorTab('tasks');
                  else if (s.step === 4 || s.step === 5) setInspectorTab('artifacts');
                  else if (s.step >= 6 && s.step <= 8) setInspectorTab('testing');
                  else setInspectorTab('delivery');
                }}
                className={`p-3 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                  state === 'completed'
                    ? 'bg-emerald-950/20 border-emerald-700/50 text-white'
                    : state === 'running'
                    ? 'bg-purple-950/35 border-purple-500 text-white'
                    : state === 'approval'
                    ? 'bg-amber-950/25 border-amber-500/60 text-amber-100'
                    : state === 'error' || state === 'halted'
                    ? 'bg-red-950/25 border-red-500/60 text-red-100'
                    : state === 'skipped'
                    ? 'bg-[#040714] border-slate-800/70 text-slate-500'
                    : 'bg-[#040714] border-purple-900/20 text-slate-400 hover:border-purple-700/50'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
                  <span>STEP {s.step}</span>
                  {state === 'completed' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                  {state === 'running' && <RefreshCw className="w-3.5 h-3.5 text-purple-400 animate-spin" />}
                  {state === 'approval' && <Lock className="w-3.5 h-3.5 text-amber-400" />}
                  {state === 'error' && <XCircle className="w-3.5 h-3.5 text-red-400" />}
                  {state === 'halted' && <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />}
                  {state === 'skipped' && <span className="text-[9px]">PASS</span>}
                  {state === 'pending' && <Clock className="w-3 h-3 text-slate-600" />}
                </div>
                <div>
                  <div className="text-xs font-semibold leading-snug">{s.shortTitle}</div>
                  <div className="text-[10px] font-mono uppercase text-slate-400 mt-0.5">
                    {s.agent}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. INSPECTION WORKSPACE TABS */}
      <section className="bg-[#070b1c] border border-purple-900/30 rounded-2xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-3 border-b border-purple-900/30 bg-[#040714]">
          <div className="flex items-center gap-1 overflow-x-auto">
            {(
              [
                { id: 'tasks', label: `Tasks & Dependencies (${currentRun?.tasks.length || 0})` },
                { id: 'artifacts', label: `Collected Outputs & Review (${allArtifacts.length})` },
                { id: 'testing', label: `QA Tests & Fixes (${currentRun?.flaggedIssues.length || 0})` },
                { id: 'logs', label: `Execution Logs (${currentRun?.logs.length || 0})` },
                { id: 'delivery', label: 'Final Delivery Report' },
              ] as Array<{ id: InspectorTab; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setInspectorTab(tab.id)}
                className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                  inspectorTab === tab.id
                    ? 'border-purple-400 text-white'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {onNavigateToFiles && allArtifacts.length > 0 && (
            <button
              onClick={onNavigateToFiles}
              className="text-[11px] text-cyan-400 hover:text-cyan-300 font-medium pb-2 flex items-center gap-1"
            >
              <span>Open Files Explorer</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
        </div>

        <div className="p-5">
          {/* TAB 1: TASKS & DEPENDENCIES */}
          {inspectorTab === 'tasks' && (
            <div className="space-y-4">
              {currentRun?.managerAnalysis && (
                <div className="p-4 rounded-xl bg-[#040714] border border-purple-900/30 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div>
                    <span className="text-[10px] font-mono uppercase text-slate-400">Project Classification</span>
                    <p className="text-white font-semibold mt-0.5">{currentRun.managerAnalysis.identifiedProjectType}</p>
                    <p className="text-slate-400 mt-1 line-clamp-2">{currentRun.managerAnalysis.businessObjective}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-mono uppercase text-slate-400">Frontend & Backend Specs</span>
                    <p className="text-slate-300 mt-0.5 line-clamp-2">{currentRun.managerAnalysis.frontendRequirements}</p>
                    <p className="text-slate-400 mt-1 line-clamp-2">{currentRun.managerAnalysis.backendRequirements}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-mono uppercase text-slate-400">Recommended Stack</span>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {(currentRun.managerAnalysis.techRecommendations || []).slice(0, 4).map((tr, i) => (
                        <span
                          key={i}
                          className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-950/60 border border-purple-800/50 text-purple-200"
                        >
                          {tr.recommendation}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {!currentRun || currentRun.tasks.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400 bg-[#040714] rounded-xl border border-dashed border-purple-900/30">
                  No orchestration tasks generated yet. Click <strong>Start Orchestration</strong> above to run Step 1 and Step 2.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-purple-900/30 text-[10px] font-mono uppercase text-slate-400">
                        <th className="py-2.5 pr-4">Task ID</th>
                        <th className="py-2.5 pr-4">Title &amp; Scope</th>
                        <th className="py-2.5 pr-4">Agent</th>
                        <th className="py-2.5 pr-4">Dependencies</th>
                        <th className="py-2.5 pr-4">Priority</th>
                        <th className="py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-purple-900/20">
                      {currentRun.tasks.map((t) => (
                        <tr key={t.id} className="hover:bg-[#040714]/60">
                          <td className="py-3 pr-4 font-mono tabular-nums text-cyan-300 whitespace-nowrap">{t.id}</td>
                          <td className="py-3 pr-4 max-w-md">
                            <div className="font-semibold text-white">{t.title}</div>
                            <div className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">{t.description}</div>
                          </td>
                          <td className="py-3 pr-4 whitespace-nowrap">
                            <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border ${agentBadgeStyles(t.assignedAgent)}`}>
                              {t.assignedAgent}
                            </span>
                          </td>
                          <td className="py-3 pr-4 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                            {t.dependencies && t.dependencies.length > 0 ? t.dependencies.join(', ') : 'None'}
                          </td>
                          <td className="py-3 pr-4 font-mono uppercase text-[10px] text-slate-300">{t.priority}</td>
                          <td className="py-3 whitespace-nowrap font-mono text-[11px]">
                            <span
                              className={
                                t.status === 'completed'
                                  ? 'text-emerald-400'
                                  : t.status === 'in_progress'
                                  ? 'text-cyan-400'
                                  : t.status === 'failed'
                                  ? 'text-red-400'
                                  : 'text-amber-300'
                              }
                            >
                              {t.status.replace('_', ' ')}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: COLLECTED ARTIFACTS & MANAGER STEP 5 REVIEW */}
          {inspectorTab === 'artifacts' && (
            <div className="space-y-4">
              {currentRun?.managerReview && (
                <div className="p-4 rounded-xl bg-[#040714] border border-purple-900/30 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white flex items-center gap-2">
                      <Bot className="w-4 h-4 text-blue-400" />
                      <span>Step 5 Manager Output Review</span>
                    </span>
                    <span className="font-mono tabular-nums text-cyan-300 font-semibold">
                      Score: {currentRun.managerReview.qualityScore}/100 ·{' '}
                      {currentRun.managerReview.approved ? 'APPROVED' : 'NOTES FLAGGED'}
                    </span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">{currentRun.managerReview.summary}</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    <div className="p-3 rounded-lg bg-[#070b1c] border border-cyan-900/30">
                      <span className="text-[10px] font-mono uppercase text-cyan-400 block mb-1">Frontend Notes</span>
                      <p className="text-[11px] text-slate-300">{currentRun.managerReview.frontendReviewNotes}</p>
                    </div>
                    <div className="p-3 rounded-lg bg-[#070b1c] border border-emerald-900/30">
                      <span className="text-[10px] font-mono uppercase text-emerald-400 block mb-1">Backend Notes</span>
                      <p className="text-[11px] text-slate-300">{currentRun.managerReview.backendReviewNotes}</p>
                    </div>
                  </div>
                </div>
              )}

              {allArtifacts.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400 bg-[#040714] rounded-xl border border-dashed border-purple-900/30">
                  No Frontend or Backend artifacts collected yet. Artifacts appear here as Step 4 waves finish.
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-4 space-y-2">
                    {allArtifacts.map((f) => {
                      const active = selectedFile?.id === f.id;
                      return (
                        <button
                          key={f.id}
                          onClick={() => setSelectedFile(f)}
                          className={`w-full text-left p-3 rounded-xl border transition-colors space-y-1 ${
                            active
                              ? 'bg-purple-950/40 border-purple-500 text-white'
                              : 'bg-[#040714] border-purple-900/20 text-slate-300 hover:border-purple-700/50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-mono font-semibold truncate flex items-center gap-1.5">
                              <FileCode className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                              {f.fileName}
                            </span>
                            <span className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded border ${agentBadgeStyles(f.agentId)}`}>
                              {f.agentId}
                            </span>
                          </div>
                          <div className="text-[10px] font-mono text-slate-400 truncate">{f.filePath}</div>
                          <div className="text-[10px] font-mono tabular-nums text-slate-500">{f.linesOfCode} lines</div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="lg:col-span-8 bg-[#040714] border border-purple-900/30 rounded-xl overflow-hidden">
                    {selectedFile ? (
                      <>
                        <div className="px-4 py-2.5 border-b border-purple-900/30 flex items-center justify-between text-xs">
                          <span className="font-mono text-cyan-300">{selectedFile.filePath}</span>
                          <span className="font-mono tabular-nums text-slate-400">{selectedFile.linesOfCode} LOC</span>
                        </div>
                        <pre className="p-4 text-[11px] font-mono text-slate-200 overflow-x-auto max-h-[380px] leading-relaxed">
                          <code>{selectedFile.content}</code>
                        </pre>
                      </>
                    ) : (
                      <div className="p-8 text-center text-xs text-slate-400">
                        Select a generated file to inspect its code.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: QA TEST MATRIX & FIX REMEDIATION */}
          {inspectorTab === 'testing' && (
            <div className="space-y-4">
              {!currentRun?.latestTestReport ? (
                <div className="p-8 text-center text-xs text-slate-400 bg-[#040714] rounded-xl border border-dashed border-purple-900/30">
                  Testing Agent has not executed yet. QA runs automatically in Step 6 and Step 8.
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-[#040714] border border-purple-900/20">
                      <span className="text-[10px] font-mono uppercase text-slate-400">QA Outcome</span>
                      <div className={`text-sm font-bold mt-0.5 ${currentRun.latestTestReport.status === 'passed' ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {currentRun.latestTestReport.status === 'passed' ? 'PASSED' : 'NEEDS FIX'}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#040714] border border-purple-900/20">
                      <span className="text-[10px] font-mono uppercase text-slate-400">Passed / Total</span>
                      <div className="text-sm font-mono tabular-nums font-bold text-white mt-0.5">
                        {currentRun.latestTestReport.passedCount} / {currentRun.latestTestReport.totalTests}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#040714] border border-purple-900/20">
                      <span className="text-[10px] font-mono uppercase text-slate-400">Security Score</span>
                      <div className="text-sm font-mono tabular-nums font-bold text-cyan-300 mt-0.5">
                        {currentRun.latestTestReport.securityScore}/100
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#040714] border border-purple-900/20">
                      <span className="text-[10px] font-mono uppercase text-slate-400">Fix Cycles Used</span>
                      <div className="text-sm font-mono tabular-nums font-bold text-purple-300 mt-0.5">
                        {currentRun.fixCycleCount} / {currentRun.maxFixCycles}
                      </div>
                    </div>
                  </div>

                  {currentRun.flaggedIssues.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-mono uppercase text-amber-300 font-semibold flex items-center gap-1.5">
                        <Wrench className="w-3.5 h-3.5" />
                        <span>Issues Routed to Responsible Development Agents</span>
                      </h4>
                      {currentRun.flaggedIssues.map((iss) => (
                        <div key={iss.id} className="p-3.5 rounded-xl bg-[#040714] border border-amber-700/40 text-xs space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-white">{iss.title}</span>
                            <div className="flex items-center gap-2 font-mono text-[10px]">
                              <span className={`px-2 py-0.5 rounded border uppercase ${agentBadgeStyles(iss.responsibleAgent)}`}>
                                Assigned: {iss.responsibleAgent}
                              </span>
                              <span className="text-slate-400">{iss.targetFile}</span>
                            </div>
                          </div>
                          <p className="text-slate-300">{iss.description}</p>
                          <p className="text-[11px] text-cyan-300">Fix: {iss.suggestedFix}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-2">
                    {currentRun.latestTestReport.testCases.map((tc) => (
                      <div key={tc.id} className="p-3 rounded-xl bg-[#040714] border border-purple-900/20 flex items-start justify-between gap-3 text-xs">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] text-slate-400">{tc.id}</span>
                            <span className="font-semibold text-white">{tc.name}</span>
                          </div>
                          <p className="text-[11px] text-slate-400">{tc.error || tc.assertionNotes}</p>
                        </div>
                        <span className={`font-mono text-[10px] uppercase font-bold shrink-0 ${tc.status === 'passed' ? 'text-emerald-400' : 'text-red-400'}`}>
                          {tc.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 4: EXECUTION LOGS */}
          {inspectorTab === 'logs' && (
            <div className="space-y-2 max-h-[420px] overflow-y-auto">
              {!currentRun || currentRun.logs.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400 bg-[#040714] rounded-xl border border-dashed border-purple-900/30">
                  Execution logs will stream here as steps execute.
                </div>
              ) : (
                currentRun.logs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded-xl bg-[#040714] border border-purple-900/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300 shrink-0">
                        S{log.step}
                      </span>
                      <span className={`font-mono uppercase text-[10px] px-1.5 py-0.5 rounded border shrink-0 ${agentBadgeStyles(log.agent)}`}>
                        {log.agent}
                      </span>
                      <span
                        className={
                          log.level === 'error'
                            ? 'text-red-300'
                            : log.level === 'warn'
                            ? 'text-amber-200'
                            : log.level === 'success'
                            ? 'text-emerald-200'
                            : 'text-slate-300'
                        }
                      >
                        {log.message}
                      </span>
                    </div>
                    <div className="font-mono tabular-nums text-[10px] text-slate-500 shrink-0">
                      {log.durationMs ? `${log.durationMs}ms · ` : ''}
                      {new Date(log.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 5: FINAL DELIVERY REPORT */}
          {inspectorTab === 'delivery' && (
            <div>
              {!currentRun?.deliveryReport ? (
                <div className="p-8 text-center text-xs text-slate-400 bg-[#040714] rounded-xl border border-dashed border-purple-900/30">
                  The Manager Agent prepares the Final Delivery Report in Step 9 after QA verification passes.
                </div>
              ) : (
                <div className="space-y-4 text-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-emerald-950/20 border border-emerald-700/40">
                    <div>
                      <h4 className="text-sm font-bold text-white">
                        Final Client Delivery Report — {currentRun.deliveryReport.projectTitle}
                      </h4>
                      <p className="text-slate-300 mt-0.5">
                        Prepared for {currentRun.deliveryReport.clientCompany} ·{' '}
                        <span className="font-mono text-[11px] text-emerald-300">
                          {new Date(currentRun.deliveryReport.generatedAt).toLocaleString()}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleDownloadMarkdownReport}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Markdown</span>
                      </button>
                      {onNavigateToDelivery && (
                        <button
                          onClick={onNavigateToDelivery}
                          className="px-3.5 py-2 rounded-xl bg-[#040714] border border-purple-800/50 text-purple-200 font-semibold"
                        >
                          Client Handover View
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-[#040714] border border-purple-900/30 space-y-2">
                      <span className="text-[10px] font-mono uppercase text-purple-300 font-semibold">Executive Summary</span>
                      <p className="text-slate-200 leading-relaxed">{currentRun.deliveryReport.executiveSummary}</p>
                      <span className="text-[10px] font-mono uppercase text-cyan-300 font-semibold block pt-2">Artifacts Delivered</span>
                      <p className="text-slate-300 leading-relaxed">{currentRun.deliveryReport.deliveredArtifactsSummary}</p>
                    </div>

                    <div className="p-4 rounded-xl bg-[#040714] border border-purple-900/30 space-y-2">
                      <span className="text-[10px] font-mono uppercase text-emerald-300 font-semibold">QA Certification</span>
                      <p className="text-slate-200 leading-relaxed">{currentRun.deliveryReport.qaCertificationSummary}</p>
                      <span className="text-[10px] font-mono uppercase text-slate-400 font-semibold block pt-2">Deployment Checklist</span>
                      <ul className="space-y-1 text-slate-300">
                        {currentRun.deliveryReport.deploymentChecklist.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {currentRun.deliveryReport.knownLimitations.length > 0 && (
                    <div className="p-4 rounded-xl bg-[#040714] border border-amber-900/40 space-y-1.5">
                      <span className="text-[10px] font-mono uppercase text-amber-300 font-semibold">Known Limitations &amp; Follow-up</span>
                      <ul className="list-disc list-inside text-slate-300 space-y-1">
                        {currentRun.deliveryReport.knownLimitations.map((lim, i) => (
                          <li key={i}>{lim}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
export default OrchestrationConsole;
