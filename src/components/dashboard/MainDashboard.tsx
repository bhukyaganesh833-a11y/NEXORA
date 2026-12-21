import React, { useEffect, useMemo, useState } from 'react';
import { 
  SoftwareProject, 
  AgentProfile, 
  AgentExecutionLog, 
  AppNavigationTab,
  AgentRole 
} from '../../types';
import { DeliveryService } from '../../services/delivery';
import { 
  FolderGit2, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  Plus, 
  ArrowRight, 
  Cpu, 
  Terminal, 
  Activity, 
  Sparkles, 
  ShieldCheck, 
  Layers, 
  Bot, 
  ExternalLink,
  Zap,
  Users,
  Workflow,
  Code2,
  Database,
  CheckSquare,
  FileCode,
  Send,
  ClipboardList,
  GitBranch,
  Globe,
  Smartphone
} from 'lucide-react';

interface MainDashboardProps {
  projects: SoftwareProject[];
  agents: AgentProfile[];
  logs: AgentExecutionLog[];
  searchQuery?: string;
  onNavigateTab: (tab: AppNavigationTab) => void;
  onOpenNewProject: () => void;
  onSelectProject: (project: SoftwareProject) => void;
}

export const MainDashboard: React.FC<MainDashboardProps> = ({
  projects,
  agents,
  logs,
  searchQuery = '',
  onNavigateTab,
  onOpenNewProject,
  onSelectProject,
}) => {
  const [deliveryTick, setDeliveryTick] = useState(0);

  useEffect(() => {
    const sync = () => setDeliveryTick((t) => t + 1);
    window.addEventListener('nexora-delivery-updated', sync);
    window.addEventListener('nexora-storage-updated', sync);
    window.addEventListener('nexora-file-workspace-updated', sync);
    return () => {
      window.removeEventListener('nexora-delivery-updated', sync);
      window.removeEventListener('nexora-storage-updated', sync);
      window.removeEventListener('nexora-file-workspace-updated', sync);
    };
  }, []);

  const readinessMap = useMemo(() => {
    const map: Record<string, ReturnType<typeof DeliveryService.evaluateReadiness>> = {};
    projects.forEach((p) => {
      map[p.id] = DeliveryService.evaluateReadiness(p);
    });
    return map;
  }, [projects, deliveryTick]);

  const deliveryHistory = useMemo(
    () => DeliveryService.getDeliveryHistory(),
    [projects, deliveryTick]
  );

  const totalProjects = projects.length;
  const activeProjects = projects.filter(
    (p) => p.status === 'in_development' || p.status === 'planning' || p.status === 'testing'
  ).length;
  const completedProjects = projects.filter((p) => p.status === 'completed').length;
  const readyForDeliveryCount = projects.filter(
    (p) => p.status !== 'completed' && readinessMap[p.id]?.readyForDelivery
  ).length;
  const pendingProjects = projects.filter(
    (p) => p.status === 'pending_intake' || p.status === 'on_hold'
  ).length;

  const totalTasks = projects.reduce((acc, p) => acc + (p.tasks?.length || 0), 0);
  const completedTasks = projects.reduce(
    (acc, p) => acc + (p.tasks?.filter((t) => t.status === 'completed').length || 0),
    0
  );
  const taskProgressPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const visibleProjects = normalizedSearch
    ? projects.filter(
        (p) =>
          p.title.toLowerCase().includes(normalizedSearch) ||
          p.clientCompany.toLowerCase().includes(normalizedSearch) ||
          p.description.toLowerCase().includes(normalizedSearch) ||
          p.category.toLowerCase().includes(normalizedSearch)
      )
    : projects;

  // 12 Core Module Quick Nav Bar
  const moduleShortcuts = [
    { id: 'orchestrator' as AppNavigationTab, label: 'Orchestrator', icon: GitBranch, color: 'text-purple-300 bg-purple-950/80 border-purple-700' },
    { id: 'create_project' as AppNavigationTab, label: 'Create Project', icon: Plus, color: 'text-cyan-400 bg-cyan-950/60 border-cyan-800' },
    { id: 'requirements' as AppNavigationTab, label: 'Requirements', icon: ClipboardList, color: 'text-blue-400 bg-blue-950/60 border-blue-800' },
    { id: 'agents_team' as AppNavigationTab, label: 'Agent Team', icon: Cpu, color: 'text-purple-400 bg-purple-950/60 border-purple-800' },
    { id: 'agent_manager' as AppNavigationTab, label: 'Manager Agent', icon: Workflow, color: 'text-blue-400 bg-blue-950/60 border-blue-800' },
    { id: 'agent_frontend' as AppNavigationTab, label: 'Frontend Agent', icon: Code2, color: 'text-cyan-400 bg-cyan-950/60 border-cyan-800' },
    { id: 'agent_backend' as AppNavigationTab, label: 'Backend Agent', icon: Database, color: 'text-teal-400 bg-teal-950/60 border-teal-800' },
    { id: 'agent_testing' as AppNavigationTab, label: 'Testing Agent', icon: CheckSquare, color: 'text-pink-400 bg-pink-950/60 border-pink-800' },
    { id: 'workflow_progress' as AppNavigationTab, label: 'Project Progress', icon: GitBranch, color: 'text-emerald-400 bg-emerald-950/60 border-emerald-800' },
    { id: 'generated_files' as AppNavigationTab, label: 'Generated Files', icon: FileCode, color: 'text-cyan-400 bg-cyan-950/60 border-cyan-800' },
    { id: 'project_files' as AppNavigationTab, label: 'Project Files', icon: FolderGit2, color: 'text-emerald-300 bg-emerald-950/80 border-emerald-700' },
    { id: 'testing_reports' as AppNavigationTab, label: 'Testing Reports', icon: ShieldCheck, color: 'text-emerald-400 bg-emerald-950/60 border-emerald-800' },
    { id: 'client_delivery' as AppNavigationTab, label: 'Client Delivery', icon: Send, color: 'text-purple-400 bg-purple-950/60 border-purple-800' },
  ];

  return (
    <div className="space-y-6">
      {/* Brand Hero Card */}
      <section className="bg-gradient-to-br from-[#070b1c] via-[#0d1433] to-[#040612] border border-purple-500/30 rounded-2xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-80 h-80 bg-purple-600/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-16 w-60 h-60 bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-purple-300 bg-purple-950/80 px-3 py-1 rounded-full border border-purple-700/60 shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              <span>Building Smarter Digital Solutions 🚀</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white font-sans">
              Transforming Ideas Into <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-indigo-300 to-cyan-400">Practical Digital Solutions</span>.
            </h1>

            <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
              <strong>NEXORA AI</strong> is a technology company specializing in AI-powered software development, intelligent AI agents, website development, Android applications, custom software solutions, and business automation.
            </p>

            {/* 6 Core Specializations Pill Grid */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-950/70 border border-purple-800/60 text-purple-300 text-[11px] font-medium">
                <Bot className="w-3 h-3 text-purple-400" /> AI-Powered Software
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-950/70 border border-indigo-800/60 text-indigo-300 text-[11px] font-medium">
                <Sparkles className="w-3 h-3 text-indigo-400" /> Intelligent AI Agents
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-950/70 border border-cyan-800/60 text-cyan-300 text-[11px] font-medium">
                <Globe className="w-3 h-3 text-cyan-400" /> Website Development
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/70 border border-emerald-800/60 text-emerald-300 text-[11px] font-medium">
                <Smartphone className="w-3 h-3 text-emerald-400" /> Android Applications
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-950/70 border border-blue-800/60 text-blue-300 text-[11px] font-medium">
                <Code2 className="w-3 h-3 text-blue-400" /> Custom Software
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-950/70 border border-amber-800/60 text-amber-300 text-[11px] font-medium">
                <Workflow className="w-3 h-3 text-amber-400" /> Business Automation
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={onOpenNewProject}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 text-white font-semibold text-xs flex items-center gap-2 shadow-lg shadow-purple-900/40 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Project</span>
            </button>

            <button
              onClick={() => onNavigateTab('orchestrator')}
              className="px-4 py-2.5 rounded-xl bg-[#090e24] hover:bg-[#0f173b] border border-purple-600/50 text-purple-200 font-semibold text-xs flex items-center gap-2 transition-all"
            >
              <GitBranch className="w-4 h-4 text-purple-400" />
              <span>Run Orchestrator</span>
            </button>

            <button
              onClick={() => onNavigateTab('workflow_progress')}
              className="px-4 py-2.5 rounded-xl bg-[#090e24] hover:bg-[#0f173b] border border-purple-800/40 text-slate-200 font-semibold text-xs flex items-center gap-2 transition-all"
            >
              <Workflow className="w-4 h-4 text-cyan-400" />
              <span>View Workflow</span>
            </button>
          </div>
        </div>

        {/* 4 Core Project Statistics Cards */}
        <div className="mt-8 pt-6 border-t border-purple-900/30 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Projects */}
          <div 
            onClick={() => onNavigateTab('projects')}
            className="bg-[#040714] hover:bg-[#070b1c] border border-purple-900/30 rounded-xl p-4 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span>Total Projects</span>
              <FolderGit2 className="w-4 h-4 text-purple-400 group-hover:scale-110 transition-transform" />
            </div>
            <div className="text-2xl sm:text-3xl font-bold font-mono text-white tabular-nums">
              {totalProjects}
            </div>
            <span className="text-[10px] text-slate-400 block mt-1">Client software engagements</span>
          </div>

          {/* Active Projects */}
          <div 
            onClick={() => onNavigateTab('workflow_progress')}
            className="bg-[#040714] hover:bg-[#070b1c] border border-purple-900/30 rounded-xl p-4 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span>Active Projects</span>
              <Activity className="w-4 h-4 text-cyan-400 group-hover:scale-110 transition-transform" />
            </div>
            <div className="text-2xl sm:text-3xl font-bold font-mono text-cyan-300 tabular-nums">
              {activeProjects}
            </div>
            <span className="text-[10px] text-slate-400 block mt-1">In dev, planning &amp; QA</span>
          </div>

          {/* Completed / Delivered Projects */}
          <div 
            onClick={() => onNavigateTab('client_delivery')}
            className="bg-[#040714] hover:bg-[#070b1c] border border-purple-900/30 rounded-xl p-4 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span>Client Deliveries</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
            </div>
            <div className="text-2xl sm:text-3xl font-bold font-mono text-emerald-400 tabular-nums">
              {completedProjects}
            </div>
            <span className="text-[10px] text-slate-400 block mt-1 font-mono tabular-nums">
              {readyForDeliveryCount} ready for approval · {deliveryHistory.length} approved
            </span>
          </div>

          {/* Pending Projects */}
          <div 
            onClick={() => onNavigateTab('requirements')}
            className="bg-[#040714] hover:bg-[#070b1c] border border-purple-900/30 rounded-xl p-4 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span>Pending Intake</span>
              <Clock className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
            </div>
            <div className="text-2xl sm:text-3xl font-bold font-mono text-amber-400 tabular-nums">
              {pendingProjects}
            </div>
            <span className="text-[10px] text-slate-400 block mt-1">Awaiting PRD formulation</span>
          </div>
        </div>
      </section>

      {/* 12 Platform Modules Quick Navigation Strip */}
      <section className="bg-[#070b1c] border border-purple-900/30 rounded-2xl p-4 shadow-sm space-y-2">
        <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold px-1 block">
          Platform Architecture Modules:
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
          {moduleShortcuts.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                onClick={() => onNavigateTab(mod.id)}
                className="p-2.5 rounded-xl bg-[#030612] border border-purple-900/20 hover:border-purple-500/50 transition-all text-left flex items-center gap-2 group cursor-pointer"
              >
                <div className={`p-1.5 rounded-lg border ${mod.color}`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <span className="text-xs text-slate-300 group-hover:text-white font-medium truncate">
                  {mod.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2-Column Section: Agent Status Overview (Left) & Recent Activity Stream (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: 4 Specialized AI Agents Fleet Matrix */}
        <div className="lg:col-span-7 bg-[#070b1c] border border-purple-900/30 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-purple-900/30">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-purple-950/80 border border-purple-700/60 flex items-center justify-center text-purple-400">
                <Cpu className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white font-sans">
                  AI Agent Team &amp; Consoles
                </h2>
                <p className="text-[11px] text-slate-400">
                  Four independent specialized agents with prompt consoles and output reviews
                </p>
              </div>
            </div>

            <button
              onClick={() => onNavigateTab('agents_team')}
              className="text-xs text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-1"
            >
              <span>Agent Overview</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 4 Agent Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {agents.map((agent) => (
              <div
                key={agent.id}
                onClick={() => {
                  if (agent.id === 'manager') onNavigateTab('agent_manager');
                  else if (agent.id === 'frontend') onNavigateTab('agent_frontend');
                  else if (agent.id === 'backend') onNavigateTab('agent_backend');
                  else if (agent.id === 'testing') onNavigateTab('agent_testing');
                }}
                className="bg-[#030612] hover:bg-[#060a1f] border border-purple-900/20 hover:border-purple-500/50 rounded-xl p-4 transition-all cursor-pointer group space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-8 h-8 rounded-lg bg-gradient-to-tr ${agent.avatarColor} text-white flex items-center justify-center font-bold text-xs shadow-xs`}>
                      <Bot className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-white group-hover:text-purple-300 transition-colors">
                        {agent.name.replace('NEXORA ', '')}
                      </h3>
                      <span className="text-[10px] text-slate-400 block font-mono">
                        {agent.roleTitle.split('&')[0]}
                      </span>
                    </div>
                  </div>

                  <span className="text-[9px] font-mono uppercase px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 flex items-center gap-1 font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span>READY</span>
                  </span>
                </div>

                <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                  {agent.description}
                </p>

                <div className="pt-2 border-t border-purple-900/20 flex items-center justify-between text-[10px] font-mono text-slate-400">
                  <span>Completed: <strong className="text-slate-200">{agent.tasksCompletedCount}</strong></span>
                  <span className="text-purple-300 group-hover:text-cyan-300 flex items-center gap-1">
                    <span>Open Console</span>
                    <ArrowRight className="w-2.5 h-2.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Quick Task Progress Bar */}
          <div className="p-3 bg-[#030612] border border-purple-900/30 rounded-xl flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-semibold text-slate-300">
                Task Completion Matrix: <span className="font-mono text-white">{completedTasks} / {totalTasks} tasks</span>
              </span>
            </div>
            <div className="w-32 bg-slate-900 rounded-full h-2 overflow-hidden border border-purple-900/30">
              <div 
                className="bg-gradient-to-r from-purple-500 via-indigo-400 to-cyan-400 h-2 rounded-full transition-all"
                style={{ width: `${taskProgressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Right Column: Recent Activity & Live Logs */}
        <div className="lg:col-span-5 bg-[#070b1c] border border-purple-900/30 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-purple-900/30">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-purple-950/80 border border-purple-700/60 flex items-center justify-center text-purple-400">
                <Terminal className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white font-sans">
                  Recent Activity &amp; Logs
                </h2>
                <p className="text-[11px] text-slate-400">Real-time agent execution stream</p>
              </div>
            </div>

            <button
              onClick={() => onNavigateTab('agent_workspace')}
              className="text-xs text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-1"
            >
              <span>Workspace</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Log Stream */}
          <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
            {logs.slice(0, 6).map((log) => (
              <div
                key={log.id}
                className="p-3 bg-[#030612] border border-purple-900/20 rounded-xl space-y-1 hover:border-purple-800/40 transition-colors"
              >
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className={`font-semibold uppercase px-1.5 py-0.2 rounded ${
                    log.agentId === 'manager'
                      ? 'bg-blue-950 text-blue-400 border border-blue-800/60'
                      : log.agentId === 'frontend'
                      ? 'bg-cyan-950 text-cyan-400 border border-cyan-800/60'
                      : log.agentId === 'backend'
                      ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/60'
                      : 'bg-purple-950 text-purple-400 border border-purple-800/60'
                  }`}>
                    {log.agentId} agent
                  </span>
                  <span className="text-slate-400 font-medium">
                    {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed font-sans">
                  {log.message}
                </p>

                {log.tokensUsed && (
                  <span className="text-[10px] font-mono text-slate-400 block">
                    Throughput: {log.tokensUsed} tokens · {log.executionDurationMs || 350}ms
                  </span>
                )}
              </div>
            ))}
          </div>

          <button
            onClick={() => onNavigateTab('agent_workspace')}
            className="w-full py-2 bg-[#030612] hover:bg-[#070b1f] border border-purple-900/30 text-slate-300 hover:text-white rounded-xl text-xs font-medium transition-colors text-center"
          >
            Open Interactive Agent Workspace
          </button>
        </div>

      </div>

      {/* Active Software Projects Gallery */}
      <section className="bg-[#070b1c] border border-purple-900/30 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-purple-900/30">
          <div>
            <h2 className="text-sm font-bold text-white font-sans flex items-center gap-2">
              <FolderGit2 className="w-4 h-4 text-purple-400" />
              <span>
                Client Software Projects ({visibleProjects.length}
                {normalizedSearch ? ` of ${projects.length}` : ''})
              </span>
            </h2>
            <p className="text-[11px] text-slate-400">
              Orchestrated across the 4 specialized agents from intake to delivery
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigateTab('projects')}
              className="text-xs text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-1"
            >
              <span>Project Center</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {visibleProjects.length === 0 ? (
          <div className="p-8 text-center bg-[#030612] rounded-xl border border-dashed border-purple-900/30">
            <FolderGit2 className="w-8 h-8 text-slate-600 mx-auto mb-2" />
            <p className="text-xs font-semibold text-slate-300">
              {projects.length === 0 ? 'No software projects yet' : 'No projects match your top search query'}
            </p>
            {projects.length === 0 && (
              <button
                onClick={onOpenNewProject}
                className="mt-3 px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold"
              >
                + Create First Project
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleProjects.map((proj) => {
              const projReadiness = readinessMap[proj.id];
              const isDelivered = proj.status === 'completed';
              const isReady = projReadiness?.readyForDelivery;
              return (
                <div
                  key={proj.id}
                  onClick={() => {
                    onSelectProject(proj);
                    onNavigateTab('workflow_progress');
                  }}
                  className="bg-[#030612] hover:bg-[#060a1f] border border-purple-900/20 hover:border-purple-500/50 rounded-xl p-4 transition-all cursor-pointer group flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-950 text-purple-300 border border-purple-800">
                        {proj.category}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {proj.isDemo && (
                          <span className="text-[9px] font-mono uppercase px-1.5 py-0.2 rounded bg-amber-950 text-amber-400 border border-amber-800">
                            Demo
                          </span>
                        )}
                        <span
                          className={`text-[9px] font-mono uppercase font-semibold ${
                            isDelivered
                              ? 'text-emerald-400'
                              : isReady
                              ? 'text-cyan-300'
                              : 'text-slate-400'
                          }`}
                        >
                          {isDelivered ? 'Delivered' : isReady ? 'Ready' : 'In Progress'}
                        </span>
                      </div>
                    </div>

                    <h3 className="text-xs font-bold text-white group-hover:text-purple-300 transition-colors line-clamp-1">
                      {proj.title}
                    </h3>

                    <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                      {proj.description}
                    </p>

                    {/* Progress bar */}
                    <div className="space-y-1 pt-1">
                      <div className="flex justify-between text-[10px] font-mono text-slate-400">
                        <span>Workflow: {proj.workflowStage?.replace('_', ' ') || 'in development'}</span>
                        <span className="text-cyan-400 font-semibold">{proj.progressPercentage}%</span>
                      </div>
                      <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden border border-purple-900/20">
                        <div 
                          className="bg-gradient-to-r from-purple-500 to-cyan-400 h-1.5 rounded-full"
                          style={{ width: `${proj.progressPercentage}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-purple-900/20 flex items-center justify-between text-[10px] text-slate-400">
                    <span className="truncate max-w-[140px] text-slate-300">{proj.clientCompany}</span>
                    <span className="font-mono text-purple-400 font-bold">{proj.tasks?.length || 0} tasks</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
export default MainDashboard;
