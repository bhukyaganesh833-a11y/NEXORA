import React, { useEffect, useMemo, useState } from 'react';
import {
  DeliveryDocumentBundle,
  DeliveryRecord,
  GeneratedFile,
  SoftwareProject,
} from '../../types';
import { DeliveryService } from '../../services/delivery';
import { ProjectFileManagerService } from '../../services/projectFileManager';
import {
  AlertCircle,
  AlertTriangle,
  Archive,
  ArrowRight,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  FileCode,
  FileText,
  FolderGit2,
  History,
  Lock,
  RefreshCw,
  Send,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';

interface ClientDeliveryWorkspaceProps {
  projects: SoftwareProject[];
  activeProjectId?: string;
  onRefreshData: () => void;
  onNavigateToFiles?: () => void;
  onNavigateToFileManager?: () => void;
  onNavigateToTesting?: () => void;
}

type DeliveryTab = 'readiness' | 'deliverables' | 'testing_issues' | 'docs_handover' | 'history';
type DocKind = 'documentation' | 'summary' | 'handover';

export const ClientDeliveryWorkspace: React.FC<ClientDeliveryWorkspaceProps> = ({
  projects,
  activeProjectId,
  onRefreshData,
  onNavigateToFiles,
  onNavigateToFileManager,
  onNavigateToTesting,
}) => {
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    activeProjectId || projects[0]?.id || ''
  );

  const activeProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) || projects[0] || null,
    [projects, selectedProjectId]
  );

  const [activeTab, setActiveTab] = useState<DeliveryTab>('readiness');
  const [activeDocKind, setActiveDocKind] = useState<DocKind>('summary');
  const [historyDocKind, setHistoryDocKind] = useState<DocKind>('handover');
  const [bundle, setBundle] = useState<DeliveryDocumentBundle | null>(() =>
    activeProject ? DeliveryService.getSavedBundle(activeProject.id) : null
  );
  const [history, setHistory] = useState<DeliveryRecord[]>(() =>
    activeProject ? DeliveryService.getDeliveryHistory(activeProject.id) : []
  );
  const [inspectedFile, setInspectedFile] = useState<GeneratedFile | null>(null);
  const [inspectedHistoryRecord, setInspectedHistoryRecord] = useState<DeliveryRecord | null>(null);

  // Manual Client Approval form state (never auto-approved)
  const [approvedBy, setApprovedBy] = useState<string>(activeProject?.clientName || '');
  const [approvalNotes, setApprovalNotes] = useState<string>('');
  const [approvalConfirmed, setApprovalConfirmed] = useState<boolean>(false);

  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [isExportingZip, setIsExportingZip] = useState(false);
  const [lastZipName, setLastZipName] = useState<string | undefined>(undefined);
  const [copiedDoc, setCopiedDoc] = useState(false);
  const [statusNotice, setStatusNotice] = useState<{
    type: 'success' | 'warn' | 'error' | 'info';
    message: string;
  } | null>(null);

  const [revisionTick, setRevisionTick] = useState(0);

  useEffect(() => {
    if (activeProjectId && projects.some((p) => p.id === activeProjectId)) {
      setSelectedProjectId(activeProjectId);
    } else if (!selectedProjectId && projects[0]) {
      setSelectedProjectId(projects[0].id);
    }
  }, [activeProjectId, projects, selectedProjectId]);

  useEffect(() => {
    if (!activeProject) return;
    setBundle(DeliveryService.getSavedBundle(activeProject.id));
    setHistory(DeliveryService.getDeliveryHistory(activeProject.id));
    setApprovedBy(activeProject.clientName || '');
    setApprovalNotes('');
    setApprovalConfirmed(false);
    setInspectedFile(null);
    setInspectedHistoryRecord(null);
    setLastZipName(undefined);
    setStatusNotice(null);
  }, [activeProject?.id]);

  useEffect(() => {
    const sync = () => {
      setRevisionTick((t) => t + 1);
      if (activeProject) {
        setBundle(DeliveryService.getSavedBundle(activeProject.id));
        setHistory(DeliveryService.getDeliveryHistory(activeProject.id));
      }
    };
    window.addEventListener('nexora-delivery-updated', sync);
    window.addEventListener('nexora-storage-updated', sync);
    window.addEventListener('nexora-file-workspace-updated', sync);
    return () => {
      window.removeEventListener('nexora-delivery-updated', sync);
      window.removeEventListener('nexora-storage-updated', sync);
      window.removeEventListener('nexora-file-workspace-updated', sync);
    };
  }, [activeProject?.id]);

  const readiness = useMemo(
    () => (activeProject ? DeliveryService.evaluateReadiness(activeProject) : null),
    [activeProject, revisionTick]
  );

  if (!activeProject || !readiness) {
    return (
      <div className="bg-[#070b1c] border border-purple-900/30 rounded-2xl p-10 text-center space-y-3">
        <FolderGit2 className="w-10 h-10 text-slate-500 mx-auto" />
        <h2 className="text-base font-bold text-white">No Software Project Selected</h2>
        <p className="text-xs text-slate-400">
          Create a project and run engineering + QA agents before preparing a client delivery package.
        </p>
      </div>
    );
  }

  const workspace = ProjectFileManagerService.getWorkspace(activeProject.id);
  const currentVersionTag = workspace.versions[0]?.versionTag || 'Working Tree';
  const latestDelivery = history[0] || null;

  const ensureOrCompileBundle = (): DeliveryDocumentBundle => {
    const compiled = DeliveryService.compileDocumentBundle(activeProject, readiness);
    setBundle(compiled);
    return compiled;
  };

  const handleCompileDocs = () => {
    ensureOrCompileBundle();
    setStatusNotice({
      type: 'success',
      message: 'Compiled Project Documentation, Client Delivery Summary, and Handover Document from live deliverables and test results.',
    });
  };

  const handleGenerateDocsAI = async () => {
    if (isGeneratingAI) return;
    setIsGeneratingAI(true);
    setStatusNotice(null);
    try {
      const generated = await DeliveryService.generateWithGeminiAI(activeProject, readiness);
      setBundle(generated);
      onRefreshData();
      setStatusNotice({
        type: 'success',
        message: 'Synthesized Project Documentation, Delivery Summary, and Handover Document via Gemini.',
      });
    } catch (err: any) {
      setStatusNotice({
        type: 'error',
        message: err?.message || 'AI documentation generation failed. You can still compile verified documentation directly.',
      });
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const handleExportZip = async () => {
    if (isExportingZip) return;
    setIsExportingZip(true);
    setStatusNotice(null);
    try {
      const currentBundle = bundle || ensureOrCompileBundle();
      const result = await DeliveryService.exportCompletedProjectZip(
        activeProject,
        readiness,
        currentBundle
      );
      setLastZipName(result.fileName);
      onRefreshData();
      setStatusNotice({
        type: 'success',
        message: `Exported ${result.fileName} (${result.fileCount} files, ${(result.zipSizeBytes / 1024).toFixed(1)} KB).`,
      });
    } catch (err: any) {
      setStatusNotice({
        type: 'error',
        message: err?.message || 'ZIP export failed.',
      });
    } finally {
      setIsExportingZip(false);
    }
  };

  const handleManualClientApproval = () => {
    if (!readiness.readyForDelivery || !approvalConfirmed) return;
    setStatusNotice(null);
    try {
      const docBundle = bundle || ensureOrCompileBundle();
      const record = DeliveryService.approveAndRecordDelivery(activeProject, {
        approvedBy,
        approvalNotes,
        readiness,
        bundle: docBundle,
        zipFileName: lastZipName,
      });
      setHistory(DeliveryService.getDeliveryHistory(activeProject.id));
      setApprovalConfirmed(false);
      setApprovalNotes('');
      onRefreshData();
      setStatusNotice({
        type: 'success',
        message: `Manual client approval recorded by ${record.approvedBy} (${record.versionTag}) and saved to Delivery History.`,
      });
    } catch (err: any) {
      setStatusNotice({
        type: 'error',
        message: err?.message || 'Could not record client approval.',
      });
    }
  };

  const activeDocText = bundle
    ? activeDocKind === 'documentation'
      ? bundle.documentationMarkdown
      : activeDocKind === 'summary'
      ? bundle.deliverySummaryMarkdown
      : bundle.handoverDocumentMarkdown
    : '';

  const handleCopyDoc = () => {
    if (!activeDocText) return;
    navigator.clipboard.writeText(activeDocText);
    setCopiedDoc(true);
    setTimeout(() => setCopiedDoc(false), 1800);
  };

  const handleDownloadMarkdown = (content: string, suffix: string) => {
    const slug = activeProject.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}-${suffix}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* 1. DELIVERY COMMAND HEADER */}
      <section className="bg-[#070b1c] border border-purple-900/30 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-mono">
              <Send className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-300">CLIENT DELIVERY &amp; HANDOVER GATE</span>
              <span className="text-slate-600">·</span>
              <span
                className={
                  readiness.readyForDelivery ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'
                }
              >
                {readiness.readyForDelivery ? 'READY FOR DELIVERY' : 'BLOCKED — NOT READY'}
              </span>
            </div>
            <h1 className="text-lg font-bold text-white tracking-tight">{activeProject.title}</h1>
            <p className="text-xs text-slate-400">
              {activeProject.clientName} ({activeProject.clientCompany}) · Version{' '}
              <span className="font-mono text-slate-300">{currentVersionTag}</span> · Manual client approval required before delivery
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={activeProject.id}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#040714] border border-purple-900/40 text-xs text-slate-200 focus:outline-none focus:border-emerald-400 max-w-[230px]"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>

            <button
              onClick={handleCompileDocs}
              className="px-3.5 py-2 rounded-xl bg-[#040714] hover:bg-slate-900 border border-purple-800/50 text-purple-200 text-xs font-semibold flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5 text-purple-400" />
              <span>Generate Docs &amp; Handover</span>
            </button>

            <button
              onClick={handleExportZip}
              disabled={
                isExportingZip ||
                (readiness.frontendDeliverables.length === 0 &&
                  readiness.backendDeliverables.length === 0 &&
                  workspace.files.length === 0)
              }
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>
                {isExportingZip
                  ? 'Exporting...'
                  : readiness.readyForDelivery
                  ? 'Export Completed ZIP'
                  : 'Export Draft ZIP'}
              </span>
            </button>
          </div>
        </div>

        {/* Real Completion & Gate Summary Strip */}
        <div className="pt-3 border-t border-purple-900/30 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
          <div className="px-3 py-2 rounded-xl bg-[#040714] border border-purple-900/20">
            <span className="text-[10px] font-mono uppercase text-slate-400 block">Task Completion</span>
            <span className="font-mono tabular-nums font-bold text-white text-sm mt-0.5 block">
              {readiness.completionPercentage}% ({readiness.completedTasksCount}/{readiness.totalTasksCount})
            </span>
          </div>

          <div className="px-3 py-2 rounded-xl bg-[#040714] border border-purple-900/20">
            <span className="text-[10px] font-mono uppercase text-slate-400 block">Frontend Files</span>
            <span className="font-mono tabular-nums font-bold text-cyan-300 text-sm mt-0.5 block">
              {readiness.frontendDeliverables.length} files
            </span>
          </div>

          <div className="px-3 py-2 rounded-xl bg-[#040714] border border-purple-900/20">
            <span className="text-[10px] font-mono uppercase text-slate-400 block">Backend / DB Files</span>
            <span className="font-mono tabular-nums font-bold text-emerald-300 text-sm mt-0.5 block">
              {readiness.backendDeliverables.length} files
            </span>
          </div>

          <div className="px-3 py-2 rounded-xl bg-[#040714] border border-purple-900/20">
            <span className="text-[10px] font-mono uppercase text-slate-400 block">QA Test Status</span>
            <span
              className={`font-mono tabular-nums font-bold text-sm mt-0.5 block ${
                readiness.latestTestReport?.status === 'passed'
                  ? 'text-emerald-400'
                  : readiness.latestTestReport
                  ? 'text-red-400'
                  : 'text-amber-400'
              }`}
            >
              {readiness.latestTestReport
                ? `${readiness.latestTestReport.passedCount}/${readiness.latestTestReport.totalTests} passed`
                : 'Not Run'}
            </span>
          </div>

          <div className="px-3 py-2 rounded-xl bg-[#040714] border border-purple-900/20">
            <span className="text-[10px] font-mono uppercase text-slate-400 block">Unresolved Issues</span>
            <span
              className={`font-mono tabular-nums font-bold text-sm mt-0.5 block ${
                readiness.unresolvedIssues.length > 0 ? 'text-red-400' : 'text-emerald-400'
              }`}
            >
              {readiness.unresolvedIssues.length} open
            </span>
          </div>
        </div>
      </section>

      {statusNotice && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs flex items-center justify-between gap-3 ${
            statusNotice.type === 'success'
              ? 'bg-emerald-950/30 border-emerald-700/50 text-emerald-200'
              : statusNotice.type === 'error'
              ? 'bg-red-950/30 border-red-700/50 text-red-200'
              : 'bg-amber-950/30 border-amber-700/50 text-amber-200'
          }`}
        >
          <span>{statusNotice.message}</span>
          <button
            onClick={() => setStatusNotice(null)}
            className="text-[11px] font-mono text-slate-400 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 2. NAVIGATION TABS */}
      <section className="bg-[#070b1c] border border-purple-900/30 rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-4 pt-3 border-b border-purple-900/30 bg-[#040714] overflow-x-auto">
          <div className="flex items-center gap-1">
            {(
              [
                { id: 'readiness', label: 'Readiness & Manual Approval' },
                {
                  id: 'deliverables',
                  label: `Deliverables (${readiness.frontendDeliverables.length + readiness.backendDeliverables.length})`,
                },
                {
                  id: 'testing_issues',
                  label: `Tests & Issues (${readiness.unresolvedIssues.length} open)`,
                },
                { id: 'docs_handover', label: 'Docs, Summary & Handover' },
                { id: 'history', label: `Delivery History (${history.length})` },
              ] as Array<{ id: DeliveryTab; label: string }>
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === t.id
                    ? 'border-emerald-400 text-white'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="hidden lg:flex items-center gap-3 pb-2 text-[11px]">
            {onNavigateToFileManager && (
              <button
                onClick={onNavigateToFileManager}
                className="text-emerald-400 hover:text-emerald-300 font-medium flex items-center gap-1"
              >
                <span>Project Files</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
            {onNavigateToFiles && (
              <button
                onClick={onNavigateToFiles}
                className="text-cyan-400 hover:text-cyan-300 font-medium flex items-center gap-1"
              >
                <span>Code Explorer</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
            {onNavigateToTesting && (
              <button
                onClick={onNavigateToTesting}
                className="text-purple-400 hover:text-purple-300 font-medium flex items-center gap-1"
              >
                <span>Testing Reports</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        <div className="p-5">
          {/* TAB 1: READINESS GATE & MANUAL CLIENT APPROVAL */}
          {activeTab === 'readiness' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Strict Verification Checklist */}
              <div className="lg:col-span-7 space-y-4">
                <div className="space-y-1">
                  <h2 className="text-sm font-bold text-white">
                    Strict Delivery Readiness Verification
                  </h2>
                  <p className="text-xs text-slate-400">
                    A project is eligible for client delivery only when frontend and backend deliverables exist, QA tests have passed, and zero unresolved issues remain.
                  </p>
                </div>

                <div className="space-y-2.5">
                  {readiness.checks.map((chk) => (
                    <div
                      key={chk.id}
                      className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 text-xs ${
                        chk.passed
                          ? 'bg-[#040714] border-emerald-800/50'
                          : 'bg-red-950/15 border-red-700/50'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        {chk.passed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <div className="font-semibold text-white">{chk.label}</div>
                          <div className="text-slate-400 mt-0.5">{chk.detail}</div>
                        </div>
                      </div>
                      <span
                        className={`font-mono text-[10px] uppercase font-bold shrink-0 ${
                          chk.passed ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {chk.passed ? 'PASSED' : 'BLOCKED'}
                      </span>
                    </div>
                  ))}
                </div>

                {latestDelivery && (
                  <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-700/40 text-xs space-y-1">
                    <div className="flex items-center justify-between font-mono text-emerald-300 font-semibold">
                      <span>LATEST RECORDED CLIENT APPROVAL</span>
                      <span>{latestDelivery.versionTag}</span>
                    </div>
                    <p className="text-slate-200">
                      Approved manually by <strong>{latestDelivery.approvedBy}</strong> on{' '}
                      {new Date(latestDelivery.deliveredAt).toLocaleString()} ({latestDelivery.testPassSummary}).
                    </p>
                  </div>
                )}
              </div>

              {/* Right: Explicit Manual Client Approval Form */}
              <div className="lg:col-span-5 bg-[#040714] border border-purple-900/30 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-purple-900/30 pb-3">
                  <h3 className="text-xs font-mono uppercase text-white font-bold flex items-center gap-2">
                    <Lock className="w-4 h-4 text-emerald-400" />
                    <span>Manual Client Approval Gate</span>
                  </h3>
                  <span
                    className={`text-[10px] font-mono uppercase font-semibold ${
                      readiness.readyForDelivery ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {readiness.readyForDelivery ? 'Unlocked' : 'Locked'}
                  </span>
                </div>

                {!readiness.readyForDelivery && (
                  <div className="p-3.5 rounded-xl bg-amber-950/25 border border-amber-700/50 text-xs space-y-1.5">
                    <div className="font-semibold text-amber-300 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>Delivery Approval Disabled</span>
                    </div>
                    <p className="text-amber-200/90">
                      Resolve the failing readiness checks on the left before this project can be marked ready or approved for client delivery.
                    </p>
                  </div>
                )}

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="font-semibold text-slate-300 block mb-1">
                      Approving Client / Executive Name *
                    </label>
                    <input
                      type="text"
                      value={approvedBy}
                      disabled={!readiness.readyForDelivery}
                      onChange={(e) => setApprovedBy(e.target.value)}
                      placeholder="Enter full name of authorizing approver"
                      className="w-full px-3 py-2 rounded-xl bg-[#070b1c] border border-purple-900/40 disabled:opacity-50 text-white focus:outline-none focus:border-emerald-400"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-300 block mb-1">
                      Release &amp; Sign-Off Notes
                    </label>
                    <textarea
                      rows={3}
                      value={approvalNotes}
                      disabled={!readiness.readyForDelivery}
                      onChange={(e) => setApprovalNotes(e.target.value)}
                      placeholder="Optional acceptance conditions or deployment instructions..."
                      className="w-full px-3 py-2 rounded-xl bg-[#070b1c] border border-purple-900/40 disabled:opacity-50 text-white focus:outline-none focus:border-emerald-400 resize-none"
                    />
                  </div>

                  <label
                    className={`flex items-start gap-2.5 p-3 rounded-xl border text-[11px] ${
                      readiness.readyForDelivery
                        ? 'bg-[#070b1c] border-purple-900/30 text-slate-200 cursor-pointer'
                        : 'bg-[#070b1c]/40 border-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={approvalConfirmed}
                      disabled={!readiness.readyForDelivery}
                      onChange={(e) => setApprovalConfirmed(e.target.checked)}
                      className="mt-0.5 rounded border-slate-700 bg-[#040714] text-emerald-500"
                    />
                    <span>
                      I have reviewed the frontend and backend deliverables, QA testing reports, and handover document, and manually authorize release to the client.
                    </span>
                  </label>

                  <button
                    onClick={handleManualClientApproval}
                    disabled={
                      !readiness.readyForDelivery || !approvalConfirmed || !approvedBy.trim()
                    }
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-xs flex items-center justify-center gap-2"
                  >
                    <Check className="w-4 h-4" />
                    <span>Approve &amp; Record Client Delivery</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: FRONTEND & BACKEND DELIVERABLES */}
          {activeTab === 'deliverables' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Frontend Deliverables */}
                <div className="bg-[#040714] border border-purple-900/30 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-purple-900/30 pb-2.5">
                    <span className="text-xs font-mono uppercase font-bold text-cyan-300 flex items-center gap-2">
                      <Code2 className="w-4 h-4" />
                      <span>Frontend Deliverables ({readiness.frontendDeliverables.length})</span>
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-slate-400">
                      {readiness.frontendDeliverables.reduce((a, f) => a + f.linesOfCode, 0)} LOC
                    </span>
                  </div>

                  {readiness.frontendDeliverables.length === 0 ? (
                    <p className="text-xs text-amber-300 py-4 text-center">
                      No frontend artifacts generated yet.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {readiness.frontendDeliverables.map((f) => (
                        <button
                          key={f.id}
                          onClick={() => setInspectedFile(f)}
                          className={`w-full text-left p-3 rounded-lg border transition-colors text-xs ${
                            inspectedFile?.id === f.id
                              ? 'bg-cyan-950/30 border-cyan-500/60 text-white'
                              : 'bg-[#070b1c] border-purple-900/20 hover:border-cyan-700/50 text-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between font-mono">
                            <span className="font-semibold text-cyan-300 truncate">{f.filePath}</span>
                            <span className="tabular-nums text-[10px] text-slate-400 shrink-0">
                              {f.linesOfCode} LOC
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1 line-clamp-1">{f.description}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Backend Deliverables */}
                <div className="bg-[#040714] border border-purple-900/30 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-purple-900/30 pb-2.5">
                    <span className="text-xs font-mono uppercase font-bold text-emerald-300 flex items-center gap-2">
                      <Server className="w-4 h-4" />
                      <span>Backend &amp; Database Deliverables ({readiness.backendDeliverables.length})</span>
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-slate-400">
                      {readiness.backendDeliverables.reduce((a, f) => a + f.linesOfCode, 0)} LOC
                    </span>
                  </div>

                  {readiness.backendDeliverables.length === 0 ? (
                    <p className="text-xs text-amber-300 py-4 text-center">
                      No backend or database artifacts generated yet.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {readiness.backendDeliverables.map((f) => (
                        <button
                          key={f.id}
                          onClick={() => setInspectedFile(f)}
                          className={`w-full text-left p-3 rounded-lg border transition-colors text-xs ${
                            inspectedFile?.id === f.id
                              ? 'bg-emerald-950/30 border-emerald-500/60 text-white'
                              : 'bg-[#070b1c] border-purple-900/20 hover:border-emerald-700/50 text-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between font-mono">
                            <span className="font-semibold text-emerald-300 truncate">{f.filePath}</span>
                            <span className="tabular-nums text-[10px] text-slate-400 shrink-0">
                              {f.linesOfCode} LOC
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1 line-clamp-1">{f.description}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {inspectedFile && (
                <div className="bg-[#040714] border border-purple-900/30 rounded-xl overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-purple-900/30 flex items-center justify-between text-xs font-mono">
                    <span className="text-white font-semibold">{inspectedFile.filePath}</span>
                    <span className="text-slate-400 tabular-nums">{inspectedFile.linesOfCode} LOC</span>
                  </div>
                  <pre className="p-4 text-[11px] font-mono text-slate-200 max-h-80 overflow-auto">
                    <code>{inspectedFile.content}</code>
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: TESTING REPORTS & UNRESOLVED ISSUES */}
          {activeTab === 'testing_issues' && (
            <div className="space-y-5">
              {/* Unresolved Issues Panel */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-mono uppercase text-slate-300 font-bold flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-400" />
                  <span>Unresolved Issues &amp; Delivery Blockers ({readiness.unresolvedIssues.length})</span>
                </h3>

                {readiness.unresolvedIssues.length === 0 ? (
                  <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-800/40 text-xs text-emerald-200 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Zero unresolved test failures, vulnerabilities, failed tasks, or file conflicts.</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {readiness.unresolvedIssues.map((iss) => (
                      <div
                        key={iss.id}
                        className="p-3.5 rounded-xl bg-[#040714] border border-red-800/50 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-white">{iss.title}</span>
                          <div className="flex items-center gap-2 font-mono text-[10px] uppercase">
                            <span className="text-red-300 font-bold">{iss.severity}</span>
                            {iss.targetFile && <span className="text-slate-400">{iss.targetFile}</span>}
                          </div>
                        </div>
                        <p className="text-slate-300">{iss.description}</p>
                        {iss.remediation && (
                          <p className="text-[11px] text-cyan-300">Remediation: {iss.remediation}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Testing Reports List */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-mono uppercase text-slate-300 font-bold flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-purple-400" />
                    <span>Executed QA Testing Reports ({readiness.allTestReports.length})</span>
                  </h3>
                  {onNavigateToTesting && (
                    <button
                      onClick={onNavigateToTesting}
                      className="text-xs text-purple-400 hover:text-purple-300 font-semibold"
                    >
                      Open QA Harness →
                    </button>
                  )}
                </div>

                {readiness.allTestReports.length === 0 ? (
                  <div className="p-6 rounded-xl bg-[#040714] border border-dashed border-amber-700/50 text-center text-xs space-y-2">
                    <AlertCircle className="w-6 h-6 text-amber-400 mx-auto" />
                    <p className="text-amber-200 font-semibold">No QA Tests Executed Yet</p>
                    <p className="text-slate-400">
                      This project cannot be marked ready for delivery until required tests actually run and pass.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {readiness.allTestReports.map((rpt) => (
                      <div
                        key={rpt.id}
                        className="p-4 rounded-xl bg-[#040714] border border-purple-900/30 space-y-3 text-xs"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <div className="font-semibold text-white">{rpt.triggeredBy}</div>
                            <div className="font-mono text-[11px] text-slate-400">
                              {new Date(rpt.executedAt).toLocaleString()} · {rpt.environment}
                            </div>
                          </div>
                          <div className="font-mono tabular-nums flex items-center gap-3">
                            <span className={rpt.status === 'passed' ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                              {rpt.passedCount}/{rpt.totalTests} PASSED
                            </span>
                            <span className="text-cyan-300">Security {rpt.securityScore}/100</span>
                            <span className="text-slate-300">{rpt.coveragePercentage}% cov</span>
                          </div>
                        </div>
                        <p className="text-slate-300">{rpt.summary}</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {rpt.testCases.map((tc) => (
                            <div
                              key={tc.id}
                              className="px-3 py-2 rounded-lg bg-[#070b1c] border border-purple-900/20 flex items-center justify-between gap-2 text-[11px]"
                            >
                              <span className="text-slate-200 truncate">{tc.name}</span>
                              <span
                                className={`font-mono uppercase font-bold shrink-0 ${
                                  tc.status === 'passed' ? 'text-emerald-400' : 'text-red-400'
                                }`}
                              >
                                {tc.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: PROJECT DOCUMENTATION, CLIENT SUMMARY & HANDOVER DOCUMENT */}
          {activeTab === 'docs_handover' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-[#040714] border border-purple-900/30">
                <div className="flex items-center gap-1 p-1 rounded-lg bg-[#070b1c] border border-purple-900/30 w-fit">
                  {(
                    [
                      { id: 'summary', label: 'Client Delivery Summary' },
                      { id: 'handover', label: 'Handover Document' },
                      { id: 'documentation', label: 'Project Documentation' },
                    ] as Array<{ id: DocKind; label: string }>
                  ).map((d) => (
                    <button
                      key={d.id}
                      onClick={() => setActiveDocKind(d.id)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                        activeDocKind === d.id
                          ? 'bg-purple-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={handleCompileDocs}
                    className="px-3 py-1.5 rounded-lg bg-[#070b1c] border border-purple-800/50 hover:border-cyan-400 text-xs text-slate-200 font-semibold flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Compile Verified Docs</span>
                  </button>

                  <button
                    onClick={handleGenerateDocsAI}
                    disabled={isGeneratingAI}
                    className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-xs text-white font-semibold flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{isGeneratingAI ? 'Synthesizing...' : 'Generate via Gemini AI'}</span>
                  </button>

                  {bundle && (
                    <>
                      <button
                        onClick={handleCopyDoc}
                        className="px-3 py-1.5 rounded-lg bg-[#070b1c] border border-slate-700 text-xs text-slate-300 font-mono flex items-center gap-1"
                      >
                        {copiedDoc ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedDoc ? 'Copied' : 'Copy'}</span>
                      </button>
                      <button
                        onClick={() => handleDownloadMarkdown(activeDocText, activeDocKind)}
                        className="px-3 py-1.5 rounded-lg bg-[#070b1c] border border-slate-700 text-xs text-slate-300 font-mono flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download .md</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {!bundle ? (
                <div className="p-10 rounded-xl bg-[#040714] border border-dashed border-purple-900/30 text-center space-y-3 text-xs">
                  <FileCode className="w-8 h-8 text-slate-600 mx-auto" />
                  <p className="text-slate-300 font-semibold">
                    No Delivery Documentation Generated Yet
                  </p>
                  <p className="text-slate-400 max-w-md mx-auto">
                    Generate grounded Project Documentation, Client Delivery Summary, and Handover Document from this project's verified artifacts and QA reports.
                  </p>
                  <button
                    onClick={handleCompileDocs}
                    className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold"
                  >
                    Generate Documentation Bundle
                  </button>
                </div>
              ) : (
                <div className="rounded-xl bg-[#02040d] border border-purple-900/30 overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-purple-900/30 flex items-center justify-between text-[11px] font-mono text-slate-400">
                    <span>
                      Source: {bundle.source === 'gemini-ai' ? 'Gemini AI Synthesis' : 'Verified Project Data'}
                    </span>
                    <span>Generated {new Date(bundle.generatedAt).toLocaleString()}</span>
                  </div>
                  <pre className="p-4 text-xs font-mono text-slate-200 whitespace-pre-wrap leading-relaxed max-h-[460px] overflow-y-auto">
                    <code>{activeDocText}</code>
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: PERSISTENT DELIVERY HISTORY */}
          {activeTab === 'history' && (
            <div className="space-y-4">
              {history.length === 0 ? (
                <div className="p-10 rounded-xl bg-[#040714] border border-dashed border-purple-900/30 text-center space-y-2 text-xs">
                  <History className="w-8 h-8 text-slate-600 mx-auto" />
                  <p className="text-slate-300 font-semibold">No Recorded Deliveries Yet</p>
                  <p className="text-slate-400 max-w-md mx-auto">
                    Projects are never automatically published or delivered. Once readiness gates pass, manually approve delivery on the first tab to log an immutable delivery record here.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-5 space-y-2.5">
                    {history.map((rec) => {
                      const active = inspectedHistoryRecord?.id === rec.id;
                      return (
                        <button
                          key={rec.id}
                          onClick={() => setInspectedHistoryRecord(rec)}
                          className={`w-full text-left p-4 rounded-xl border transition-colors text-xs space-y-1.5 ${
                            active
                              ? 'bg-emerald-950/25 border-emerald-500/60 text-white'
                              : 'bg-[#040714] border-purple-900/30 hover:border-purple-700/50 text-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between font-mono">
                            <span className="font-bold text-emerald-300">{rec.versionTag}</span>
                            <span className="text-[10px] text-slate-400 tabular-nums">
                              {new Date(rec.deliveredAt).toLocaleString()}
                            </span>
                          </div>
                          <div className="font-semibold text-white">
                            Approved by {rec.approvedBy}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                            {rec.frontendCount} FE + {rec.backendCount} BE files · {rec.testPassSummary} · Sec {rec.securityScore}/100
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="lg:col-span-7 bg-[#040714] border border-purple-900/30 rounded-xl p-4 space-y-3 text-xs">
                    {inspectedHistoryRecord ? (
                      <>
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-purple-900/30 pb-2.5">
                          <div>
                            <h4 className="font-bold text-white">
                              Delivery Record {inspectedHistoryRecord.versionTag}
                            </h4>
                            <p className="text-[11px] text-slate-400">
                              Approved by {inspectedHistoryRecord.approvedBy} · {inspectedHistoryRecord.approvalNotes}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#070b1c] border border-purple-900/30">
                              {(
                                [
                                  { id: 'handover', label: 'Handover' },
                                  { id: 'summary', label: 'Summary' },
                                  { id: 'documentation', label: 'Docs' },
                                ] as Array<{ id: DocKind; label: string }>
                              ).map((dk) => (
                                <button
                                  key={dk.id}
                                  onClick={() => setHistoryDocKind(dk.id)}
                                  className={`px-2 py-1 rounded text-[10px] font-medium transition-colors ${
                                    historyDocKind === dk.id
                                      ? 'bg-emerald-600 text-white'
                                      : 'text-slate-400 hover:text-white'
                                  }`}
                                >
                                  {dk.label}
                                </button>
                              ))}
                            </div>
                            <button
                              onClick={() => {
                                const content =
                                  historyDocKind === 'handover'
                                    ? inspectedHistoryRecord.handoverDocumentMarkdown
                                    : historyDocKind === 'summary'
                                    ? inspectedHistoryRecord.deliverySummaryMarkdown
                                    : inspectedHistoryRecord.documentationMarkdown;
                                handleDownloadMarkdown(
                                  content,
                                  `${historyDocKind}-${inspectedHistoryRecord.versionTag}`
                                );
                              }}
                              className="px-3 py-1.5 rounded-lg bg-[#070b1c] border border-emerald-700/50 text-emerald-300 font-mono flex items-center gap-1"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download .md</span>
                            </button>
                          </div>
                        </div>
                        <pre className="p-3 rounded-lg bg-[#02040d] border border-purple-900/20 font-mono text-[11px] text-slate-200 whitespace-pre-wrap max-h-96 overflow-y-auto">
                          <code>
                            {historyDocKind === 'handover'
                              ? inspectedHistoryRecord.handoverDocumentMarkdown
                              : historyDocKind === 'summary'
                              ? inspectedHistoryRecord.deliverySummaryMarkdown
                              : inspectedHistoryRecord.documentationMarkdown}
                          </code>
                        </pre>
                      </>
                    ) : (
                      <div className="p-8 text-center text-slate-400">
                        Select a delivery record on the left to inspect its frozen handover, summary, or documentation.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
export default ClientDeliveryWorkspace;
