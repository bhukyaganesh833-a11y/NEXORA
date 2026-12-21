import React, { useState, useEffect } from 'react';
import { 
  SoftwareProject,
  SoftwareTask, 
  ProjectCategory, 
  ProjectStatus, 
  AgentRole,
  ProjectCostEstimate
} from '../../types';
import { StorageService } from '../../services/storage';
import { GeminiService } from '../../services/gemini';
import { ProjectCostCalculator } from './ProjectCostCalculator';
import { 
  FolderGit2, 
  Plus, 
  Search, 
  Filter, 
  CheckCircle2, 
  Clock, 
  Layers, 
  Cpu, 
  Edit3, 
  Trash2, 
  X, 
  ArrowRight, 
  CheckSquare, 
  Terminal, 
  Sparkles, 
  Loader2, 
  Calendar, 
  DollarSign, 
  ShieldCheck, 
  Users, 
  ChevronRight,
  AlertCircle,
  Calculator
} from 'lucide-react';

interface ProjectManagementProps {
  projects: SoftwareProject[];
  onRefreshData: () => void;
  selectedProjectId?: string;
  onClearSelectedProject?: () => void;
  openCreateModal?: boolean;
  onResetCreateModal?: () => void;
  globalSearchQuery?: string;
}

export const ProjectManagement: React.FC<ProjectManagementProps> = ({
  projects,
  onRefreshData,
  selectedProjectId,
  onClearSelectedProject,
  openCreateModal = false,
  onResetCreateModal,
  globalSearchQuery = '',
}) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  // Active Project Detail Modal / View
  const [activeProject, setActiveProject] = useState<SoftwareProject | null>(() => {
    if (selectedProjectId) {
      return projects.find((p) => p.id === selectedProjectId) || null;
    }
    return projects[0] || null;
  });

  useEffect(() => {
    if (selectedProjectId) {
      const target = projects.find((p) => p.id === selectedProjectId);
      if (target) {
        setActiveProject(target);
        return;
      }
    }
    if (activeProject) {
      const refreshed = projects.find((p) => p.id === activeProject.id);
      setActiveProject(refreshed || projects[0] || null);
    } else if (projects.length > 0) {
      setActiveProject(projects[0]);
    }
  }, [selectedProjectId, projects]);

  // Create Project Modal State
  const [isCreateOpen, setIsCreateOpen] = useState(openCreateModal);

  React.useEffect(() => {
    if (openCreateModal) {
      setIsCreateOpen(true);
      if (onResetCreateModal) onResetCreateModal();
    }
  }, [openCreateModal, onResetCreateModal]);
  const [newTitle, setNewTitle] = useState('');
  const [newClientName, setNewClientName] = useState('');
  const [newClientCompany, setNewClientCompany] = useState('');
  const [newClientEmail, setNewClientEmail] = useState('');
  const [newCategory, setNewCategory] = useState<ProjectCategory>('Web Application');
  const [newDescription, setNewDescription] = useState('');
  const [newRequirements, setNewRequirements] = useState('');
  const [newTimeline, setNewTimeline] = useState('6 Weeks');
  const [newBudget, setNewBudget] = useState('$35,000 Enterprise');
  const [autoRunManagerPlan, setAutoRunManagerPlan] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [planWarningMsg, setPlanWarningMsg] = useState<string | null>(null);
  const [showCostCalculator, setShowCostCalculator] = useState(false);
  const [createdCostEstimate, setCreatedCostEstimate] = useState<ProjectCostEstimate | null>(null);
  const [activeProjectCostModal, setActiveProjectCostModal] = useState(false);

  // Edit Project Modal State
  const [editingProject, setEditingProject] = useState<SoftwareProject | null>(null);

  // Add Task to Active Project State
  const [isAddTaskOpen, setIsAddTaskOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskAgent, setTaskAgent] = useState<AgentRole>('frontend');
  const [taskPriority, setTaskPriority] = useState<SoftwareTask['priority']>('high');

  const categories: ProjectCategory[] = [
    'Web Application',
    'Enterprise SaaS',
    'AI & ML Platform',
    'Mobile Application',
    'E-Commerce',
    'Cloud API & Backend',
    'Custom Software',
  ];

  const statuses: { id: ProjectStatus; label: string; color: string }[] = [
    { id: 'pending_intake', label: 'Pending Intake', color: 'bg-amber-950 text-amber-400 border-amber-800' },
    { id: 'planning', label: 'Planning & PRD', color: 'bg-blue-950 text-blue-400 border-blue-800' },
    { id: 'in_development', label: 'In Development', color: 'bg-cyan-950 text-cyan-400 border-cyan-800' },
    { id: 'testing', label: 'Automated QA & Testing', color: 'bg-purple-950 text-purple-400 border-purple-800' },
    { id: 'completed', label: 'Completed & Shipped', color: 'bg-emerald-950 text-emerald-400 border-emerald-800' },
    { id: 'on_hold', label: 'On Hold', color: 'bg-slate-800 text-slate-400 border-slate-700' },
  ];

  const effectiveSearch = (search || globalSearchQuery).trim().toLowerCase();
  const filteredProjects = projects.filter((p) => {
    const matchesSearch =
      !effectiveSearch ||
      p.title.toLowerCase().includes(effectiveSearch) ||
      p.clientCompany.toLowerCase().includes(effectiveSearch) ||
      p.description.toLowerCase().includes(effectiveSearch);
    const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
    const matchesStatus = selectedStatus === 'all' || p.status === selectedStatus;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newClientCompany.trim() || !newClientEmail.trim()) return;

    setIsSubmitting(true);
    setPlanWarningMsg(null);
    const reqArray = newRequirements
      .split('\n')
      .map((r) => r.trim())
      .filter((r) => r.length > 0);

    let architecturePlan = undefined;
    let initialTasks: SoftwareTask[] = [];
    let planSucceeded = false;

    if (autoRunManagerPlan) {
      try {
        const planResult = await GeminiService.generateManagerPlan({
          title: newTitle.trim(),
          category: newCategory,
          description: newDescription.trim(),
          requirements: reqArray,
          targetTimeline: newTimeline,
        });

        if (planResult?.plan) {
          architecturePlan = {
            overview: planResult.plan.overview,
            techStack: planResult.plan.techStack,
            frontendSpecs: planResult.plan.frontendSpecs,
            backendSpecs: planResult.plan.backendSpecs,
            testingStrategy: planResult.plan.testingStrategy,
            milestones: planResult.plan.milestones,
          };

          initialTasks = (planResult.plan.suggestedTasks || []).map((t, idx) => ({
            id: `task-init-${Date.now()}-${idx}`,
            projectId: '',
            title: t.title,
            description: t.description,
            assignedAgent: t.assignedAgent as AgentRole,
            status: 'todo' as const,
            priority: t.priority as any,
            createdAt: new Date().toISOString(),
          }));
          planSucceeded = true;
        }
      } catch (err: any) {
        setPlanWarningMsg(
          `Project saved without automated Manager PRD (${err?.message || 'AI planner unavailable'}). You can trigger Manager analysis anytime.`
        );
      }
    }

    const created = StorageService.addSoftwareProject({
      title: newTitle.trim(),
      clientName: newClientName.trim() || 'Client Executive',
      clientCompany: newClientCompany.trim(),
      clientEmail: newClientEmail.trim(),
      category: newCategory,
      description: newDescription.trim() || 'Custom software development platform intake.',
      requirements: reqArray.length > 0 ? reqArray : ['Responsive modern web application architecture'],
      targetTimeline: newTimeline,
      budgetTier: newBudget,
      status: planSucceeded ? 'planning' : 'pending_intake',
      assignedAgents: ['manager', 'frontend', 'backend', 'testing'],
      tasks: initialTasks,
      feedbacks: [],
      architecturePlan,
      costEstimate: createdCostEstimate || undefined,
    });

    onRefreshData();
    setIsSubmitting(false);
    setIsCreateOpen(false);
    setActiveProject(created);

    // Reset Form
    setNewTitle('');
    setNewClientName('');
    setNewClientCompany('');
    setNewClientEmail('');
    setNewDescription('');
    setNewRequirements('');
    setCreatedCostEstimate(null);
  };

  const handleSaveEditedProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject || !editingProject.title.trim()) return;

    StorageService.updateSoftwareProject(editingProject.id, {
      title: editingProject.title.trim(),
      clientName: editingProject.clientName.trim(),
      clientCompany: editingProject.clientCompany.trim(),
      clientEmail: editingProject.clientEmail.trim(),
      category: editingProject.category,
      targetTimeline: editingProject.targetTimeline.trim(),
      budgetTier: editingProject.budgetTier.trim(),
      description: editingProject.description.trim(),
    });

    onRefreshData();
    setActiveProject(editingProject);
    setEditingProject(null);
  };

  const handleUpdateStatus = (projectId: string, newStatus: ProjectStatus) => {
    StorageService.updateSoftwareProject(projectId, { status: newStatus });
    onRefreshData();
    if (activeProject && activeProject.id === projectId) {
      setActiveProject({ ...activeProject, status: newStatus });
    }
  };

  const handleAddTaskToActiveProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !taskTitle.trim()) return;

    StorageService.addSoftwareTask(activeProject.id, {
      title: taskTitle.trim(),
      description: taskDesc.trim() || 'Task assigned via Project Management console.',
      assignedAgent: taskAgent,
      status: 'todo',
      priority: taskPriority,
    });

    onRefreshData();
    setIsAddTaskOpen(false);
    setTaskTitle('');
    setTaskDesc('');

    // Update active project tasks view
    const freshProjects = StorageService.getSoftwareProjects();
    const fresh = freshProjects.find((p) => p.id === activeProject.id);
    if (fresh) setActiveProject(fresh);
  };

  const handleToggleTaskStatus = (taskId: string, currentStatus: SoftwareTask['status']) => {
    const nextStatus = currentStatus === 'completed' ? 'in_progress' : 'completed';
    StorageService.updateSoftwareTask(taskId, { status: nextStatus });
    onRefreshData();

    if (activeProject) {
      const freshProjects = StorageService.getSoftwareProjects();
      const fresh = freshProjects.find((p) => p.id === activeProject.id);
      if (fresh) setActiveProject(fresh);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Filter and Search Bar */}
      <section className="bg-[#0a0f1d] border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-cyan-950/60 border border-cyan-800/60 flex items-center justify-center text-cyan-400">
              <FolderGit2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white font-sans">
                Project Management Console
              </h2>
              <p className="text-[11px] text-slate-400">
                {projects.length} software projects registered · Full task decomposition and status tracking
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsCreateOpen(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold text-xs flex items-center gap-2 shadow-md shadow-cyan-600/20 transition-all shrink-0 self-start md:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Project</span>
          </button>
        </div>

        {/* Filter Controls Row */}
        <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[280px]">
            {/* Search */}
            <div className="relative flex-1 min-w-[180px] max-w-xs">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
              <input
                type="text"
                placeholder="Search projects by title or client..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>

            {/* Category Filter */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-slate-300 focus:outline-none focus:border-cyan-500 cursor-pointer"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {/* Status Filter */}
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-slate-300 focus:outline-none focus:border-cyan-500 cursor-pointer"
            >
              <option value="all">All Statuses</option>
              {statuses.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <span className="text-[11px] font-mono text-slate-500">
            Showing {filteredProjects.length} of {projects.length}
          </span>
        </div>

        {planWarningMsg && (
          <div className="p-3 rounded-xl bg-amber-950/60 border border-amber-800/70 text-xs text-amber-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{planWarningMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setPlanWarningMsg(null)}
              className="text-amber-300 hover:text-white text-xs font-semibold shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}
      </section>

      {/* Main 2-Column Split: Projects List (5 cols) & Active Project Detail Inspector (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left: Projects List */}
        <div className="lg:col-span-5 space-y-3">
          {filteredProjects.length === 0 ? (
            <div className="p-8 text-center bg-[#0a0f1d] rounded-2xl border border-slate-800 text-slate-500">
              <FolderGit2 className="w-8 h-8 text-slate-600 mx-auto mb-2" />
              <p className="text-xs font-semibold text-slate-400">No matching projects found</p>
              <p className="text-[11px] text-slate-500 mt-1">Try adjusting search query or filters.</p>
            </div>
          ) : (
            filteredProjects.map((p) => {
              const isSelected = activeProject?.id === p.id;
              const statusMeta = statuses.find((s) => s.id === p.status) || statuses[0];
              return (
                <div
                  key={p.id}
                  onClick={() => setActiveProject(p)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900/90 border-cyan-500 shadow-lg shadow-cyan-950/40 ring-1 ring-cyan-500/30'
                      : 'bg-[#0a0f1d] border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-cyan-300 border border-slate-700">
                      {p.category}
                    </span>
                    <span className={`text-[9px] font-mono uppercase px-2 py-0.5 rounded-full border ${statusMeta.color}`}>
                      {statusMeta.label}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-white mt-2 font-sans line-clamp-1">
                    {p.title}
                  </h3>

                  <p className="text-xs text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                    {p.description}
                  </p>

                  <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 font-mono">
                    <span className="truncate max-w-[150px]">{p.clientCompany}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-cyan-400 font-semibold">{p.progressPercentage}%</span>
                      <span>·</span>
                      <span>{p.tasks?.length || 0} tasks</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right: Active Project Detail Inspector */}
        <div className="lg:col-span-7">
          {activeProject ? (
            <div className="bg-[#0a0f1d] border border-slate-800 rounded-2xl p-6 shadow-sm space-y-6">
              
              {/* Active Project Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-cyan-400">
                      {activeProject.category}
                    </span>
                    {activeProject.isDemo && (
                      <span className="text-[9px] font-mono uppercase px-1.5 py-0.2 rounded bg-amber-950 text-amber-400 border border-amber-800">
                        Demo Blueprint
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg font-bold text-white font-sans">
                    {activeProject.title}
                  </h2>
                  <p className="text-xs text-slate-400">
                    Client: <strong className="text-slate-200">{activeProject.clientCompany}</strong> ({activeProject.clientName} · {activeProject.clientEmail})
                  </p>
                </div>

                {/* Status Dropdown & Edit Action */}
                <div className="shrink-0 flex items-end gap-2">
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono uppercase text-slate-500 block">Project Lifecycle:</span>
                    <select
                      value={activeProject.status}
                      onChange={(e) => handleUpdateStatus(activeProject.id, e.target.value as ProjectStatus)}
                      className="px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs font-semibold text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
                    >
                      {statuses.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingProject({ ...activeProject })}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-xl text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors"
                    title="Edit project details"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Edit</span>
                  </button>
                </div>
              </div>

              {/* Progress and Target Window */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
                <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800">
                  <span className="text-slate-500 block text-[10px] uppercase">Timeline Window</span>
                  <span className="text-white font-bold">{activeProject.targetTimeline}</span>
                </div>
                <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800 flex items-center justify-between">
                  <div className="min-w-0 pr-2">
                    <span className="text-slate-500 block text-[10px] uppercase">Budget Tier</span>
                    <span className="text-emerald-400 font-bold truncate block">{activeProject.budgetTier}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveProjectCostModal(true)}
                    className="p-1.5 rounded-lg bg-cyan-950/60 hover:bg-cyan-900/80 text-cyan-400 border border-cyan-800/60 shrink-0 transition-colors"
                    title="Calculate or update budget with AI Cost Calculator"
                  >
                    <Calculator className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800">
                  <span className="text-slate-500 block text-[10px] uppercase">Task Completion</span>
                  <span className="text-cyan-400 font-bold">{activeProject.progressPercentage}%</span>
                </div>
              </div>

              {/* Requirements List */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                  Client Project Requirements:
                </h3>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {activeProject.requirements.map((req, i) => (
                    <li key={i} className="flex items-start gap-2 bg-slate-900/40 p-2 rounded-lg border border-slate-800/60">
                      <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Architecture Plan Section */}
              {activeProject.architecturePlan && (
                <div className="space-y-3 p-4 bg-slate-900/70 border border-slate-800 rounded-xl text-xs">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                    <span className="font-bold text-white flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                      <span>Manager Agent Architecture Plan</span>
                    </span>
                    <span className="text-[10px] font-mono text-cyan-400">Verified Blueprint</span>
                  </div>

                  <p className="text-slate-300 leading-relaxed">
                    {activeProject.architecturePlan.overview}
                  </p>

                  <div className="flex flex-wrap gap-1">
                    {activeProject.architecturePlan.techStack.map((tech, i) => (
                      <span key={i} className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {tech}
                      </span>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-800/80 text-[11px]">
                    <div>
                      <strong className="text-cyan-400 block">Frontend Architecture:</strong>
                      <span className="text-slate-400">{activeProject.architecturePlan.frontendSpecs}</span>
                    </div>
                    <div>
                      <strong className="text-emerald-400 block">Backend Architecture:</strong>
                      <span className="text-slate-400">{activeProject.architecturePlan.backendSpecs}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Decomposed Tasks Management */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
                    <CheckSquare className="w-4 h-4 text-cyan-400" />
                    <span>Project Task Queue ({activeProject.tasks?.length || 0})</span>
                  </h3>

                  <button
                    onClick={() => setIsAddTaskOpen(true)}
                    className="px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-750 text-cyan-400 hover:text-white text-xs font-semibold flex items-center gap-1 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Task</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {!activeProject.tasks || activeProject.tasks.length === 0 ? (
                    <p className="text-xs text-slate-500 italic p-3 bg-slate-900/40 rounded-xl">
                      No tasks created for this project yet. Use "Add Task" to decompose project requirements.
                    </p>
                  ) : (
                    activeProject.tasks.map((task) => (
                      <div
                        key={task.id}
                        className={`p-3 rounded-xl border flex items-start justify-between gap-3 transition-colors ${
                          task.status === 'completed'
                            ? 'bg-slate-900/40 border-slate-800/60 opacity-80'
                            : 'bg-slate-900/80 border-slate-800'
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <button
                            onClick={() => handleToggleTaskStatus(task.id, task.status)}
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                              task.status === 'completed'
                                ? 'bg-emerald-500 border-emerald-500 text-white'
                                : 'border-slate-700 bg-slate-800 text-transparent hover:border-slate-500'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 stroke-[3]" />
                          </button>

                          <div className="min-w-0">
                            <span className={`text-xs font-bold block ${task.status === 'completed' ? 'line-through text-slate-400' : 'text-white'}`}>
                              {task.title}
                            </span>
                            <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                              {task.description}
                            </p>
                            {task.outputSummary && (
                              <span className="text-[10px] font-mono text-cyan-400/90 bg-cyan-950/60 px-2 py-0.5 rounded mt-1.5 inline-block border border-cyan-800/40">
                                Output: {task.outputSummary}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <span className={`text-[9px] font-mono uppercase px-2 py-0.5 rounded font-semibold ${
                            task.assignedAgent === 'frontend'
                              ? 'bg-cyan-950 text-cyan-400 border border-cyan-800'
                              : task.assignedAgent === 'backend'
                              ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                              : task.assignedAgent === 'testing'
                              ? 'bg-purple-950 text-purple-400 border border-purple-800'
                              : 'bg-blue-950 text-blue-400 border border-blue-800'
                          }`}>
                            {task.assignedAgent} agent
                          </span>
                          <span className="text-[9px] font-mono text-slate-500 uppercase">
                            Priority: {task.priority}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>
          ) : (
            <div className="p-12 text-center bg-[#0a0f1d] border border-slate-800 rounded-2xl text-slate-500">
              <FolderGit2 className="w-10 h-10 text-slate-700 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-400">Select a project to inspect</p>
              <p className="text-xs text-slate-500 mt-1">
                Choose a project from the left or create a new software intake.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Modal: Create Software Project */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0b101f] border border-slate-800 rounded-2xl w-full max-w-xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-cyan-400" />
                <span>Create Software Project Intake</span>
              </h3>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="text-slate-400 hover:text-white text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-300 block mb-1">Project Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. CloudScale Distributed Telemetry Gateway"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-300 block mb-1">Client Company *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Meridian Financial Tech"
                    value={newClientCompany}
                    onChange={(e) => setNewClientCompany(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-300 block mb-1">Client Contact Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. j.meridian@meridian.com"
                    value={newClientEmail}
                    onChange={(e) => setNewClientEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-300 block mb-1">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as ProjectCategory)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-300 block mb-1">Timeline</label>
                  <input
                    type="text"
                    value={newTimeline}
                    onChange={(e) => setNewTimeline(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-semibold text-slate-300 block">Budget Tier</label>
                    <button
                      type="button"
                      onClick={() => setShowCostCalculator(true)}
                      className="text-[10px] font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-semibold transition-colors"
                      title="Open AI Cost Calculator"
                    >
                      <Calculator className="w-3 h-3" />
                      <span>AI Calculator</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={newBudget}
                    onChange={(e) => setNewBudget(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              {createdCostEstimate && (
                <div className="p-3 rounded-xl bg-cyan-950/40 border border-cyan-800/60 flex items-center justify-between text-xs text-cyan-200">
                  <div className="flex items-center gap-2">
                    <Calculator className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span>Calculated Scope: <strong>${createdCostEstimate.estimatedMinBudget.toLocaleString()} - ${createdCostEstimate.estimatedMaxBudget.toLocaleString()}</strong> ({createdCostEstimate.complexityLevel} Complexity · Score {createdCostEstimate.complexityScore}/100)</span>
                  </div>
                  <span className="text-[10px] font-mono text-cyan-300 font-bold bg-cyan-950 px-2 py-0.5 rounded border border-cyan-800">
                    Target: ${createdCostEstimate.estimatedTargetBudget.toLocaleString()}
                  </span>
                </div>
              )}

              <div>
                <label className="font-semibold text-slate-300 block mb-1">Executive Summary / Description</label>
                <textarea
                  rows={2}
                  placeholder="Summarize the core software problem and overarching purpose..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 resize-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-300 block mb-1">Project Requirements (1 per line)</label>
                <textarea
                  rows={3}
                  placeholder="e.g.&#10;Sub-450ms p95 latency API gateway&#10;OAuth 2.0 PKCE authentication flow&#10;Accessible dark enterprise dashboard"
                  value={newRequirements}
                  onChange={(e) => setNewRequirements(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 resize-none font-mono text-[11px]"
                />
              </div>

              {/* Checkbox: Auto-run Manager Agent */}
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-cyan-950/40 border border-cyan-800/60 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoRunManagerPlan}
                  onChange={(e) => setAutoRunManagerPlan(e.target.checked)}
                  className="accent-cyan-500 w-4 h-4"
                />
                <span className="text-xs text-cyan-200">
                  <strong>Trigger Manager Agent Decomposition:</strong> Automatically call Gemini AI to generate the architecture PRD and populate initial task lists.
                </span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold flex items-center gap-2 transition-all disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Creating &amp; Decomposing...</span>
                    </>
                  ) : (
                    <span>Register Project Intake</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: AI Cost Calculator for Project Intake */}
      {showCostCalculator && (
        <ProjectCostCalculator
          variant="modal"
          initialTitle={newTitle}
          initialCategory={newCategory}
          initialDescription={newDescription}
          initialRequirements={newRequirements}
          initialTimeline={newTimeline}
          onClose={() => setShowCostCalculator(false)}
          onApplyEstimate={({ budgetTier, timeline, estimate }) => {
            setNewBudget(budgetTier);
            setNewTimeline(timeline);
            setCreatedCostEstimate(estimate);
            setShowCostCalculator(false);
          }}
        />
      )}

      {/* Modal: AI Cost Calculator for Active Project */}
      {activeProjectCostModal && activeProject && (
        <ProjectCostCalculator
          variant="modal"
          projectId={activeProject.id}
          initialTitle={activeProject.title}
          initialCategory={activeProject.category}
          initialDescription={activeProject.description}
          initialRequirements={activeProject.requirements}
          initialTimeline={activeProject.targetTimeline}
          onClose={() => setActiveProjectCostModal(false)}
          onApplyEstimate={() => {
            onRefreshData();
            setActiveProjectCostModal(false);
          }}
        />
      )}

      {/* Modal: Add Task to Active Project */}
      {isAddTaskOpen && activeProject && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0b101f] border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-cyan-400" />
                <span>Add Task to {activeProject.title}</span>
              </h3>
              <button
                onClick={() => setIsAddTaskOpen(false)}
                className="text-slate-400 hover:text-white text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddTaskToActiveProject} className="space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-slate-300 block mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Build Real-Time Fleet Live Map Component"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-300 block mb-1">Assigned Agent</label>
                <select
                  value={taskAgent}
                  onChange={(e) => setTaskAgent(e.target.value as AgentRole)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="frontend">Frontend Agent (UI &amp; Components)</option>
                  <option value="backend">Backend Agent (APIs &amp; Database)</option>
                  <option value="testing">Testing Agent (Automated QA &amp; Regression)</option>
                  <option value="manager">Manager Agent (PRD &amp; Specifications)</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-300 block mb-1">Detailed Technical Specifications</label>
                <textarea
                  rows={3}
                  placeholder="Describe inputs, expected outputs, constraints, or schemas..."
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 resize-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-300 block mb-1">Priority</label>
                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value as SoftwareTask['priority'])}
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
                  onClick={() => setIsAddTaskOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold transition-colors"
                >
                  Add Task to Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal: Edit Project */}
      {editingProject && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0b101f] border border-slate-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-cyan-400" />
                <span>Edit Project Details</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingProject(null)}
                className="text-slate-400 hover:text-white text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEditedProject} className="space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-slate-300 block mb-1">Project Title *</label>
                <input
                  type="text"
                  required
                  value={editingProject.title}
                  onChange={(e) => setEditingProject({ ...editingProject, title: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-300 block mb-1">Client Company</label>
                  <input
                    type="text"
                    required
                    value={editingProject.clientCompany}
                    onChange={(e) => setEditingProject({ ...editingProject, clientCompany: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-300 block mb-1">Client Contact Name</label>
                  <input
                    type="text"
                    value={editingProject.clientName}
                    onChange={(e) => setEditingProject({ ...editingProject, clientName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-300 block mb-1">Client Email</label>
                  <input
                    type="email"
                    required
                    value={editingProject.clientEmail}
                    onChange={(e) => setEditingProject({ ...editingProject, clientEmail: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-300 block mb-1">Category</label>
                  <select
                    value={editingProject.category}
                    onChange={(e) => setEditingProject({ ...editingProject, category: e.target.value as ProjectCategory })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-300 block mb-1">Timeline</label>
                  <input
                    type="text"
                    value={editingProject.targetTimeline}
                    onChange={(e) => setEditingProject({ ...editingProject, targetTimeline: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-300 block mb-1">Budget Tier</label>
                  <input
                    type="text"
                    value={editingProject.budgetTier}
                    onChange={(e) => setEditingProject({ ...editingProject, budgetTier: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-300 block mb-1">Description</label>
                <textarea
                  rows={3}
                  value={editingProject.description}
                  onChange={(e) => setEditingProject({ ...editingProject, description: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-cyan-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingProject(null)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold transition-colors"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
