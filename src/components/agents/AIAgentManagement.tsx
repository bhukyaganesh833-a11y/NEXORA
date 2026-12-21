import React, { useState } from 'react';
import { 
  AgentProfile, 
  AgentRole, 
  SoftwareProject, 
  SoftwareTask 
} from '../../types';
import { StorageService } from '../../services/storage';
import { GeminiService } from '../../services/gemini';
import { 
  Bot, 
  Cpu, 
  CheckCircle2, 
  Sparkles, 
  ShieldCheck, 
  Terminal, 
  Code2, 
  Database, 
  CheckSquare, 
  Layers, 
  ArrowRight, 
  Plus, 
  Play, 
  Loader2, 
  FileText,
  Workflow,
  AlertCircle
} from 'lucide-react';

interface AIAgentManagementProps {
  agents: AgentProfile[];
  projects: SoftwareProject[];
  onRefreshData: () => void;
  onNavigateToWorkspace: () => void;
  onNavigateToManagerWorkspace?: () => void;
  onSelectAgent?: (role: AgentRole) => void;
}

export const AIAgentManagement: React.FC<AIAgentManagementProps> = ({
  agents,
  projects,
  onRefreshData,
  onNavigateToWorkspace,
  onNavigateToManagerWorkspace,
  onSelectAgent,
}) => {
  const [selectedAgentRole, setSelectedAgentRole] = useState<AgentRole | 'all'>('all');
  
  // Interactive Agent Planning Experiment State
  const [testProjectTitle, setTestProjectTitle] = useState('Nexus Cloud Multi-Tenant Billing Gateway');
  const [testCategory, setTestCategory] = useState('Enterprise SaaS');
  const [testRequirements, setTestRequirements] = useState(
    'Stripe subscription webhooks, automated invoice PDF compilation, usage metering with Redis, and SOC-2 audit trails.'
  );
  const [isPlanningLoading, setIsPlanningLoading] = useState(false);
  const [generatedPlan, setGeneratedPlan] = useState<any | null>(null);
  const [planErrorMsg, setPlanErrorMsg] = useState<string | null>(null);

  // Quick Task Assignment Modal
  const [isAssignTaskOpen, setIsAssignTaskOpen] = useState(false);
  const [assignTargetAgent, setAssignTargetAgent] = useState<AgentRole>('manager');
  const [assignProjectId, setAssignProjectId] = useState(projects[0]?.id || '');
  const [assignTaskTitle, setAssignTaskTitle] = useState('');
  const [assignTaskDesc, setAssignTaskDesc] = useState('');
  const [assignTaskPriority, setAssignTaskPriority] = useState<SoftwareTask['priority']>('high');

  const handleRunManagerPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testProjectTitle.trim() || !testRequirements.trim()) return;

    setIsPlanningLoading(true);
    setGeneratedPlan(null);
    setPlanErrorMsg(null);

    try {
      const result = await GeminiService.generateManagerPlan({
        title: testProjectTitle,
        category: testCategory,
        description: 'Autonomous architectural decomposition benchmark',
        requirements: [testRequirements],
        targetTimeline: '4-6 Weeks',
      });

      setGeneratedPlan(result.plan);

      // Record an execution log in real time
      StorageService.addAgentLog({
        agentId: 'manager',
        level: 'info',
        message: `Manager Agent executed plan decomposition for "${testProjectTitle}". Generated ${result.plan.suggestedTasks?.length || 0} modular tasks.`,
        tokensUsed: 1850,
        executionDurationMs: 460
      });
      onRefreshData();
    } catch (err: any) {
      setPlanErrorMsg(err?.message || 'Failed to generate architectural plan.');
    } finally {
      setIsPlanningLoading(false);
    }
  };

  const handleAssignTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTaskTitle.trim() || !assignProjectId) return;

    StorageService.addSoftwareTask(assignProjectId, {
      title: assignTaskTitle.trim(),
      description: assignTaskDesc.trim() || 'Task created via AI Agent Management console.',
      assignedAgent: assignTargetAgent,
      status: 'todo',
      priority: assignTaskPriority,
    });

    onRefreshData();
    setIsAssignTaskOpen(false);
    setAssignTaskTitle('');
    setAssignTaskDesc('');
  };

  const agentIcons: Record<AgentRole, React.ReactNode> = {
    manager: <Workflow className="w-5 h-5 text-blue-400" />,
    frontend: <Code2 className="w-5 h-5 text-cyan-400" />,
    backend: <Database className="w-5 h-5 text-emerald-400" />,
    testing: <CheckSquare className="w-5 h-5 text-purple-400" />,
  };

  const displayedAgents = selectedAgentRole === 'all' 
    ? agents 
    : agents.filter((a) => a.id === selectedAgentRole);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="bg-gradient-to-r from-[#0c1427] to-[#080d1a] border border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-cyan-400 bg-cyan-950/60 px-3 py-1 rounded-full border border-cyan-800/60 mb-2">
            <Cpu className="w-3.5 h-3.5" />
            <span>Autonomous Engineering Core</span>
          </div>
          <h1 className="text-xl font-bold text-white font-sans">
            AI Agent Management &amp; Roles
          </h1>
          <p className="text-xs text-slate-400 max-w-2xl mt-1">
            Four specialized independent agents working collaboratively. The Manager Agent structures requirements; Frontend and Backend Agents engineer software; the Testing Agent certifies quality.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-full overflow-x-auto max-w-full shrink-0">
          <button
            onClick={() => setSelectedAgentRole('all')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-full transition-all whitespace-nowrap ${
              selectedAgentRole === 'all'
                ? 'bg-cyan-600 text-white shadow-xs'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            All 4 Agents
          </button>
          {agents.map((ag) => (
            <button
              key={ag.id}
              onClick={() => setSelectedAgentRole(ag.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all whitespace-nowrap capitalize ${
                selectedAgentRole === ag.id
                  ? 'bg-cyan-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {ag.id} Agent
            </button>
          ))}
        </div>
      </section>

      {/* Agents Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {displayedAgents.map((agent) => (
          <div
            key={agent.id}
            className="bg-[#0a0f1d] border border-slate-800 rounded-2xl p-6 shadow-sm space-y-4 hover:border-slate-700 transition-all flex flex-col justify-between"
          >
            <div className="space-y-4">
              {/* Agent Title & Status Header */}
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-800/80">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-tr ${agent.avatarColor} text-white flex items-center justify-center shadow-md font-bold`}>
                    {agentIcons[agent.id]}
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-white font-sans">
                      {agent.name}
                    </h2>
                    <span className="text-xs text-cyan-400 font-medium block">
                      {agent.roleTitle}
                    </span>
                  </div>
                </div>

                <span className="text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full bg-emerald-950/60 text-emerald-400 border border-emerald-800/60 flex items-center gap-1.5 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{agent.status}</span>
                </span>
              </div>

              {/* Description */}
              <p className="text-xs text-slate-300 leading-relaxed min-h-[48px]">
                {agent.description}
              </p>

              {/* Specialties */}
              <div className="space-y-1.5">
                <span className="text-[10px] uppercase font-mono font-bold text-slate-400 tracking-wider block">
                  Core Architectural Capabilities:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {agent.specialties.map((spec, i) => (
                    <span
                      key={i}
                      className="text-[11px] px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300"
                    >
                      {spec}
                    </span>
                  ))}
                </div>
              </div>

              {/* Primary Tech Stack */}
              <div className="space-y-1.5">
                <span className="text-[10px] uppercase font-mono font-bold text-slate-400 tracking-wider block">
                  Target Tech Stack:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {agent.primaryTechStack.map((tech, i) => (
                    <span
                      key={i}
                      className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950/40 text-cyan-300 border border-cyan-800/40"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              {/* Telemetry Numbers */}
              <div className="grid grid-cols-3 gap-2 p-3 bg-slate-900/80 rounded-xl border border-slate-800/80 text-[11px] font-mono">
                <div>
                  <span className="text-slate-500 block text-[9px] uppercase">Active Tasks</span>
                  <span className="text-white font-bold text-sm">{agent.activeTasksCount}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[9px] uppercase">Completed</span>
                  <span className="text-emerald-400 font-bold text-sm">{agent.tasksCompletedCount}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[9px] uppercase">Model</span>
                  <span className="text-cyan-400 font-bold truncate block">{agent.model.split(' ')[0]}</span>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11px] text-slate-400 font-mono">
                Gemini Server-side Runtime
              </span>

              <div className="flex items-center gap-2">
                {onSelectAgent && (
                  <button
                    onClick={() => onSelectAgent(agent.id)}
                    className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-md shadow-purple-600/20"
                  >
                    <span>Launch Console</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
                {agent.id === 'manager' && onNavigateToManagerWorkspace && !onSelectAgent && (
                  <button
                    onClick={onNavigateToManagerWorkspace}
                    className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-md shadow-blue-600/20"
                  >
                    <Workflow className="w-3.5 h-3.5" />
                    <span>Open Manager Workspace</span>
                  </button>
                )}
                <button
                  onClick={() => {
                    setAssignTargetAgent(agent.id);
                    setIsAssignTaskOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Assign Task</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Interactive Manager Agent Requirements Planner Experiment */}
      <section className="bg-[#0a0f1d] border border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-950/60 border border-blue-800/60 flex items-center justify-center text-blue-400">
              <Workflow className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white font-sans flex items-center gap-2">
                <span>Manager Agent: Live Requirements Decomposition Playground</span>
                <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-cyan-950 text-cyan-400 border border-cyan-800">
                  Gemini API Active
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">
                Test how the Manager Agent analyzes client inputs, crafts the PRD, and assigns tasks across Frontend, Backend, and Testing.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleRunManagerPlan} className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
          <div className="lg:col-span-5 space-y-3">
            <div>
              <label className="font-semibold text-slate-300 block mb-1">Software Title *</label>
              <input
                type="text"
                value={testProjectTitle}
                onChange={(e) => setTestProjectTitle(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-300 block mb-1">Project Category</label>
              <select
                value={testCategory}
                onChange={(e) => setTestCategory(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
              >
                <option value="Enterprise SaaS">Enterprise SaaS</option>
                <option value="AI & ML Platform">AI &amp; ML Platform</option>
                <option value="Web Application">Web Application</option>
                <option value="Cloud API & Backend">Cloud API &amp; Backend</option>
                <option value="E-Commerce">E-Commerce</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-300 block mb-1">Client Requirements &amp; Scope *</label>
              <textarea
                rows={3}
                value={testRequirements}
                onChange={(e) => setTestRequirements(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 resize-none"
              />
            </div>

              {planErrorMsg && (
                <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{planErrorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isPlanningLoading}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-md shadow-blue-600/20 disabled:opacity-50 transition-all"
              >
                {isPlanningLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>Manager Agent Reasoning &amp; Decomposing...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Execute Manager Decomposition</span>
                  </>
                )}
              </button>
            </div>

          <div className="lg:col-span-7 bg-slate-900/80 border border-slate-800 rounded-xl p-4 min-h-[220px] flex flex-col justify-between">
            {isPlanningLoading ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-2">
                <Loader2 className="w-6 h-6 text-cyan-400 animate-spin" />
                <p className="text-xs font-semibold text-slate-300">
                  Manager Agent is analyzing constraints &amp; generating specifications...
                </p>
                <span className="text-[11px] text-slate-500 font-mono">
                  Synthesizing tasks for Frontend, Backend, and Testing
                </span>
              </div>
            ) : generatedPlan ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-xs">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Manager Agent Architectural Plan</span>
                  </span>
                  <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950 px-2 py-0.5 rounded">
                    Decomposed
                  </span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed font-sans">
                  {generatedPlan.overview}
                </p>

                {/* Tech Stack */}
                <div className="flex flex-wrap gap-1">
                  {generatedPlan.techStack?.map((t: string, i: number) => (
                    <span key={i} className="text-[10px] font-mono bg-slate-800 text-slate-300 px-2 py-0.5 rounded">
                      {t}
                    </span>
                  ))}
                </div>

                {/* Suggested Tasks */}
                <div className="space-y-1.5 pt-2 border-t border-slate-800">
                  <span className="text-[10px] uppercase font-mono font-bold text-slate-400">
                    Generated Subsystem Tasks:
                  </span>
                  <div className="space-y-1 max-h-40 overflow-y-auto">
                    {generatedPlan.suggestedTasks?.map((task: any, i: number) => (
                      <div key={i} className="p-2 bg-slate-850 rounded-lg text-xs flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-semibold text-white block truncate">{task.title}</span>
                          <span className="text-[10px] text-slate-400 block truncate">{task.description}</span>
                        </div>
                        <span className={`text-[9px] font-mono px-2 py-0.5 rounded uppercase font-semibold shrink-0 ${
                          task.assignedAgent === 'frontend'
                            ? 'bg-cyan-950 text-cyan-400 border border-cyan-800'
                            : task.assignedAgent === 'backend'
                            ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                            : 'bg-purple-950 text-purple-400 border border-purple-800'
                        }`}>
                          {task.assignedAgent}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-2 text-slate-500">
                <Workflow className="w-8 h-8 text-slate-700" />
                <p className="text-xs font-semibold text-slate-400">
                  Ready to test Manager Agent decomposition
                </p>
                <p className="text-[11px] text-slate-500 max-w-sm">
                  Click "Execute Manager Decomposition" to test real structured plan synthesis powered by Gemini AI.
                </p>
              </div>
            )}
          </div>
        </form>
      </section>

      {/* Modal: Assign Task directly to an Agent */}
      {isAssignTaskOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0b101f] border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-cyan-400" />
                <span>Assign Task to {assignTargetAgent.toUpperCase()} Agent</span>
              </h3>
              <button
                onClick={() => setIsAssignTaskOpen(false)}
                className="text-slate-400 hover:text-white text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAssignTaskSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-slate-300 block mb-1">Target Project *</label>
                <select
                  value={assignProjectId}
                  onChange={(e) => setAssignProjectId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.clientCompany})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-300 block mb-1">Assigned Agent</label>
                <select
                  value={assignTargetAgent}
                  onChange={(e) => setAssignTargetAgent(e.target.value as AgentRole)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-cyan-500 capitalize"
                >
                  <option value="manager">Manager Agent (PRD &amp; Architecture)</option>
                  <option value="frontend">Frontend Agent (UI &amp; Components)</option>
                  <option value="backend">Backend Agent (APIs &amp; Database)</option>
                  <option value="testing">Testing Agent (Automated QA)</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-300 block mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Implement OAuth 2.0 PKCE Authorization Handlers"
                  value={assignTaskTitle}
                  onChange={(e) => setAssignTaskTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-300 block mb-1">Detailed Technical Specifications</label>
                <textarea
                  rows={3}
                  placeholder="Describe inputs, expected outputs, constraints, or schemas..."
                  value={assignTaskDesc}
                  onChange={(e) => setAssignTaskDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 resize-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-300 block mb-1">Priority</label>
                <select
                  value={assignTaskPriority}
                  onChange={(e) => setAssignTaskPriority(e.target.value as SoftwareTask['priority'])}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAssignTaskOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold transition-colors"
                >
                  Assign to Agent Queue
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
