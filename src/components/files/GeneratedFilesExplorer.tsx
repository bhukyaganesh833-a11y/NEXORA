import React, { useState, useEffect } from 'react';
import { 
  SoftwareProject, 
  GeneratedFile, 
  AgentRole 
} from '../../types';
import { StorageService } from '../../services/storage';
import { 
  FileCode, 
  FolderGit2, 
  Search, 
  Filter, 
  Copy, 
  Check, 
  Download, 
  Trash2, 
  Code2, 
  Database, 
  CheckSquare, 
  Terminal, 
  Layers, 
  Sparkles,
  ArrowRight,
  ShieldCheck
} from 'lucide-react';

interface GeneratedFilesExplorerProps {
  projects: SoftwareProject[];
  activeProjectId?: string;
  onRefreshData: () => void;
  onNavigateToAgent?: (agent: AgentRole) => void;
}

export const GeneratedFilesExplorer: React.FC<GeneratedFilesExplorerProps> = ({
  projects,
  activeProjectId,
  onRefreshData,
  onNavigateToAgent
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

  const allFiles = StorageService.getGeneratedFiles(activeProject?.id);

  const [activeFileId, setActiveFileId] = useState<string>(allFiles[0]?.id || '');
  const [filterType, setFilterType] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [copied, setCopied] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    const projectFiles = StorageService.getGeneratedFiles(activeProject?.id);
    if (!projectFiles.some((f) => f.id === activeFileId)) {
      setActiveFileId(projectFiles[0]?.id || '');
    }
    setConfirmDeleteId(null);
  }, [activeProject?.id, allFiles.length]);

  const activeFile = allFiles.find(f => f.id === activeFileId) || allFiles[0] || null;

  const filteredFiles = allFiles.filter(file => {
    const matchesSearch = file.fileName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          file.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'all' || 
                        file.fileType === filterType || 
                        file.agentId === filterType;
    return matchesSearch && matchesType;
  });

  const handleCopy = () => {
    if (!activeFile) return;
    navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!activeFile) return;
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = activeFile.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDelete = (id: string) => {
    StorageService.deleteGeneratedFile(id);
    setConfirmDeleteId(null);
    onRefreshData();
    if (activeFileId === id) {
      const remaining = allFiles.filter(f => f.id !== id);
      setActiveFileId(remaining[0]?.id || '');
    }
  };

  const totalLines = allFiles.reduce((acc, f) => acc + (f.linesOfCode || 0), 0);
  const totalBytes = allFiles.reduce((acc, f) => acc + (f.sizeBytes || 0), 0);

  const getAgentBadge = (agentId: AgentRole) => {
    if (agentId === 'frontend') {
      return (
        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-800 flex items-center gap-1 font-semibold">
          <Code2 className="w-3 h-3" />
          <span>Frontend</span>
        </span>
      );
    }
    if (agentId === 'backend') {
      return (
        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 flex items-center gap-1 font-semibold">
          <Database className="w-3 h-3" />
          <span>Backend</span>
        </span>
      );
    }
    return (
      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-950 text-purple-400 border border-purple-800 flex items-center gap-1 font-semibold">
        <CheckSquare className="w-3 h-3" />
        <span>Testing</span>
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="bg-gradient-to-r from-[#070b1c] via-[#0d1433] to-[#040612] border border-purple-500/30 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-purple-950/80 border border-purple-500/40 text-purple-400">
              <FileCode className="w-5 h-5" />
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-purple-300 uppercase tracking-wider">
                Code Artifacts Explorer
              </span>
              <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-cyan-950/80 text-cyan-400 border border-cyan-500/40 font-semibold">
                {allFiles.length} SYNTHESIZED ARTIFACTS
              </span>
            </div>
          </div>
          <h1 className="text-xl font-bold text-white">
            Generated Codebase &amp; Architecture Files
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Inspect, review, copy, and export production-ready TypeScript, React 19 JSX components, Express API routes, and PostgreSQL schema files synthesized by NEXORA specialized agents.
          </p>
        </div>

        {/* Project Selector & Code Metrics */}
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
          <div className="flex items-center justify-between text-[11px] font-mono text-cyan-300 pt-1">
            <span>{totalLines} LOC</span>
            <span>{(totalBytes / 1024).toFixed(1)} KB</span>
          </div>
        </div>
      </section>

      {/* Main Grid: File Tree on Left, Code Viewer on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: File Explorer Tree & Search */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl bg-[#070b1c] border border-purple-900/30 p-4 space-y-3">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search files..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[#030612] border border-purple-900/30 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 font-mono"
              />
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              {['all', 'frontend', 'backend', 'testing', 'schema'].map((type) => (
                <button
                  key={type}
                  onClick={() => setFilterType(type)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono capitalize transition-all whitespace-nowrap ${
                    filterType === type
                      ? 'bg-purple-600 text-white font-bold'
                      : 'bg-[#030612] text-slate-400 hover:text-white border border-purple-900/30'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>

            {/* File List */}
            <div className="space-y-1.5 max-h-[520px] overflow-y-auto pt-1">
              {filteredFiles.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 font-mono">
                  No files matching your filter criteria.
                </div>
              ) : (
                filteredFiles.map((file) => {
                  const isSelected = file.id === (activeFile?.id || '');

                  return (
                    <div
                      key={file.id}
                      onClick={() => setActiveFileId(file.id)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer space-y-1.5 ${
                        isSelected
                          ? 'bg-purple-950/70 border-cyan-500/60 shadow-md'
                          : 'bg-[#030612] border-purple-900/20 hover:border-purple-800/40 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono font-bold text-white truncate max-w-[170px]">
                          {file.fileName}
                        </span>
                        {getAgentBadge(file.agentId)}
                      </div>

                      <div className="text-[10px] text-slate-400 line-clamp-1">
                        {file.description}
                      </div>

                      <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 pt-1 border-t border-purple-900/20">
                        <span>{file.linesOfCode} lines</span>
                        <span>{file.language.toUpperCase()}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Code Viewer & Actions */}
        <div className="lg:col-span-8 space-y-4">
          {activeFile ? (
            <div className="rounded-2xl bg-[#070b1c] border border-purple-900/30 p-5 space-y-4 flex flex-col min-h-[620px]">
              {/* Active File Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-purple-900/30 pb-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white font-mono">
                      {activeFile.fileName}
                    </span>
                    <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/80 px-2 py-0.5 rounded border border-cyan-800">
                      {activeFile.filePath}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">
                    {activeFile.description}
                  </p>
                </div>

                {/* File Action Controls */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={handleCopy}
                    className="px-3 py-1.5 rounded-xl bg-[#030612] border border-purple-900/40 hover:border-cyan-400 text-slate-300 hover:text-white text-xs font-mono flex items-center gap-1.5 transition-all"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy Code'}</span>
                  </button>

                  <button
                    onClick={handleDownload}
                    className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md transition-all"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </button>

                  {confirmDeleteId === activeFile.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleDelete(activeFile.id)}
                        className="px-2.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold transition-colors"
                      >
                        Confirm Delete
                      </button>
                      <button
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1.5 rounded-xl bg-[#030612] border border-purple-900/40 text-slate-400 hover:text-white text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmDeleteId(activeFile.id)}
                      className="p-2 rounded-xl bg-[#030612] border border-purple-900/40 hover:border-red-500 text-slate-400 hover:text-red-400 transition-colors"
                      title="Delete File"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Code Pre Block */}
              <div className="flex-1 rounded-xl bg-[#02040d] border border-purple-900/30 p-4 font-mono text-xs overflow-auto max-h-[520px] relative">
                <div className="text-slate-400 select-none absolute top-4 left-3 text-right pr-3 border-r border-purple-900/30 space-y-0.5 font-mono text-[11px]">
                  {activeFile.content.split('\n').map((_, i) => (
                    <div key={i}>{i + 1}</div>
                  ))}
                </div>
                <pre className="pl-10 text-slate-200 leading-relaxed overflow-x-auto whitespace-pre">
                  <code>{activeFile.content}</code>
                </pre>
              </div>

              {/* Footer */}
              <div className="pt-3 border-t border-purple-900/30 flex items-center justify-between text-xs text-slate-400 font-mono">
                <div className="flex items-center gap-3">
                  <span>Author: {activeFile.agentId.toUpperCase()} AGENT</span>
                  <span>Size: {(activeFile.sizeBytes / 1024).toFixed(1)} KB</span>
                </div>
                <span className="text-[10px] text-emerald-400">
                  Ready for Production Bundle
                </span>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#070b1c] border border-purple-900/30 p-12 text-center text-slate-400 flex flex-col items-center justify-center space-y-3">
              <FileCode className="w-8 h-8 text-slate-600" />
              <h3 className="text-sm font-bold text-white">No files generated yet</h3>
              <p className="text-xs text-slate-400 max-w-sm">
                Open Frontend or Backend Agent consoles to synthesize components, routers, and schemas.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
export default GeneratedFilesExplorer;
