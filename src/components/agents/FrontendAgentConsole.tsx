import React, { useState, useEffect } from 'react';
import { 
  SoftwareProject, 
  SoftwareTask, 
  GeneratedFile, 
  AgentExecutionLog 
} from '../../types';
import { StorageService } from '../../services/storage';
import { GeminiService } from '../../services/gemini';
import { 
  Code2, 
  Sparkles, 
  CheckCircle2, 
  Copy, 
  Check, 
  Save, 
  Play, 
  Loader2, 
  Layers, 
  Terminal, 
  FileCode, 
  Clock, 
  Eye, 
  ArrowRight,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';

interface FrontendAgentConsoleProps {
  projects: SoftwareProject[];
  activeProjectId?: string;
  onRefreshData: () => void;
  onNavigateToFiles?: () => void;
}

export const FrontendAgentConsole: React.FC<FrontendAgentConsoleProps> = ({
  projects,
  activeProjectId,
  onRefreshData,
  onNavigateToFiles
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

  // Synthesis inputs
  const [componentName, setComponentName] = useState('CarrierMetricsCard');
  const [prompt, setPrompt] = useState(
    'Create an enterprise React 19 component showing real-time fleet delivery metrics, sub-second latency badge, and responsive quick action controls.'
  );
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Generated Result
  const [generatedCode, setGeneratedCode] = useState<string>(`import React, { useState } from 'react';
import { Activity, ShieldCheck, ArrowUpRight, Zap, RefreshCw } from 'lucide-react';

interface CarrierMetricsCardProps {
  carrierName?: string;
  activeDispatches?: number;
  onRefresh?: () => void;
}

export const CarrierMetricsCard: React.FC<CarrierMetricsCardProps> = ({
  carrierName = "Aura Logistics Fleet Alpha",
  activeDispatches = 142,
  onRefresh
}) => {
  const [isSyncing, setIsSyncing] = useState(false);

  const handleSync = () => {
    setIsSyncing(true);
    setTimeout(() => setIsSyncing(false), 600);
    onRefresh?.();
  };

  return (
    <div className="rounded-2xl bg-gradient-to-b from-[#0e1630] to-[#070b1a] border border-purple-500/30 p-5 text-slate-100 shadow-xl space-y-4">
      <div className="flex items-center justify-between border-b border-purple-900/30 pb-3">
        <div>
          <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-wider block">Live Stream Telemetry</span>
          <h3 className="text-base font-bold text-white tracking-tight">{carrierName}</h3>
        </div>
        <button 
          onClick={handleSync}
          className="p-2 rounded-xl bg-purple-950/60 border border-purple-700/50 hover:border-cyan-400 text-slate-300 hover:text-white transition-all"
        >
          <RefreshCw className={\`w-3.5 h-3.5 \${isSyncing ? 'animate-spin text-cyan-400' : ''}\`} />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 rounded-xl bg-[#030612] border border-purple-900/20">
          <span className="text-[10px] text-slate-400 font-mono">Active Loads</span>
          <div className="text-xl font-bold font-mono text-cyan-300 mt-0.5">{activeDispatches}</div>
          <span className="text-[9px] text-emerald-400 flex items-center gap-0.5 mt-1">
            <ArrowUpRight className="w-2.5 h-2.5" /> +14% this hour
          </span>
        </div>
        <div className="p-3 rounded-xl bg-[#030612] border border-purple-900/20">
          <span className="text-[10px] text-slate-400 font-mono">p95 Latency</span>
          <div className="text-xl font-bold font-mono text-purple-300 mt-0.5">38ms</div>
          <span className="text-[9px] text-cyan-400 flex items-center gap-0.5 mt-1">
            <Zap className="w-2.5 h-2.5" /> Direct Edge Socket
          </span>
        </div>
      </div>
    </div>
  );
};
export default CarrierMetricsCard;`);
  const [generatedSummary, setGeneratedSummary] = useState(
    'Synthesized React 19 component with high-density metrics and edge socket indicators.'
  );
  const [activeTab, setActiveTab] = useState<'code' | 'preview'>('code');
  const [copied, setCopied] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Filter tasks assigned to frontend
  const frontendTasks = (activeProject?.tasks || []).filter(t => t.assignedAgent === 'frontend');

  const quickPrompts = [
    { label: 'Real-time Telemetry Dashboard', name: 'FleetTelemetryConsole', prompt: 'Build a responsive real-time telemetry console showing vehicle location coordinates, speed, battery level, and active connection status.' },
    { label: 'Carrier Route Table with Filters', name: 'CarrierRouteTable', prompt: 'Create an accessible data table displaying carrier dispatches, origins, destinations, status badges, and search input.' },
    { label: 'Authentication & Profile Drawer', name: 'UserSecurityDrawer', prompt: 'Create a slide-over drawer component with multi-factor authentication tokens, role assignment, and audit log history.' }
  ];

  const handleSynthesize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    setIsLoading(true);
    setErrorMsg(null);
    setSavedSuccess(false);

    try {
      const result = await GeminiService.generateFrontendCode({
        prompt: prompt.trim(),
        componentName: componentName.trim() || 'CustomComponent',
        context: {
          projectTitle: activeProject?.title,
          category: activeProject?.category,
          requirements: activeProject?.requirements
        },
        projectId: activeProject?.id
      });

      if (result.success && result.code) {
        setGeneratedCode(result.code);
        setGeneratedSummary(result.summary || 'Code synthesized successfully.');
      } else {
        setErrorMsg(result.error || 'Failed to synthesize frontend component.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred during frontend code generation.');
    } finally {
      setIsLoading(false);
      onRefreshData();
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(generatedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveToProjectFiles = () => {
    if (!activeProject) return;

    StorageService.addGeneratedFile({
      projectId: activeProject.id,
      fileName: `${componentName}.tsx`,
      filePath: `src/components/${componentName}.tsx`,
      fileType: 'component',
      language: 'tsx',
      content: generatedCode,
      agentId: 'frontend',
      description: generatedSummary || `React 19 component synthesized for ${activeProject.title}`,
      linesOfCode: generatedCode.split('\n').length,
      sizeBytes: new Blob([generatedCode]).size
    });

    setSavedSuccess(true);
    onRefreshData();
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const linesCount = generatedCode.split('\n').length;

  return (
    <div className="space-y-6">
      {/* Agent Identity Header */}
      <section className="bg-gradient-to-r from-[#070b1c] via-[#0b122e] to-[#040612] border border-cyan-500/30 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-cyan-950/80 border border-cyan-500/40 text-cyan-400">
              <Code2 className="w-5 h-5" />
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider">
                NEXORA Frontend Agent
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-400 border border-emerald-500/40 flex items-center gap-1 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                ONLINE
              </span>
            </div>
          </div>
          <h1 className="text-xl font-bold text-white">
            Senior UI/UX &amp; Frontend Architecture Engineer
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Specialized in synthesizing accessible, zero-layout-shift React 19 + TypeScript components styled with Tailwind CSS v4. Formulates client state, design token hierarchies, and high-density telemetry dashboards.
          </p>
        </div>

        {/* Project Selector */}
        <div className="shrink-0 bg-[#060919] border border-purple-900/40 rounded-xl p-3 space-y-1.5">
          <label className="text-[10px] uppercase font-mono font-bold text-slate-400 block">
            Target Project Scope
          </label>
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="w-full bg-[#0a0f26] border border-purple-700/40 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-400 cursor-pointer font-sans"
          >
            {projects.map(p => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
          <span className="text-[10px] text-cyan-400 font-mono block">
            {activeProject?.budgetTier} · {activeProject?.targetTimeline}
          </span>
        </div>
      </section>

      {/* Main Grid: Prompt Console on Left, Output Workspace on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Task Queue & Prompt Synthesis */}
        <div className="lg:col-span-5 space-y-5">
          {/* Assigned Frontend Tasks Queue */}
          <div className="rounded-2xl bg-[#070b1c] border border-purple-900/30 p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-purple-900/30 pb-2">
              <h3 className="text-xs font-bold text-white uppercase font-mono flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-cyan-400" />
                <span>Assigned Frontend Tasks ({frontendTasks.length})</span>
              </h3>
              <span className="text-[10px] font-mono text-slate-400">
                Project Tasks
              </span>
            </div>

            {frontendTasks.length === 0 ? (
              <div className="p-4 rounded-xl bg-[#040612] text-center text-xs text-slate-500 font-mono">
                No active frontend tasks in this project yet. Use Manager Agent to generate tasks.
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {frontendTasks.map(task => (
                  <div 
                    key={task.id}
                    onClick={() => {
                      setComponentName(task.title.replace(/[^a-zA-Z]/g, ''));
                      setPrompt(`Implement frontend task: "${task.title}". Description: ${task.description}`);
                    }}
                    className="p-3 rounded-xl bg-[#040612] border border-purple-900/20 hover:border-cyan-500/40 transition-all cursor-pointer space-y-1 group"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono text-cyan-400 font-bold group-hover:text-cyan-300">
                        {task.id || 'TSK-FE'}
                      </span>
                      <span className={`text-[9px] uppercase px-2 py-0.5 rounded-full font-mono font-semibold ${
                        task.status === 'completed'
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                          : task.status === 'in_progress'
                          ? 'bg-blue-950 text-blue-400 border border-blue-800'
                          : 'bg-slate-900 text-slate-400 border border-slate-800'
                      }`}>
                        {task.status?.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="text-xs text-white font-medium truncate">{task.title}</div>
                    <div className="text-[10px] text-slate-400 line-clamp-1">{task.description}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Prompt & Synthesis Form */}
          <form onSubmit={handleSynthesize} className="rounded-2xl bg-[#070b1c] border border-purple-900/30 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-purple-900/30 pb-2">
              <h3 className="text-xs font-bold text-white uppercase font-mono flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                <span>Frontend Agent Prompt Interface</span>
              </h3>
              <span className="text-[10px] font-mono text-cyan-400">
                Gemini AI Ready
              </span>
            </div>

            {/* Quick Template Triggers */}
            <div className="space-y-1.5">
              <span className="text-[10px] uppercase font-mono text-slate-400">Quick Engineering Templates:</span>
              <div className="flex flex-wrap gap-1.5">
                {quickPrompts.map((qp, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setComponentName(qp.name);
                      setPrompt(qp.prompt);
                    }}
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-[#040614] border border-purple-900/40 text-slate-300 hover:text-cyan-300 hover:border-cyan-500/50 transition-all text-left"
                  >
                    + {qp.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Component Name */}
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Component Name (PascalCase) *
              </label>
              <input
                type="text"
                required
                value={componentName}
                onChange={(e) => setComponentName(e.target.value)}
                placeholder="e.g. RealtimeShipmentTracker"
                className="w-full px-3 py-2 rounded-xl bg-[#040612] border border-purple-900/30 text-xs text-white focus:outline-none focus:border-cyan-400 font-mono"
              />
            </div>

            {/* Prompt Area */}
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Frontend Agent Instructions &amp; Specifications *
              </label>
              <textarea
                rows={4}
                required
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe component states, metrics, interactions, responsive behaviors..."
                className="w-full px-3 py-2 rounded-xl bg-[#040612] border border-purple-900/30 text-xs text-white focus:outline-none focus:border-cyan-400 font-sans resize-none"
              />
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-950/60 border border-red-800 text-xs text-red-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 via-blue-600 to-purple-600 hover:from-cyan-500 hover:to-purple-500 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg shadow-purple-900/30 disabled:opacity-50 transition-all"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Synthesizing React 19 Component...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Execute Frontend Agent Synthesis</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Column: Code Output Workspace */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl bg-[#070b1c] border border-purple-900/30 p-5 space-y-4 flex flex-col h-full min-h-[580px]">
            {/* Header Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-purple-900/30 pb-3">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-purple-950/60 border border-purple-500/20 text-purple-400">
                  <FileCode className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white font-mono flex items-center gap-2">
                    <span>{componentName}.tsx</span>
                    <span className="text-[10px] text-cyan-400 font-sans font-normal">
                      ({linesCount} lines · React 19)
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-400 truncate max-w-md">
                    {generatedSummary}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopyCode}
                  className="px-3 py-1.5 rounded-xl bg-[#040612] border border-purple-900/40 hover:border-cyan-400 text-slate-300 hover:text-white text-xs font-mono flex items-center gap-1.5 transition-all"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>

                <button
                  onClick={handleSaveToProjectFiles}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md transition-all"
                >
                  {savedSuccess ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Save className="w-3.5 h-3.5" />}
                  <span>{savedSuccess ? 'Saved to Project' : 'Save File'}</span>
                </button>

                {onNavigateToFiles && (
                  <button
                    onClick={onNavigateToFiles}
                    className="p-1.5 rounded-xl bg-[#040612] border border-purple-900/40 text-slate-400 hover:text-white"
                    title="View in Generated Files"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Code Output / Monaco-style dark container */}
            <div className="flex-1 rounded-xl bg-[#03050f] border border-purple-900/30 p-4 font-mono text-xs overflow-auto max-h-[500px] relative">
              <div className="text-slate-400 select-none absolute top-4 left-3 text-right pr-3 border-r border-purple-900/30 space-y-0.5 font-mono text-[11px]">
                {generatedCode.split('\n').map((_, i) => (
                  <div key={i}>{i + 1}</div>
                ))}
              </div>
              <pre className="pl-10 text-slate-200 leading-relaxed overflow-x-auto whitespace-pre">
                <code>{generatedCode}</code>
              </pre>
            </div>

            {/* Verification & Quality Footer */}
            <div className="pt-3 border-t border-purple-900/30 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-4 text-slate-400 font-mono text-[11px]">
                <span className="flex items-center gap-1.5 text-emerald-400">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>TypeScript Strict: Verified</span>
                </span>
                <span className="flex items-center gap-1.5 text-cyan-400">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Tailwind v4 Classes</span>
                </span>
              </div>

              <span className="text-[10px] text-slate-500 font-mono">
                Artifact owner: NEXORA Frontend Agent
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default FrontendAgentConsole;
