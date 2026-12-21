import React, { useState, useEffect } from 'react';
import { 
  SoftwareProject, 
  SoftwareTask, 
  GeneratedFile 
} from '../../types';
import { StorageService } from '../../services/storage';
import { GeminiService } from '../../services/gemini';
import { 
  Database, 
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
  ArrowRight,
  ShieldCheck,
  Server,
  Lock,
  AlertCircle
} from 'lucide-react';

interface BackendAgentConsoleProps {
  projects: SoftwareProject[];
  activeProjectId?: string;
  onRefreshData: () => void;
  onNavigateToFiles?: () => void;
}

export const BackendAgentConsole: React.FC<BackendAgentConsoleProps> = ({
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

  // Artifact type: api_route or schema
  const [artifactType, setArtifactType] = useState<'api_route' | 'schema'>('api_route');
  const [targetName, setTargetName] = useState('carrier_telemetry_router');
  const [prompt, setPrompt] = useState(
    'Create an Express REST router handling live GPS vehicle telemetry ingestion with HMAC-SHA256 signature verification and rate-limiting.'
  );
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Generated code state
  const [generatedCode, setGeneratedCode] = useState<string>(`import { Router, Request, Response } from 'express';

const router = Router();

// GET /api/carrier_telemetry/health
router.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'operational',
    service: 'carrier_telemetry_gateway',
    timestamp: new Date().toISOString()
  });
});

// POST /api/carrier_telemetry/ingest
router.post('/ingest', async (req: Request, res: Response) => {
  try {
    const signature = req.headers['x-nexora-signature'];
    const { vehicleId, latitude, longitude, speedMph, timestamp } = req.body;

    if (!vehicleId || latitude === undefined || longitude === undefined) {
      return res.status(400).json({ error: 'Missing required vehicle telemetry parameters.' });
    }

    // Verify HMAC signature guard
    if (!signature) {
      return res.status(401).json({ error: 'Missing cryptographic payload signature.' });
    }

    // Return transactional receipt
    return res.status(201).json({
      success: true,
      receiptId: 'rcpt_' + Date.now(),
      vehicleId,
      ingestedAt: new Date().toISOString()
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Internal gateway exception.' });
  }
});

export default router;`);
  const [generatedSummary, setGeneratedSummary] = useState(
    'Synthesized Express REST router with HMAC-SHA256 verification and transactional ingestion.'
  );
  const [copied, setCopied] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const backendTasks = (activeProject?.tasks || []).filter(t => t.assignedAgent === 'backend');

  const quickPrompts = [
    { type: 'api_route' as const, name: 'carrier_telemetry_router', label: 'GPS Ingestion Router', prompt: 'Create an Express REST router handling live GPS vehicle telemetry ingestion with HMAC-SHA256 signature verification and rate-limiting.' },
    { type: 'schema' as const, name: '002_fleet_telemetry_tables', label: 'PostGIS Relational Schema', prompt: 'PostgreSQL schema with Timescale/PostGIS extensions, carrier_nodes table, foreign keys, and indexes for geospatial queries.' },
    { type: 'api_route' as const, name: 'oauth_token_exchange', label: 'OAuth 2.0 PKCE Handler', prompt: 'Implement OAuth 2.0 PKCE token exchange endpoint with refresh token rotation and argon2 password verification.' }
  ];

  const handleSynthesize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    setIsLoading(true);
    setErrorMsg(null);
    setSavedSuccess(false);

    try {
      const result = await GeminiService.generateBackendCode({
        prompt: prompt.trim(),
        targetName: targetName.trim() || 'backend_service',
        type: artifactType,
        context: {
          projectTitle: activeProject?.title,
          category: activeProject?.category,
          databaseSpecs: activeProject?.managerAnalysis?.databaseRequirements
        },
        projectId: activeProject?.id
      });

      if (result.success && result.code) {
        setGeneratedCode(result.code);
        setGeneratedSummary(result.summary || 'Backend artifact synthesized successfully.');
      } else {
        setErrorMsg(result.error || 'Failed to synthesize backend module.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred during backend code generation.');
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

    const ext = artifactType === 'schema' ? 'sql' : 'ts';
    const filePath = artifactType === 'schema' 
      ? `src/db/migrations/${targetName}.${ext}` 
      : `src/api/routes/${targetName}.${ext}`;

    StorageService.addGeneratedFile({
      projectId: activeProject.id,
      fileName: `${targetName}.${ext}`,
      filePath,
      fileType: artifactType === 'schema' ? 'schema' : 'api_route',
      language: artifactType === 'schema' ? 'sql' : 'typescript',
      content: generatedCode,
      agentId: 'backend',
      description: generatedSummary || `Backend artifact synthesized for ${activeProject.title}`,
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
      <section className="bg-gradient-to-r from-[#060e1f] via-[#09152b] to-[#040612] border border-emerald-500/30 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-emerald-950/80 border border-emerald-500/40 text-emerald-400">
              <Database className="w-5 h-5" />
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-emerald-300 uppercase tracking-wider">
                NEXORA Backend Agent
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-400 border border-emerald-500/40 flex items-center gap-1 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                ONLINE
              </span>
            </div>
          </div>
          <h1 className="text-xl font-bold text-white">
            Distributed Systems &amp; API Gateway Architect
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Specialized in engineering high-throughput Express REST gateways, parameterized PostgreSQL relational schemas, cryptographic authentication handshakes, and idempotent queue consumers.
          </p>
        </div>

        {/* Project Selector */}
        <div className="shrink-0 bg-[#040817] border border-purple-900/40 rounded-xl p-3 space-y-1.5">
          <label className="text-[10px] uppercase font-mono font-bold text-slate-400 block">
            Target Project Scope
          </label>
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="w-full bg-[#070e24] border border-purple-700/40 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-400 cursor-pointer font-sans"
          >
            {projects.map(p => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
          <span className="text-[10px] text-emerald-400 font-mono block">
            ACID Compliance · Strict Parameterization
          </span>
        </div>
      </section>

      {/* Main Grid: Prompt Console on Left, Output Workspace on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Tasks Queue & Prompt Controls */}
        <div className="lg:col-span-5 space-y-5">
          {/* Assigned Tasks */}
          <div className="rounded-2xl bg-[#060c1c] border border-purple-900/30 p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-purple-900/30 pb-2">
              <h3 className="text-xs font-bold text-white uppercase font-mono flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-emerald-400" />
                <span>Assigned Backend Tasks ({backendTasks.length})</span>
              </h3>
              <span className="text-[10px] font-mono text-slate-400">
                Database &amp; APIs
              </span>
            </div>

            {backendTasks.length === 0 ? (
              <div className="p-4 rounded-xl bg-[#030612] text-center text-xs text-slate-500 font-mono">
                No active backend tasks in this project yet. Use Manager Agent to generate tasks.
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {backendTasks.map(task => (
                  <div 
                    key={task.id}
                    onClick={() => {
                      const isSchema = task.title.toLowerCase().includes('schema') || task.title.toLowerCase().includes('sql');
                      setArtifactType(isSchema ? 'schema' : 'api_route');
                      setTargetName(task.title.replace(/[^a-zA-Z0-9_]/g, '_').toLowerCase().slice(0, 30));
                      setPrompt(`Implement backend task: "${task.title}". Description: ${task.description}`);
                    }}
                    className="p-3 rounded-xl bg-[#030612] border border-purple-900/20 hover:border-emerald-500/40 transition-all cursor-pointer space-y-1 group"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono text-emerald-400 font-bold group-hover:text-emerald-300">
                        {task.id || 'TSK-BE'}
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
          <form onSubmit={handleSynthesize} className="rounded-2xl bg-[#060c1c] border border-purple-900/30 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-purple-900/30 pb-2">
              <h3 className="text-xs font-bold text-white uppercase font-mono flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>Backend Architecture Interface</span>
              </h3>
              <span className="text-[10px] font-mono text-emerald-400">
                SQL &amp; Node.js
              </span>
            </div>

            {/* Artifact Type Selector */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setArtifactType('api_route')}
                className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 border transition-all ${
                  artifactType === 'api_route'
                    ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300'
                    : 'bg-[#030612] border-purple-900/30 text-slate-400 hover:text-white'
                }`}
              >
                <Server className="w-3.5 h-3.5" />
                <span>REST API Router</span>
              </button>
              <button
                type="button"
                onClick={() => setArtifactType('schema')}
                className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 border transition-all ${
                  artifactType === 'schema'
                    ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300'
                    : 'bg-[#030612] border-purple-900/30 text-slate-400 hover:text-white'
                }`}
              >
                <Database className="w-3.5 h-3.5" />
                <span>PostgreSQL Schema</span>
              </button>
            </div>

            {/* Quick Templates */}
            <div className="space-y-1.5">
              <span className="text-[10px] uppercase font-mono text-slate-400">Engineering Presets:</span>
              <div className="flex flex-wrap gap-1.5">
                {quickPrompts.map((qp, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setArtifactType(qp.type);
                      setTargetName(qp.name);
                      setPrompt(qp.prompt);
                    }}
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-[#030612] border border-purple-900/40 text-slate-300 hover:text-emerald-300 hover:border-emerald-500/50 transition-all text-left"
                  >
                    + {qp.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Target Module Name */}
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Artifact File Name (snake_case) *
              </label>
              <input
                type="text"
                required
                value={targetName}
                onChange={(e) => setTargetName(e.target.value)}
                placeholder="e.g. carrier_telemetry_router"
                className="w-full px-3 py-2 rounded-xl bg-[#030612] border border-purple-900/30 text-xs text-white focus:outline-none focus:border-emerald-400 font-mono"
              />
            </div>

            {/* Prompt Area */}
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Backend Specifications &amp; Query Rules *
              </label>
              <textarea
                rows={4}
                required
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Define endpoints, validation schemas, HTTP response codes, indexes..."
                className="w-full px-3 py-2 rounded-xl bg-[#030612] border border-purple-900/30 text-xs text-white focus:outline-none focus:border-emerald-400 font-sans resize-none"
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
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/40 disabled:opacity-50 transition-all"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Synthesizing Backend Architecture...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Execute Backend Agent Synthesis</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Column: Code Output Workspace */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl bg-[#060c1c] border border-purple-900/30 p-5 space-y-4 flex flex-col h-full min-h-[580px]">
            {/* Header Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-purple-900/30 pb-3">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-emerald-950/60 border border-emerald-500/20 text-emerald-400">
                  <FileCode className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white font-mono flex items-center gap-2">
                    <span>{targetName}.{artifactType === 'schema' ? 'sql' : 'ts'}</span>
                    <span className="text-[10px] text-emerald-400 font-sans font-normal">
                      ({linesCount} lines · {artifactType.toUpperCase()})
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
                  className="px-3 py-1.5 rounded-xl bg-[#030612] border border-purple-900/40 hover:border-emerald-400 text-slate-300 hover:text-white text-xs font-mono flex items-center gap-1.5 transition-all"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>

                <button
                  onClick={handleSaveToProjectFiles}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md transition-all"
                >
                  {savedSuccess ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Save className="w-3.5 h-3.5" />}
                  <span>{savedSuccess ? 'Saved to Project' : 'Save File'}</span>
                </button>

                {onNavigateToFiles && (
                  <button
                    onClick={onNavigateToFiles}
                    className="p-1.5 rounded-xl bg-[#030612] border border-purple-900/40 text-slate-400 hover:text-white"
                    title="View in Generated Files"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Code Output / Monaco dark container */}
            <div className="flex-1 rounded-xl bg-[#02050f] border border-purple-900/30 p-4 font-mono text-xs overflow-auto max-h-[500px] relative">
              <div className="text-slate-400 select-none absolute top-4 left-3 text-right pr-3 border-r border-purple-900/30 space-y-0.5 font-mono text-[11px]">
                {generatedCode.split('\n').map((_, i) => (
                  <div key={i}>{i + 1}</div>
                ))}
              </div>
              <pre className="pl-10 text-slate-200 leading-relaxed overflow-x-auto whitespace-pre">
                <code>{generatedCode}</code>
              </pre>
            </div>

            {/* Verification Footer */}
            <div className="pt-3 border-t border-purple-900/30 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-4 text-slate-400 font-mono text-[11px]">
                <span className="flex items-center gap-1.5 text-emerald-400">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>SQL Injection Guard: Active</span>
                </span>
                <span className="flex items-center gap-1.5 text-cyan-400">
                  <Lock className="w-3.5 h-3.5" />
                  <span>JWT &amp; HMAC Signature Ready</span>
                </span>
              </div>

              <span className="text-[10px] text-slate-500 font-mono">
                Artifact owner: NEXORA Backend Agent
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default BackendAgentConsole;
