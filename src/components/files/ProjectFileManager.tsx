import React, { useEffect, useMemo, useState } from 'react';
import {
  FileConflictRecord,
  ManagedProjectFile,
  ProjectVersionSnapshot,
  ProjectWorkspaceState,
  SoftwareProject,
  WorkspaceSectionTab,
} from '../../types';
import { ProjectFileManagerService } from '../../services/projectFileManager';
import { StorageService } from '../../services/storage';
import { OrchestrationService } from '../../services/orchestrator';
import {
  AlertTriangle,
  Archive,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Database,
  Download,
  FileCode,
  FileText,
  FolderGit2,
  FolderTree,
  GitBranch,
  History,
  Lock,
  RefreshCw,
  RotateCcw,
  Search,
  Server,
  ShieldAlert,
  ShieldCheck,
  TestTube2,
  Trash2,
} from 'lucide-react';

interface ProjectFileManagerProps {
  projects: SoftwareProject[];
  activeProjectId?: string;
  onRefreshData: () => void;
  onOpenNewProject?: () => void;
  onNavigateToOrchestrator?: () => void;
}

const WORKSPACE_SECTIONS: Array<{
  id: WorkspaceSectionTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'source_code', label: 'Source Code', icon: FolderTree },
  { id: 'frontend', label: 'Frontend', icon: Code2 },
  { id: 'backend', label: 'Backend', icon: Server },
  { id: 'database', label: 'Database', icon: Database },
  { id: 'tests', label: 'Tests', icon: TestTube2 },
  { id: 'documentation', label: 'Documentation', icon: FileText },
  { id: 'build_reports', label: 'Build Reports', icon: ShieldCheck },
];

export const ProjectFileManager: React.FC<ProjectFileManagerProps> = ({
  projects,
  activeProjectId,
  onRefreshData,
  onOpenNewProject,
  onNavigateToOrchestrator,
}) => {
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    activeProjectId || projects[0]?.id || ''
  );

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) || projects[0] || null,
    [projects, selectedProjectId]
  );

  const [workspace, setWorkspace] = useState<ProjectWorkspaceState>(() =>
    selectedProject
      ? ProjectFileManagerService.getWorkspace(selectedProject.id)
      : { projectId: '', files: [], pendingConflicts: [], versions: [], auditTrail: [] }
  );

  const [activeSection, setActiveSection] = useState<WorkspaceSectionTab>('source_code');
  const [selectedFileId, setSelectedFileId] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusBanner, setStatusBanner] = useState<{
    type: 'info' | 'success' | 'warn' | 'error';
    message: string;
  } | null>(null);
  const [copiedFileId, setCopiedFileId] = useState<string | null>(null);
  const [showSnapshotBar, setShowSnapshotBar] = useState(false);
  const [snapshotSummary, setSnapshotSummary] = useState('');
  const [pendingDeleteFileId, setPendingDeleteFileId] = useState<string | null>(null);
  const [pendingRestoreVersion, setPendingRestoreVersion] = useState<ProjectVersionSnapshot | null>(null);
  const [expandedConflictId, setExpandedConflictId] = useState<string | null>(null);
  const [isExportingZip, setIsExportingZip] = useState(false);
  const [includeReportsInZip, setIncludeReportsInZip] = useState(true);

  useEffect(() => {
    if (activeProjectId && projects.some((p) => p.id === activeProjectId)) {
      setSelectedProjectId(activeProjectId);
    } else if (!selectedProjectId && projects[0]) {
      setSelectedProjectId(projects[0].id);
    }
  }, [activeProjectId, projects, selectedProjectId]);

  useEffect(() => {
    if (!selectedProject) return;
    const ws = ProjectFileManagerService.getWorkspace(selectedProject.id);
    setWorkspace(ws);
    setSelectedFileId(ws.files[0]?.id || '');
    setPendingDeleteFileId(null);
    setPendingRestoreVersion(null);
  }, [selectedProject?.id]);

  useEffect(() => {
    const sync = () => {
      if (selectedProject) {
        setWorkspace(ProjectFileManagerService.getWorkspace(selectedProject.id));
      }
    };
    window.addEventListener('nexora-file-workspace-updated', sync);
    return () => window.removeEventListener('nexora-file-workspace-updated', sync);
  }, [selectedProject?.id]);

  if (!selectedProject) {
    return (
      <div className="bg-[#070b1c] border border-purple-900/30 rounded-2xl p-10 text-center space-y-4">
        <FolderGit2 className="w-10 h-10 text-slate-500 mx-auto" />
        <div className="space-y-1">
          <h2 className="text-base font-bold text-white">No Software Project Available</h2>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Create a project and run specialized agents to collect generated files into a structured repository workspace.
          </p>
        </div>
        {onOpenNewProject && (
          <button
            onClick={onOpenNewProject}
            className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold"
          >
            Create New Project
          </button>
        )}
      </div>
    );
  }

  const rawAgentFilesCount = StorageService.getGeneratedFiles(selectedProject.id).length;
  const testReports = StorageService.getTestReports(selectedProject.id);
  const latestRun = OrchestrationService.getLatestRunForProject(selectedProject.id);

  // Filter files belonging to current workspace section
  const sectionFiles = useMemo(() => {
    return workspace.files.filter((file) => {
      const matchesQuery =
        !searchTerm.trim() ||
        file.normalizedPath.toLowerCase().includes(searchTerm.toLowerCase()) ||
        file.description.toLowerCase().includes(searchTerm.toLowerCase());
      if (!matchesQuery) return false;

      if (activeSection === 'source_code') return true;
      if (activeSection === 'frontend') return file.section === 'frontend';
      if (activeSection === 'backend') return file.section === 'backend';
      if (activeSection === 'database') return file.section === 'database';
      if (activeSection === 'tests') return file.section === 'tests';
      if (activeSection === 'documentation') {
        return (
          file.section === 'documentation' ||
          file.section === 'root' ||
          file.fileName.endsWith('package.json') ||
          file.fileName === 'README.md' ||
          file.fileName === '.env.example'
        );
      }
      return false;
    });
  }, [workspace.files, activeSection, searchTerm]);

  const activeFile: ManagedProjectFile | null =
    sectionFiles.find((f) => f.id === selectedFileId) || sectionFiles[0] || null;

  // Group files by top-level directory for clean folder display
  const groupedTree = useMemo(() => {
    const groups: Record<string, ManagedProjectFile[]> = {};
    sectionFiles.forEach((f) => {
      const parts = f.normalizedPath.split('/');
      const dir = parts.length > 1 ? parts.slice(0, -1).join('/') : './ (root)';
      if (!groups[dir]) groups[dir] = [];
      groups[dir].push(f);
    });
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [sectionFiles]);

  const totalLoc = workspace.files.reduce((acc, f) => acc + f.linesOfCode, 0);
  const totalBytes = workspace.files.reduce((acc, f) => acc + f.sizeBytes, 0);
  const currentVersionTag = workspace.versions[0]?.versionTag || 'Working Tree';

  const sectionCount = (sec: WorkspaceSectionTab): number => {
    if (sec === 'source_code') return workspace.files.length;
    if (sec === 'frontend') return workspace.files.filter((f) => f.section === 'frontend').length;
    if (sec === 'backend') return workspace.files.filter((f) => f.section === 'backend').length;
    if (sec === 'database') return workspace.files.filter((f) => f.section === 'database').length;
    if (sec === 'tests') return workspace.files.filter((f) => f.section === 'tests').length;
    if (sec === 'documentation') {
      return workspace.files.filter(
        (f) =>
          f.section === 'documentation' ||
          f.section === 'root' ||
          f.fileName.endsWith('package.json')
      ).length;
    }
    if (sec === 'build_reports') return testReports.length + workspace.versions.length;
    return 0;
  };

  // Actions
  const handleCollectAgentFiles = () => {
    const res = ProjectFileManagerService.collectFromAgents(selectedProject);
    setWorkspace(res.workspace);
    onRefreshData();

    if (res.conflictsDetected > 0) {
      setStatusBanner({
        type: 'warn',
        message: `Collected ${res.addedCount} new file(s), skipped ${res.skippedIdentical} unchanged, and paused ${res.conflictsDetected} conflicting file(s) for confirmation.`,
      });
    } else if (res.addedCount > 0) {
      setStatusBanner({
        type: 'success',
        message: `Collected ${res.addedCount} generated file(s) into project directory structure (${res.skippedIdentical} unchanged).`,
      });
    } else if (rawAgentFilesCount === 0) {
      setStatusBanner({
        type: 'info',
        message: 'No agent-generated files exist for this project yet. Run Frontend, Backend, Testing, or the Orchestrator first.',
      });
    } else {
      setStatusBanner({
        type: 'info',
        message: `Workspace is already synchronized (${res.skippedIdentical} file(s) verified).`,
      });
    }
  };

  const handleGenerateAllConfigsAndDocs = () => {
    if (workspace.files.length === 0) {
      setStatusBanner({
        type: 'warn',
        message: 'Collect at least one agent-generated file first so package configs, README, and .env.example reflect real project artifacts.',
      });
      return;
    }

    const r1 = ProjectFileManagerService.generatePackageConfigs(selectedProject);
    const r2 = ProjectFileManagerService.generateReadme(selectedProject);
    const r3 = ProjectFileManagerService.generateEnvExample(selectedProject);
    const totalAdded = r1.addedCount + r2.addedCount + r3.addedCount;
    const totalConflicts = r1.conflictsDetected + r2.conflictsDetected + r3.conflictsDetected;

    setWorkspace(ProjectFileManagerService.getWorkspace(selectedProject.id));

    if (totalConflicts > 0) {
      setStatusBanner({
        type: 'warn',
        message: `Added ${totalAdded} configuration file(s). ${totalConflicts} existing config/doc file(s) differ and await your overwrite confirmation.`,
      });
    } else {
      setStatusBanner({
        type: 'success',
        message: `Generated ${totalAdded} project config & documentation file(s) (package.json, README.md, .env.example).`,
      });
    }
  };

  const handleGenerateSingleConfig = (kind: 'package' | 'readme' | 'env') => {
    const res =
      kind === 'package'
        ? ProjectFileManagerService.generatePackageConfigs(selectedProject)
        : kind === 'readme'
        ? ProjectFileManagerService.generateReadme(selectedProject)
        : ProjectFileManagerService.generateEnvExample(selectedProject);

    setWorkspace(res.workspace);
    if (res.conflictsDetected > 0) {
      setStatusBanner({
        type: 'warn',
        message: `Existing file differs — confirmation queued in the Conflict Resolution panel before overwriting.`,
      });
    } else if (res.addedCount > 0) {
      setStatusBanner({
        type: 'success',
        message: `Added ${res.addedCount} configuration file(s) to the workspace.`,
      });
    } else {
      setStatusBanner({
        type: 'info',
        message: 'Target configuration file is already up to date.',
      });
    }
  };

  const handleResolveConflict = (
    conflict: FileConflictRecord,
    action: 'overwrite' | 'keep_existing' | 'keep_both_renamed'
  ) => {
    const updated = ProjectFileManagerService.resolveConflict(
      selectedProject.id,
      conflict.id,
      action
    );
    setWorkspace(updated);
    setStatusBanner({
      type: 'success',
      message:
        action === 'overwrite'
          ? `Confirmed overwrite for "${conflict.existingPath}".`
          : action === 'keep_existing'
          ? `Kept existing "${conflict.existingPath}" untouched.`
          : `Saved both files cleanly without overwriting "${conflict.existingPath}".`,
    });
  };

  const handleCreateSnapshot = () => {
    if (workspace.files.length === 0) return;
    const res = ProjectFileManagerService.createVersionSnapshot(
      selectedProject.id,
      snapshotSummary
    );
    setWorkspace(res.workspace);
    setSnapshotSummary('');
    setShowSnapshotBar(false);
    setStatusBanner({
      type: 'success',
      message: `Saved immutable project version ${res.snapshot.versionTag} (${res.snapshot.fileCount} files).`,
    });
  };

  const handleConfirmRestore = () => {
    if (!pendingRestoreVersion) return;
    const updated = ProjectFileManagerService.restoreVersionSnapshot(
      selectedProject.id,
      pendingRestoreVersion.id
    );
    setWorkspace(updated);
    setStatusBanner({
      type: 'success',
      message: `Restored project workspace to ${pendingRestoreVersion.versionTag}.`,
    });
    setPendingRestoreVersion(null);
  };

  const handleConfirmDeleteFile = () => {
    if (!pendingDeleteFileId) return;
    const updated = ProjectFileManagerService.deleteWorkspaceFile(
      selectedProject.id,
      pendingDeleteFileId
    );
    setWorkspace(updated);
    setPendingDeleteFileId(null);
    setStatusBanner({
      type: 'info',
      message: 'Removed file from workspace directory.',
    });
  };

  const handleExportZip = async () => {
    if (workspace.files.length === 0 || isExportingZip) return;
    setIsExportingZip(true);
    try {
      const result = await ProjectFileManagerService.exportAsZip(
        selectedProject,
        includeReportsInZip
      );
      setWorkspace(ProjectFileManagerService.getWorkspace(selectedProject.id));
      setStatusBanner({
        type: 'success',
        message: `Exported ${result.fileName} (${result.fileCount} files, ${(result.zipSizeBytes / 1024).toFixed(1)} KB).`,
      });
    } catch (err: any) {
      setStatusBanner({
        type: 'error',
        message: err?.message || 'Failed to package ZIP archive.',
      });
    } finally {
      setIsExportingZip(false);
    }
  };

  const handleCopyFile = (file: ManagedProjectFile) => {
    navigator.clipboard.writeText(file.content);
    setCopiedFileId(file.id);
    setTimeout(() => setCopiedFileId(null), 1800);
  };

  const handleDownloadSingleFile = (file: ManagedProjectFile) => {
    const blob = new Blob([file.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* 1. HEADER & PROJECT REPOSITORY CONTROLS */}
      <section className="bg-[#070b1c] border border-purple-900/30 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-300">
              <FolderTree className="w-4 h-4 text-cyan-400" />
              <span>NEXORA PROJECT FILE MANAGEMENT SYSTEM</span>
            </div>
            <h1 className="text-lg font-bold text-white tracking-tight">
              {selectedProject.title}
            </h1>
            <p className="text-xs text-slate-400">
              {selectedProject.clientCompany} ·{' '}
              <span className="font-mono tabular-nums text-slate-300">
                {rawAgentFilesCount} raw agent artifact(s) available
              </span>{' '}
              · Zero fabricated files · Non-destructive overwrite guard
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedProject.id}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#040714] border border-purple-900/40 text-xs text-slate-200 focus:outline-none focus:border-cyan-400 max-w-[230px]"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>

            <button
              onClick={handleCollectAgentFiles}
              className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Collect Agent Files</span>
            </button>

            <button
              onClick={handleGenerateAllConfigsAndDocs}
              disabled={workspace.files.length === 0}
              className="px-3.5 py-2 rounded-xl bg-[#040714] hover:bg-slate-900 disabled:opacity-40 border border-purple-800/50 text-purple-200 text-xs font-semibold flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5 text-purple-400" />
              <span>Generate Configs &amp; README</span>
            </button>

            <button
              onClick={() => setShowSnapshotBar(!showSnapshotBar)}
              disabled={workspace.files.length === 0}
              className="px-3.5 py-2 rounded-xl bg-[#040714] hover:bg-slate-900 disabled:opacity-40 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5"
            >
              <History className="w-3.5 h-3.5 text-cyan-400" />
              <span>Save Version</span>
            </button>

            <button
              onClick={handleExportZip}
              disabled={workspace.files.length === 0 || isExportingZip}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>{isExportingZip ? 'Packaging...' : 'Export ZIP'}</span>
            </button>
          </div>
        </div>

        {/* Metrics Strip */}
        <div className="pt-3 border-t border-purple-900/30 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
          <div className="px-3 py-2 rounded-xl bg-[#040714] border border-purple-900/20">
            <span className="text-[10px] font-mono uppercase text-slate-400 block">Managed Files</span>
            <span className="font-mono tabular-nums font-bold text-white text-sm mt-0.5 block">
              {workspace.files.length}
            </span>
          </div>
          <div className="px-3 py-2 rounded-xl bg-[#040714] border border-purple-900/20">
            <span className="text-[10px] font-mono uppercase text-slate-400 block">Total Code</span>
            <span className="font-mono tabular-nums font-bold text-cyan-300 text-sm mt-0.5 block">
              {totalLoc} LOC
            </span>
          </div>
          <div className="px-3 py-2 rounded-xl bg-[#040714] border border-purple-900/20">
            <span className="text-[10px] font-mono uppercase text-slate-400 block">Bundle Size</span>
            <span className="font-mono tabular-nums font-bold text-slate-200 text-sm mt-0.5 block">
              {(totalBytes / 1024).toFixed(1)} KB
            </span>
          </div>
          <div className="px-3 py-2 rounded-xl bg-[#040714] border border-purple-900/20">
            <span className="text-[10px] font-mono uppercase text-slate-400 block">Active Version</span>
            <span className="font-mono tabular-nums font-bold text-purple-300 text-sm mt-0.5 block">
              {currentVersionTag} ({workspace.versions.length})
            </span>
          </div>
          <div className="px-3 py-2 rounded-xl bg-[#040714] border border-purple-900/20">
            <span className="text-[10px] font-mono uppercase text-slate-400 block">Conflicts</span>
            <span
              className={`font-mono tabular-nums font-bold text-sm mt-0.5 block ${
                workspace.pendingConflicts.length > 0 ? 'text-amber-400' : 'text-emerald-400'
              }`}
            >
              {workspace.pendingConflicts.length} pending
            </span>
          </div>
        </div>

        {/* Snapshot Creation Drawer */}
        {showSnapshotBar && (
          <div className="pt-3 border-t border-purple-900/30 flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
            <input
              type="text"
              value={snapshotSummary}
              onChange={(e) => setSnapshotSummary(e.target.value)}
              placeholder="Version release note (e.g., Added auth middleware and schema v1)..."
              className="flex-1 px-3 py-2 rounded-xl bg-[#040714] border border-cyan-800/50 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
            />
            <div className="flex items-center gap-2">
              <button
                onClick={handleCreateSnapshot}
                className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold"
              >
                Commit Snapshot
              </button>
              <button
                onClick={() => setShowSnapshotBar(false)}
                className="px-3 py-2 rounded-xl bg-[#040714] border border-slate-700 text-slate-300 text-xs"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Status Notification */}
      {statusBanner && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs flex items-center justify-between gap-3 ${
            statusBanner.type === 'success'
              ? 'bg-emerald-950/30 border-emerald-700/50 text-emerald-200'
              : statusBanner.type === 'warn'
              ? 'bg-amber-950/30 border-amber-700/50 text-amber-200'
              : statusBanner.type === 'error'
              ? 'bg-red-950/30 border-red-700/50 text-red-200'
              : 'bg-[#070b1c] border-purple-800/40 text-slate-200'
          }`}
        >
          <span>{statusBanner.message}</span>
          <button
            onClick={() => setStatusBanner(null)}
            className="text-[11px] font-mono text-slate-400 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 2. DUPLICATE & OVERWRITE CONFLICT CONFIRMATION PANEL */}
      {workspace.pendingConflicts.length > 0 && (
        <section className="bg-[#0b1228] border border-amber-500/50 rounded-2xl p-5 space-y-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-white">
                Duplicate / Overwrite Confirmation Required ({workspace.pendingConflicts.length})
              </h2>
              <p className="text-xs text-amber-200/90 mt-0.5">
                Existing project files are protected. Review each conflict below and choose whether to overwrite, keep existing, or keep both under a renamed path.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {workspace.pendingConflicts.map((conflict) => {
              const isExpanded = expandedConflictId === conflict.id;
              return (
                <div
                  key={conflict.id}
                  className="p-4 rounded-xl bg-[#040714] border border-amber-700/40 space-y-3"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono uppercase text-[10px] px-2 py-0.5 rounded bg-amber-950/80 border border-amber-700/60 text-amber-300 font-semibold">
                          {conflict.type === 'content_overwrite' ? 'Overwrite Guard' : 'Duplicate Filename'}
                        </span>
                        <span className="font-mono font-semibold text-white">
                          {conflict.existingPath}
                        </span>
                        {conflict.existingPath !== conflict.incomingFile.normalizedPath && (
                          <span className="font-mono text-cyan-300">
                            vs {conflict.incomingFile.normalizedPath}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-300">{conflict.reason}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        onClick={() => setExpandedConflictId(isExpanded ? null : conflict.id)}
                        className="px-3 py-1.5 rounded-lg bg-[#070b1c] border border-slate-700 text-xs text-slate-300 hover:text-white"
                      >
                        {isExpanded ? 'Hide Diff' : 'Inspect Diff'}
                      </button>
                      <button
                        onClick={() => handleResolveConflict(conflict, 'keep_existing')}
                        className="px-3 py-1.5 rounded-lg bg-[#070b1c] border border-slate-700 hover:border-slate-500 text-xs text-slate-200 font-medium"
                      >
                        Keep Existing
                      </button>
                      <button
                        onClick={() => handleResolveConflict(conflict, 'keep_both_renamed')}
                        className="px-3 py-1.5 rounded-lg bg-cyan-950/80 border border-cyan-700/60 hover:bg-cyan-900/60 text-xs text-cyan-200 font-medium"
                      >
                        Keep Both (Rename)
                      </button>
                      <button
                        onClick={() => handleResolveConflict(conflict, 'overwrite')}
                        className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs text-white font-semibold"
                      >
                        Confirm Overwrite
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-purple-900/30">
                      <div className="rounded-lg bg-[#02040d] border border-slate-800 overflow-hidden">
                        <div className="px-3 py-1.5 border-b border-slate-800 text-[10px] font-mono text-slate-400">
                          EXISTING ({conflict.existingPath} · hash {conflict.existingHash})
                        </div>
                        <pre className="p-3 text-[11px] font-mono text-slate-300 max-h-48 overflow-auto">
                          <code>{conflict.existingContent}</code>
                        </pre>
                      </div>
                      <div className="rounded-lg bg-[#02040d] border border-amber-800/50 overflow-hidden">
                        <div className="px-3 py-1.5 border-b border-amber-800/40 text-[10px] font-mono text-amber-300">
                          INCOMING ({conflict.incomingFile.normalizedPath} · hash {conflict.incomingFile.contentHash})
                        </div>
                        <pre className="p-3 text-[11px] font-mono text-slate-200 max-h-48 overflow-auto">
                          <code>{conflict.incomingFile.content}</code>
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. 7-SECTION WORKSPACE CONTAINER */}
      <section className="bg-[#070b1c] border border-purple-900/30 rounded-2xl overflow-hidden">
        {/* 7 Workspace Tabs */}
        <div className="flex items-center justify-between gap-3 px-4 pt-3 border-b border-purple-900/30 bg-[#040714] overflow-x-auto">
          <div className="flex items-center gap-1">
            {WORKSPACE_SECTIONS.map((sec) => {
              const Icon = sec.icon;
              const isActive = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  onClick={() => setActiveSection(sec.id)}
                  className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                    isActive
                      ? 'border-cyan-400 text-white'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-cyan-400' : 'text-slate-500'}`} />
                  <span>{sec.label}</span>
                  <span className="font-mono tabular-nums text-[10px] text-slate-500">
                    ({sectionCount(sec.id)})
                  </span>
                </button>
              );
            })}
          </div>

          <label className="hidden xl:flex items-center gap-2 text-[11px] text-slate-400 pb-2 shrink-0 cursor-pointer">
            <input
              type="checkbox"
              checked={includeReportsInZip}
              onChange={(e) => setIncludeReportsInZip(e.target.checked)}
              className="rounded border-slate-700 bg-[#040714] text-cyan-500"
            />
            <span>Include build reports in ZIP</span>
          </label>
        </div>

        {/* Workspace Content Body */}
        <div className="p-5">
          {activeSection === 'build_reports' ? (
            <div className="space-y-6">
              {/* Inline Snapshot Restore Confirmation */}
              {pendingRestoreVersion && (
                <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-500/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-white block">
                        Confirm Restore to Version {pendingRestoreVersion.versionTag}
                      </span>
                      <span className="text-amber-200">
                        Restoring replaces the active working tree with {pendingRestoreVersion.fileCount} snapshot files. Consider saving a snapshot of the current tree first.
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => setPendingRestoreVersion(null)}
                      className="px-3 py-1.5 rounded-lg bg-[#040714] border border-slate-700 text-slate-300"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleConfirmRestore}
                      className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold"
                    >
                      Confirm Restore
                    </button>
                  </div>
                </div>
              )}

              {/* Project Versions Table */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-slate-300 font-semibold flex items-center gap-2">
                    <History className="w-4 h-4 text-purple-400" />
                    <span>Project Version Snapshots ({workspace.versions.length})</span>
                  </h3>
                  <button
                    onClick={() => setShowSnapshotBar(true)}
                    disabled={workspace.files.length === 0}
                    className="px-3 py-1.5 rounded-lg bg-[#040714] border border-purple-800/50 hover:border-cyan-400 disabled:opacity-40 text-xs text-cyan-300 font-semibold"
                  >
                    + Save Version
                  </button>
                </div>

                {workspace.versions.length === 0 ? (
                  <div className="p-6 rounded-xl bg-[#040714] border border-dashed border-purple-900/30 text-center text-xs text-slate-400">
                    No version snapshots committed yet. Click <strong>Save Version</strong> to lock a point-in-time snapshot.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {workspace.versions.map((ver) => (
                      <div
                        key={ver.id}
                        className="p-4 rounded-xl bg-[#040714] border border-purple-900/30 flex items-start justify-between gap-3 text-xs"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-purple-300">{ver.versionTag}</span>
                            <span className="text-slate-500">·</span>
                            <span className="font-mono tabular-nums text-slate-400">
                              {ver.fileCount} files · {ver.totalLinesOfCode} LOC
                            </span>
                          </div>
                          <p className="text-slate-200">{ver.summary}</p>
                          <p className="font-mono text-[10px] text-slate-500">
                            {new Date(ver.createdAt).toLocaleString()}
                          </p>
                        </div>
                        <button
                          onClick={() => setPendingRestoreVersion(ver)}
                          className="px-3 py-1.5 rounded-lg bg-[#070b1c] border border-slate-700 hover:border-amber-500 text-slate-200 text-xs font-medium flex items-center gap-1 shrink-0"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Restore</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* QA Build Reports & Manager Step 5 Review */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#040714] border border-purple-900/30 space-y-3">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-emerald-300 font-semibold">
                    QA Test Execution Reports ({testReports.length})
                  </h3>
                  {testReports.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      No test reports recorded for this project yet. Run the Testing Agent or Multi-Agent Orchestrator to generate QA reports.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {testReports.map((rpt) => (
                        <div key={rpt.id} className="p-3 rounded-lg bg-[#070b1c] border border-purple-900/20 text-xs space-y-1">
                          <div className="flex items-center justify-between font-mono">
                            <span className="text-white font-semibold">{rpt.triggeredBy}</span>
                            <span className={rpt.status === 'passed' ? 'text-emerald-400' : 'text-amber-400'}>
                              {rpt.passedCount}/{rpt.totalTests} passed · Sec {rpt.securityScore}/100
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400">{rpt.summary}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-[#040714] border border-purple-900/30 space-y-3">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-cyan-300 font-semibold">
                    File Operations &amp; Conflict Audit ({workspace.auditTrail.length})
                  </h3>
                  {workspace.auditTrail.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      No file operations logged yet for this workspace.
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-60 overflow-y-auto">
                      {workspace.auditTrail.map((ev) => (
                        <div key={ev.id} className="p-2.5 rounded-lg bg-[#070b1c] border border-purple-900/20 text-[11px] flex items-start justify-between gap-2">
                          <div>
                            <span className="font-mono uppercase text-[10px] text-purple-300 mr-2">
                              [{ev.action}]
                            </span>
                            <span className="text-slate-300">{ev.details}</span>
                          </div>
                          <span className="font-mono tabular-nums text-[10px] text-slate-500 shrink-0">
                            {new Date(ev.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {latestRun?.managerReview && (
                <div className="p-4 rounded-xl bg-[#040714] border border-purple-900/30 text-xs space-y-1.5">
                  <div className="flex items-center justify-between font-mono">
                    <span className="text-blue-300 font-semibold uppercase">
                      Latest Manager Architecture Review
                    </span>
                    <span className="text-cyan-300 tabular-nums">
                      Score: {latestRun.managerReview.qualityScore}/100
                    </span>
                  </div>
                  <p className="text-slate-300">{latestRun.managerReview.summary}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Documentation Quick Generator Bar inside Documentation tab */}
              {activeSection === 'documentation' && (
                <div className="p-4 rounded-xl bg-[#040714] border border-purple-900/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs">
                    <div className="font-semibold text-white">
                      Configuration &amp; Documentation Generators
                    </div>
                    <p className="text-slate-400 text-[11px]">
                      Generate <code className="text-cyan-300">package.json</code>, <code className="text-cyan-300">README.md</code>, and secret-free <code className="text-cyan-300">.env.example</code> from your collected files. Existing modified files always ask before overwriting.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleGenerateSingleConfig('package')}
                      disabled={workspace.files.length === 0}
                      className="px-3 py-1.5 rounded-lg bg-[#070b1c] border border-purple-800/50 hover:border-cyan-400 disabled:opacity-40 text-xs text-slate-200 font-mono"
                    >
                      + package.json
                    </button>
                    <button
                      onClick={() => handleGenerateSingleConfig('readme')}
                      disabled={workspace.files.length === 0}
                      className="px-3 py-1.5 rounded-lg bg-[#070b1c] border border-purple-800/50 hover:border-cyan-400 disabled:opacity-40 text-xs text-slate-200 font-mono"
                    >
                      + README.md
                    </button>
                    <button
                      onClick={() => handleGenerateSingleConfig('env')}
                      disabled={workspace.files.length === 0}
                      className="px-3 py-1.5 rounded-lg bg-[#070b1c] border border-purple-800/50 hover:border-cyan-400 disabled:opacity-40 text-xs text-slate-200 font-mono"
                    >
                      + .env.example
                    </button>
                  </div>
                </div>
              )}

              {/* Directory Tree (Left) + Code Inspector (Right) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-4 space-y-3">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder={`Filter ${activeSection.replace('_', ' ')} files...`}
                      className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#040714] border border-purple-900/30 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 font-mono"
                    />
                  </div>

                  {groupedTree.length === 0 ? (
                    <div className="p-6 rounded-xl bg-[#040714] border border-dashed border-purple-900/30 text-center space-y-3 text-xs">
                      <FileCode className="w-7 h-7 text-slate-600 mx-auto" />
                      <p className="text-slate-400">
                        {workspace.files.length === 0
                          ? `No files collected yet for this project.`
                          : `No files belong to the ${activeSection.replace('_', ' ')} directory.`}
                      </p>
                      <div className="flex flex-wrap justify-center gap-2">
                        {rawAgentFilesCount > 0 && workspace.files.length === 0 && (
                          <button
                            onClick={handleCollectAgentFiles}
                            className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-semibold"
                          >
                            Collect {rawAgentFilesCount} Agent File(s)
                          </button>
                        )}
                        {rawAgentFilesCount === 0 && onNavigateToOrchestrator && (
                          <button
                            onClick={onNavigateToOrchestrator}
                            className="px-3 py-1.5 rounded-lg bg-[#070b1c] border border-purple-700/60 text-purple-200 font-semibold flex items-center gap-1"
                          >
                            <GitBranch className="w-3.5 h-3.5" />
                            <span>Run Multi-Agent Orchestrator</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                      {groupedTree.map(([folder, folderFiles]) => (
                        <div key={folder} className="space-y-1">
                          <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold flex items-center justify-between">
                            <span>{folder}/</span>
                            <span className="tabular-nums text-slate-500">{folderFiles.length}</span>
                          </div>
                          {folderFiles.map((file) => {
                            const selected = activeFile?.id === file.id;
                            return (
                              <button
                                key={file.id}
                                onClick={() => {
                                  setSelectedFileId(file.id);
                                  setPendingDeleteFileId(null);
                                }}
                                className={`w-full text-left p-2.5 rounded-xl border transition-colors space-y-1 ${
                                  selected
                                    ? 'bg-purple-950/50 border-cyan-500/60 text-white'
                                    : 'bg-[#040714] border-purple-900/20 hover:border-purple-700/50 text-slate-300'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-mono font-semibold truncate">
                                    {file.normalizedPath.split('/').pop()}
                                  </span>
                                  <span className="text-[10px] font-mono text-slate-400 shrink-0">
                                    v{file.versionNumber}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                                  <span>{file.agentId}</span>
                                  <span className="tabular-nums">{file.linesOfCode} LOC</span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Code Inspector */}
                <div className="lg:col-span-8">
                  {activeFile ? (
                    <div className="rounded-xl bg-[#040714] border border-purple-900/30 flex flex-col min-h-[540px]">
                      <div className="px-4 py-3 border-b border-purple-900/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-bold text-cyan-300 truncate">
                              {activeFile.normalizedPath}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400 shrink-0">
                              rev {activeFile.versionNumber} · #{activeFile.contentHash}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 truncate">{activeFile.description}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => handleCopyFile(activeFile)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#070b1c] border border-slate-700 hover:border-cyan-400 text-xs font-mono text-slate-300 flex items-center gap-1"
                          >
                            {copiedFileId === activeFile.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>{copiedFileId === activeFile.id ? 'Copied' : 'Copy'}</span>
                          </button>
                          <button
                            onClick={() => handleDownloadSingleFile(activeFile)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#070b1c] border border-slate-700 hover:border-purple-400 text-xs font-mono text-slate-300 flex items-center gap-1"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Save File</span>
                          </button>
                          <button
                            onClick={() => setPendingDeleteFileId(activeFile.id)}
                            className="p-1.5 rounded-lg bg-[#070b1c] border border-slate-700 hover:border-red-500 text-slate-400 hover:text-red-400"
                            title="Remove file from workspace"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Non-destructive Delete Confirmation Bar */}
                      {pendingDeleteFileId === activeFile.id && (
                        <div className="px-4 py-2.5 bg-red-950/30 border-b border-red-700/50 flex items-center justify-between text-xs">
                          <span className="text-red-200 flex items-center gap-1.5">
                            <Lock className="w-3.5 h-3.5" />
                            Confirm removing <strong>{activeFile.normalizedPath}</strong> from this workspace?
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => setPendingDeleteFileId(null)}
                              className="px-2.5 py-1 rounded bg-[#040714] border border-slate-700 text-slate-300"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={handleConfirmDeleteFile}
                              className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-500 text-white font-semibold"
                            >
                              Confirm Delete
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="flex-1 p-4 font-mono text-xs overflow-auto max-h-[450px] bg-[#02040d] flex">
                        <div className="select-none text-right pr-3 mr-3 border-r border-purple-900/30 text-slate-600 text-[11px] leading-relaxed tabular-nums">
                          {activeFile.content.split('\n').map((_, idx) => (
                            <div key={idx}>{idx + 1}</div>
                          ))}
                        </div>
                        <pre className="text-slate-200 leading-relaxed whitespace-pre overflow-x-auto flex-1">
                          <code>{activeFile.content}</code>
                        </pre>
                      </div>

                      <div className="px-4 py-2.5 border-t border-purple-900/30 flex items-center justify-between text-[11px] font-mono text-slate-400">
                        <span>
                          Origin: {activeFile.origin === 'agent_generated' ? `${activeFile.agentId.toUpperCase()} AGENT` : 'FILE MANAGER CONFIG'}
                        </span>
                        <span className="tabular-nums">
                          {activeFile.linesOfCode} lines · {(activeFile.sizeBytes / 1024).toFixed(1)} KB · Updated{' '}
                          {new Date(activeFile.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-[#040714] border border-purple-900/30 min-h-[540px] flex flex-col items-center justify-center p-8 text-center space-y-2">
                      <CheckCircle2 className="w-8 h-8 text-slate-600" />
                      <h3 className="text-sm font-bold text-white">Select a file to inspect</h3>
                      <p className="text-xs text-slate-400 max-w-sm">
                        Choose any file in the project directory tree or click <strong>Collect Agent Files</strong> to gather actual generated outputs.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
export default ProjectFileManager;
