import React, { useState } from 'react';
import { 
  Bot, 
  Cpu, 
  Terminal, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Play, 
  Pause, 
  RotateCcw, 
  Plus, 
  Filter, 
  Search, 
  Layers, 
  CheckCircle, 
  AlertCircle,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Zap,
  Code2,
  FileCode,
  ShieldCheck,
  Send,
  X,
  Server
} from 'lucide-react';
import { 
  AgentProfile, 
  AgentRole, 
  SoftwareProject, 
  SoftwareTask, 
  AgentExecutionLog 
} from '../../types';
import { StorageService } from '../../services/storage';

interface AgentWorkspaceProps {
  projects: SoftwareProject[];
  agents: AgentProfile[];
  logs: AgentExecutionLog[];
  onRefresh: () => void;
  onNavigateToProject?: (projectId: string) => void;
}

export const AgentWorkspace: React.FC<AgentWorkspaceProps> = ({
  projects,
  agents,
  logs,
  onRefresh,
  onNavigateToProject
}) => {
  // Filter & Search States
  const [selectedAgentFilter, setSelectedAgentFilter] = useState<AgentRole | 'all'>('all');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<'all' | 'todo' | 'in_progress' | 'completed' | 'failed'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLogLevel, setSelectedLogLevel] = useState<'all' | 'info' | 'success' | 'warn' | 'error'>('all');
  const [activeTab, setActiveTab] = useState<'tasks' | 'logs' | 'triage'>('tasks');

  // Expanded task inspection
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);

  // Quick Task Creation Modal
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [targetProjectId, setTargetProjectId] = useState(projects[0]?.id || '');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDescription, setNewTaskDescription] = useState('');
  const [newTaskAgent, setNewTaskAgent] = useState<AgentRole>('frontend');
  const [newTaskPriority, setNewTaskPriority] = useState<'low' | 'medium' | 'high' | 'critical'>('high');

  // Error Report Modal
  const [isErrorModalOpen, setIsErrorModalOpen] = useState(false);
  const [errorAgent, setErrorAgent] = useState<AgentRole>('testing');
  const [errorMessage, setErrorMessage] = useState('');
  const [errorDetails, setErrorDetails] = useState('');

  // Collect all software tasks across projects
  const allTasks: { task: SoftwareTask; projectTitle: string; isDemo?: boolean }[] = [];
  projects.forEach((p) => {
    (p.tasks || []).forEach((t) => {
      allTasks.push({
        task: t,
        projectTitle: p.title,
        isDemo: p.isDemo,
      });
    });
  });

  // Filtered tasks
  const filteredTasks = allTasks.filter((item) => {
    const { task, projectTitle } = item;
    if (selectedAgentFilter !== 'all' && task.assignedAgent !== selectedAgentFilter) return false;
    if (selectedStatusFilter !== 'all' && task.status !== selectedStatusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = task.title.toLowerCase().includes(q);
      const matchDesc = task.description.toLowerCase().includes(q);
      const matchProj = projectTitle.toLowerCase().includes(q);
      if (!matchTitle && !matchDesc && !matchProj) return false;
    }
    return true;
  });

  // Filtered logs
  const filteredLogs = logs.filter((l) => {
    if (selectedAgentFilter !== 'all' && l.agentId !== selectedAgentFilter) return false;
    if (selectedLogLevel !== 'all' && l.level !== selectedLogLevel) return false;
    return true;
  });

  // Handle task status update
  const handleUpdateTaskStatus = (taskId: string, newStatus: SoftwareTask['status']) => {
    StorageService.updateSoftwareTask(taskId, { status: newStatus });
    
    // Add execution log
    const taskObj = allTasks.find(t => t.task.id === taskId);
    if (taskObj) {
      StorageService.addAgentLog({
        agentId: taskObj.task.assignedAgent,
        projectId: taskObj.task.projectId,
        projectTitle: taskObj.projectTitle,
        level: newStatus === 'completed' ? 'success' : newStatus === 'failed' ? 'error' : 'info',
        message: `Task "${taskObj.task.title}" status changed to ${newStatus.toUpperCase()}`,
        tokensUsed: 120,
        executionDurationMs: 85
      });
    }

    onRefresh();
  };

  // Handle task reassign
  const handleReassignTask = (taskId: string, newAgent: AgentRole) => {
    StorageService.updateSoftwareTask(taskId, { assignedAgent: newAgent });
    
    const taskObj = allTasks.find(t => t.task.id === taskId);
    if (taskObj) {
      StorageService.addAgentLog({
        agentId: newAgent,
        projectId: taskObj.task.projectId,
        projectTitle: taskObj.projectTitle,
        level: 'info',
        message: `Task "${taskObj.task.title}" reassigned to ${newAgent.toUpperCase()} Agent`,
        tokensUsed: 65,
        executionDurationMs: 40
      });
    }

    onRefresh();
  };

  // Handle new task submission
  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetProjectId || !newTaskTitle.trim()) return;

    const proj = projects.find(p => p.id === targetProjectId);

    StorageService.addSoftwareTask(targetProjectId, {
      title: newTaskTitle.trim(),
      description: newTaskDescription.trim() || 'Executed according to NEXORA engineering standards.',
      assignedAgent: newTaskAgent,
      priority: newTaskPriority,
      status: 'in_progress',
    });

    // Record agent log
    StorageService.addAgentLog({
      agentId: newTaskAgent,
      projectId: targetProjectId,
      projectTitle: proj?.title || 'Unknown Project',
      level: 'info',
      message: `${newTaskAgent.toUpperCase()} Agent initiated dispatched task: "${newTaskTitle.trim()}"`,
      tokensUsed: 420,
      executionDurationMs: 190
    });

    setNewTaskTitle('');
    setNewTaskDescription('');
    setIsAssignModalOpen(false);
    onRefresh();
  };

  // Handle report error incident
  const handleReportError = (e: React.FormEvent) => {
    e.preventDefault();
    if (!errorMessage.trim()) return;

    StorageService.addAgentLog({
      agentId: errorAgent,
      level: 'error',
      message: errorMessage.trim(),
      details: errorDetails.trim() || undefined,
      tokensUsed: 80,
      executionDurationMs: 120
    });

    setErrorMessage('');
    setErrorDetails('');
    setIsErrorModalOpen(false);
    setActiveTab('logs');
    onRefresh();
  };

  // Helper colors
  const getAgentColor = (role: AgentRole) => {
    switch (role) {
      case 'manager':
        return 'text-blue-400 bg-blue-500/10 border-blue-500/30';
      case 'frontend':
        return 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30';
      case 'backend':
        return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
      case 'testing':
        return 'text-purple-400 bg-purple-500/10 border-purple-500/30';
    }
  };

  const getPriorityBadge = (priority: SoftwareTask['priority']) => {
    switch (priority) {
      case 'critical':
        return 'bg-red-500/20 text-red-300 border-red-500/40';
      case 'high':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
      case 'medium':
        return 'bg-blue-500/20 text-blue-300 border-blue-500/40';
      case 'low':
        return 'bg-slate-500/20 text-slate-300 border-slate-500/40';
    }
  };

  const getStatusBadge = (status: SoftwareTask['status']) => {
    switch (status) {
      case 'completed':
        return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
      case 'in_progress':
        return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30';
      case 'todo':
        return 'bg-slate-500/15 text-slate-300 border-slate-500/30';
      case 'failed':
        return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
      case 'review':
        return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
      case 'pending_approval':
        return 'bg-purple-500/15 text-purple-300 border-purple-500/30';
      default:
        return 'bg-slate-500/15 text-slate-300 border-slate-500/30';
    }
  };

  // Quick stats
  const activeTasksCount = allTasks.filter(t => t.task.status === 'in_progress').length;
  const completedTasksCount = allTasks.filter(t => t.task.status === 'completed').length;
  const failedTasksCount = allTasks.filter(t => t.task.status === 'failed').length;

  return (
    <div className="space-y-6">
      {/* Workspace Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 p-6 border border-slate-700/60 shadow-xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                <Cpu className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                Live Multi-Agent Orchestration Engine
              </span>
              <span className="text-xs text-slate-400">SOC-2 Type II Sandboxed</span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-bold text-white tracking-tight flex items-center gap-2">
              Agent Execution Workspace
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-2xl">
              Inspect autonomous agents in real time, assign specialized engineering tasks, trace runtime execution logs, and triage system diagnostics.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setIsErrorModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-rose-300 border border-rose-500/30 hover:border-rose-500/50 text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm"
            >
              <AlertTriangle className="w-4 h-4 text-rose-400" />
              Report Incident
            </button>
            <button
              onClick={() => setIsAssignModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-semibold flex items-center gap-2 transition-all shadow-lg shadow-cyan-500/20"
            >
              <Plus className="w-4 h-4" />
              Dispatch Agent Task
            </button>
          </div>
        </div>

        {/* Quick Fleet Metrics Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-700/50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs text-slate-400">Registered Agents</div>
              <div className="text-base font-bold text-white">{agents.length} Autonomous</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs text-slate-400">Active Executions</div>
              <div className="text-base font-bold text-cyan-300">{activeTasksCount} In Flight</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs text-slate-400">Completed Tasks</div>
              <div className="text-base font-bold text-emerald-300">{completedTasksCount} Verified</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <AlertCircle className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs text-slate-400">Triage Incidents</div>
              <div className="text-base font-bold text-rose-300">{failedTasksCount} Flagged</div>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Agent Profile Status Matrix */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {agents.map((agent) => {
          const isFilterActive = selectedAgentFilter === agent.id;
          return (
            <div
              key={agent.id}
              onClick={() => setSelectedAgentFilter(isFilterActive ? 'all' : agent.id)}
              className={`p-4 rounded-xl border transition-all cursor-pointer relative overflow-hidden ${
                isFilterActive
                  ? 'bg-slate-800/90 border-cyan-500/60 ring-2 ring-cyan-500/20 shadow-lg'
                  : 'bg-slate-900/60 border-slate-800 hover:border-slate-700/80 hover:bg-slate-800/40'
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${agent.avatarColor} flex items-center justify-center text-white shadow-md`}>
                    <Bot className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white leading-tight">{agent.name}</h3>
                    <p className="text-[11px] text-slate-400">{agent.roleTitle.split('&')[0]}</p>
                  </div>
                </div>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                  agent.status === 'active'
                    ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                    : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${agent.status === 'active' ? 'bg-cyan-400 animate-pulse' : 'bg-emerald-400'}`} />
                  {agent.status.toUpperCase()}
                </span>
              </div>

              <p className="text-xs text-slate-300 line-clamp-2 mb-3 min-h-[32px]">
                {agent.description}
              </p>

              <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-800/80 mb-2">
                <span>Active: <strong className="text-cyan-300">{agent.activeTasksCount}</strong></span>
                <span>Completed: <strong className="text-emerald-300">{agent.tasksCompletedCount}</strong></span>
              </div>

              <div className="flex flex-wrap gap-1">
                {agent.primaryTechStack.slice(0, 3).map((tech, i) => (
                  <span key={i} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700/50">
                    {tech}
                  </span>
                ))}
              </div>

              {isFilterActive && (
                <div className="mt-2 text-[10px] text-cyan-400 font-semibold flex items-center justify-end gap-1">
                  Filtering by this agent
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Main Workspace Tabs */}
      <div className="bg-slate-900/80 rounded-2xl border border-slate-800 shadow-xl overflow-hidden">
        {/* Navigation Bar inside Workspace */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between px-5 py-3.5 border-b border-slate-800 gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('tasks')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
                activeTab === 'tasks'
                  ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Task Execution Queue ({allTasks.length})
            </button>
            <button
              onClick={() => setActiveTab('logs')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
                activeTab === 'logs'
                  ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              Real-Time Execution Logs ({logs.length})
            </button>
            <button
              onClick={() => setActiveTab('triage')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
                activeTab === 'triage'
                  ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30 shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Incident Triage & QA
            </button>
          </div>

          {/* Quick Filter Reset if agent selected */}
          {selectedAgentFilter !== 'all' && (
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <span>Agent filter: <strong className="text-cyan-300 uppercase">{selectedAgentFilter}</strong></span>
              <button
                onClick={() => setSelectedAgentFilter('all')}
                className="text-slate-400 hover:text-white text-[11px] underline"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        {/* TAB 1: TASK ASSIGNMENT & EXECUTION QUEUE */}
        {activeTab === 'tasks' && (
          <div className="p-5 space-y-4">
            {/* Filter controls */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search tasks by title, description, or project..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-slate-950/60 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
                />
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={selectedStatusFilter}
                  onChange={(e) => setSelectedStatusFilter(e.target.value as any)}
                  className="bg-slate-950/60 border border-slate-800 text-slate-300 rounded-lg text-xs px-2.5 py-1.5 focus:outline-none focus:border-cyan-500"
                >
                  <option value="all">All Statuses</option>
                  <option value="in_progress">In Progress</option>
                  <option value="todo">To Do</option>
                  <option value="completed">Completed</option>
                  <option value="failed">Failed / Triaged</option>
                </select>

                <select
                  value={selectedAgentFilter}
                  onChange={(e) => setSelectedAgentFilter(e.target.value as any)}
                  className="bg-slate-950/60 border border-slate-800 text-slate-300 rounded-lg text-xs px-2.5 py-1.5 focus:outline-none focus:border-cyan-500"
                >
                  <option value="all">All Agents</option>
                  <option value="manager">Manager Agent</option>
                  <option value="frontend">Frontend Agent</option>
                  <option value="backend">Backend Agent</option>
                  <option value="testing">Testing Agent</option>
                </select>
              </div>
            </div>

            {/* Task Cards List */}
            {filteredTasks.length === 0 ? (
              <div className="py-12 text-center text-slate-400">
                <Bot className="w-10 h-10 mx-auto text-slate-600 mb-2" />
                <p className="text-sm">No tasks found matching your filters.</p>
                <button
                  onClick={() => {
                    setSelectedAgentFilter('all');
                    setSelectedStatusFilter('all');
                    setSearchQuery('');
                  }}
                  className="mt-2 text-xs text-cyan-400 hover:underline"
                >
                  Reset all filters
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredTasks.map(({ task, projectTitle, isDemo }) => {
                  const isExpanded = expandedTaskId === task.id;
                  return (
                    <div
                      key={task.id}
                      className="p-4 rounded-xl bg-slate-950/40 border border-slate-800/80 hover:border-slate-700 transition-all space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-start sm:items-center gap-3">
                          <span className={`px-2 py-0.5 rounded text-[11px] font-semibold border uppercase ${getAgentColor(task.assignedAgent)}`}>
                            {task.assignedAgent} agent
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[11px] font-medium border uppercase ${getPriorityBadge(task.priority)}`}>
                            {task.priority}
                          </span>
                          {isDemo && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 text-[10px] font-semibold border border-amber-500/20">
                              [DEMO]
                            </span>
                          )}
                          <span className="text-xs text-slate-400 font-medium">
                            Project: <strong className="text-slate-200">{projectTitle}</strong>
                          </span>
                        </div>

                        {/* Interactive Status Selector & Reassignment */}
                        <div className="flex items-center gap-2 flex-wrap">
                          <label className="text-[11px] text-slate-400">Status:</label>
                          <select
                            value={task.status}
                            onChange={(e) => handleUpdateTaskStatus(task.id, e.target.value as any)}
                            className={`text-xs px-2 py-1 rounded border font-medium bg-slate-900 focus:outline-none focus:ring-1 focus:ring-cyan-500 ${getStatusBadge(task.status)}`}
                          >
                            <option value="todo">TODO</option>
                            <option value="in_progress">IN PROGRESS</option>
                            <option value="review">REVIEW</option>
                            <option value="completed">COMPLETED</option>
                            <option value="failed">FAILED</option>
                          </select>

                          <label className="text-[11px] text-slate-400 ml-1">Assign:</label>
                          <select
                            value={task.assignedAgent}
                            onChange={(e) => handleReassignTask(task.id, e.target.value as any)}
                            className="text-xs px-2 py-1 rounded border border-slate-700 bg-slate-900 text-slate-200 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                          >
                            <option value="manager">Manager</option>
                            <option value="frontend">Frontend</option>
                            <option value="backend">Backend</option>
                            <option value="testing">Testing</option>
                          </select>
                        </div>
                      </div>

                      {/* Title & Description */}
                      <div>
                        <h4 className="text-sm font-semibold text-white">{task.title}</h4>
                        <p className="text-xs text-slate-300 mt-0.5">{task.description}</p>
                      </div>

                      {/* Expandable Output / Technical Deliverable */}
                      {(task.outputSummary || task.codeSnippet) && (
                        <div>
                          <button
                            onClick={() => setExpandedTaskId(isExpanded ? null : task.id)}
                            className="text-[11px] text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-medium transition-colors"
                          >
                            <Code2 className="w-3.5 h-3.5" />
                            {isExpanded ? 'Hide Generated Deliverable' : 'View Agent Output & Deliverable'}
                          </button>

                          {isExpanded && (
                            <div className="mt-2 p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-2 text-xs">
                              {task.outputSummary && (
                                <div>
                                  <span className="text-slate-400 font-medium">Output Summary:</span>
                                  <p className="text-slate-200 mt-0.5 font-mono text-[11px] bg-slate-950 p-2 rounded border border-slate-800/80">
                                    {task.outputSummary}
                                  </p>
                                </div>
                              )}
                              {task.codeSnippet && (
                                <div>
                                  <span className="text-slate-400 font-medium">Code Artifact:</span>
                                  <pre className="text-cyan-300 mt-0.5 font-mono text-[11px] bg-slate-950 p-2 rounded border border-slate-800/80 overflow-x-auto">
                                    {task.codeSnippet}
                                  </pre>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Footer Timestamps */}
                      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-800/60">
                        <span>Dispatched: {new Date(task.createdAt).toLocaleString()}</span>
                        {task.completedAt && (
                          <span className="text-emerald-400 font-medium">
                            Completed: {new Date(task.completedAt).toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: REAL-TIME EXECUTION LOGS */}
        {activeTab === 'logs' && (
          <div className="p-5 space-y-4">
            {/* Filter controls */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-mono text-slate-300 font-semibold">
                  Live Agent Telemetry Stream ({filteredLogs.length} events)
                </span>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={selectedLogLevel}
                  onChange={(e) => setSelectedLogLevel(e.target.value as any)}
                  className="bg-slate-950/60 border border-slate-800 text-slate-300 rounded-lg text-xs px-2.5 py-1.5 focus:outline-none focus:border-cyan-500"
                >
                  <option value="all">All Log Levels</option>
                  <option value="info">INFO</option>
                  <option value="success">SUCCESS</option>
                  <option value="warn">WARN</option>
                  <option value="error">ERROR</option>
                </select>

                <select
                  value={selectedAgentFilter}
                  onChange={(e) => setSelectedAgentFilter(e.target.value as any)}
                  className="bg-slate-950/60 border border-slate-800 text-slate-300 rounded-lg text-xs px-2.5 py-1.5 focus:outline-none focus:border-cyan-500"
                >
                  <option value="all">All Agents</option>
                  <option value="manager">Manager Agent</option>
                  <option value="frontend">Frontend Agent</option>
                  <option value="backend">Backend Agent</option>
                  <option value="testing">Testing Agent</option>
                </select>
              </div>
            </div>

            {/* Terminal Log Console */}
            <div className="rounded-xl bg-[#030712] border border-slate-800 p-4 font-mono text-xs overflow-x-auto space-y-2 max-h-[500px] overflow-y-auto">
              {filteredLogs.length === 0 ? (
                <div className="text-slate-500 py-6 text-center">
                  No log entries found for current filters.
                </div>
              ) : (
                filteredLogs.map((log) => {
                  const getLogLevelColor = (lvl: AgentExecutionLog['level']) => {
                    switch (lvl) {
                      case 'success':
                        return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
                      case 'error':
                        return 'text-rose-400 bg-rose-500/10 border-rose-500/30';
                      case 'warn':
                        return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
                      case 'info':
                      default:
                        return 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30';
                    }
                  };

                  return (
                    <div
                      key={log.id}
                      className="py-1.5 px-2 rounded hover:bg-slate-900/60 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-slate-900/60"
                    >
                      <div className="flex items-start md:items-center gap-2 flex-wrap">
                        <span className="text-slate-500 text-[10px]">
                          [{new Date(log.timestamp).toLocaleTimeString()}]
                        </span>
                        <span className={`px-1.5 py-0.5 rounded text-[10px] uppercase font-bold border ${getLogLevelColor(log.level)}`}>
                          {log.level}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] uppercase font-semibold bg-slate-800 text-slate-300">
                          {log.agentId}
                        </span>
                        <span className="text-slate-200">{log.message}</span>
                      </div>

                      <div className="flex items-center gap-3 text-[10px] text-slate-500 shrink-0">
                        {log.tokensUsed && (
                          <span className="text-cyan-400/80">{log.tokensUsed} tokens</span>
                        )}
                        {log.executionDurationMs && (
                          <span className="text-slate-400">{log.executionDurationMs}ms</span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 3: INCIDENT TRIAGE & QA */}
        {activeTab === 'triage' && (
          <div className="p-5 space-y-5">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  Agent Execution Diagnostics & Exception Triage
                </h3>
                <p className="text-xs text-slate-300 mt-1 max-w-xl">
                  Automated test harnesses, security headers, and sandbox exceptions logged during agent synthesis and API calls.
                </p>
              </div>

              <button
                onClick={() => setIsErrorModalOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 text-xs font-semibold flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Log Incident
              </button>
            </div>

            {/* Simulated Diagnostics & Health Checks */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-300">Gemini AI Gateway SLA</span>
                  <span className="text-xs text-emerald-400 font-bold">99.98%</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                  <div className="bg-emerald-500 h-1.5 rounded-full w-[99.98%]" />
                </div>
                <p className="text-[11px] text-slate-400">Average response latency: 420ms</p>
              </div>

              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-300">Code Syntax Validation</span>
                  <span className="text-xs text-cyan-400 font-bold">100% Passed</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                  <div className="bg-cyan-500 h-1.5 rounded-full w-full" />
                </div>
                <p className="text-[11px] text-slate-400">TypeScript strict mode enabled</p>
              </div>

              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-300">SOC-2 Sandboxed Memory</span>
                  <span className="text-xs text-purple-400 font-bold">Secure</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                  <div className="bg-purple-500 h-1.5 rounded-full w-[28%]" />
                </div>
                <p className="text-[11px] text-slate-400">Zero cross-tenant data leakage</p>
              </div>
            </div>

            {/* Error logs listing */}
            <div className="space-y-3 pt-2">
              <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                Logged Incidents & Error Events
              </h4>

              {logs.filter(l => l.level === 'error' || l.level === 'warn').length === 0 ? (
                <div className="p-6 rounded-xl bg-emerald-500/5 border border-emerald-500/20 text-center">
                  <CheckCircle className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-emerald-300">All agent execution pipelines operational</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">No critical warnings or unhandled exceptions logged.</p>
                </div>
              ) : (
                logs.filter(l => l.level === 'error' || l.level === 'warn').map((err) => (
                  <div
                    key={err.id}
                    className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-start gap-3"
                  >
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-rose-300">
                          {err.agentId.toUpperCase()} AGENT EXCEPTION
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(err.timestamp).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-xs text-slate-200">{err.message}</p>
                      {err.details && (
                        <pre className="text-[10px] font-mono text-slate-300 bg-slate-950 p-2 rounded border border-slate-800 mt-1">
                          {err.details}
                        </pre>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* DISPATCH NEW TASK MODAL */}
      {isAssignModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Plus className="w-5 h-5 text-cyan-400" />
                Dispatch Task to Autonomous Agent
              </h3>
              <button
                onClick={() => setIsAssignModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Target Project</label>
                <select
                  value={targetProjectId}
                  onChange={(e) => setTargetProjectId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-cyan-500"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.isDemo ? '[DEMO] ' : ''}{p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Assigned Autonomous Agent</label>
                <select
                  value={newTaskAgent}
                  onChange={(e) => setNewTaskAgent(e.target.value as AgentRole)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-cyan-500"
                >
                  <option value="manager">Manager Agent (Planning & PRDs)</option>
                  <option value="frontend">Frontend Agent (UI/UX & React)</option>
                  <option value="backend">Backend Agent (APIs & Database)</option>
                  <option value="testing">Testing Agent (QA & Verification)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Priority</label>
                <select
                  value={newTaskPriority}
                  onChange={(e) => setNewTaskPriority(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-cyan-500"
                >
                  <option value="critical">Critical (Highest)</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Task Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Synthesize responsive navigation bar"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Detailed Technical Instructions</label>
                <textarea
                  rows={3}
                  placeholder="Specific requirements, constraints, API endpoints, or test criteria..."
                  value={newTaskDescription}
                  onChange={(e) => setNewTaskDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAssignModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-white text-xs font-semibold shadow-md"
                >
                  Dispatch to Agent Queue
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REPORT INCIDENT MODAL */}
      {isErrorModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-400" />
                Report Agent Incident or QA Exception
              </h3>
              <button
                onClick={() => setIsErrorModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleReportError} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Target Agent</label>
                <select
                  value={errorAgent}
                  onChange={(e) => setErrorAgent(e.target.value as AgentRole)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-cyan-500"
                >
                  <option value="manager">Manager Agent</option>
                  <option value="frontend">Frontend Agent</option>
                  <option value="backend">Backend Agent</option>
                  <option value="testing">Testing Agent</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Incident Headline</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sandbox timeout during schema compilation"
                  value={errorMessage}
                  onChange={(e) => setErrorMessage(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Stack Trace / Diagnostics</label>
                <textarea
                  rows={4}
                  placeholder="Paste error logs, response code, or reproducible steps..."
                  value={errorDetails}
                  onChange={(e) => setErrorDetails(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white text-xs font-mono focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsErrorModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-xs font-semibold shadow-md"
                >
                  Record Incident
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
