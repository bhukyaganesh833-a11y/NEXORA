import React, { useState, useEffect } from 'react';
import { 
  Bot, 
  Cpu, 
  Workflow, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  Play, 
  RotateCcw, 
  ShieldCheck, 
  Code2, 
  Database, 
  CheckSquare, 
  Layers, 
  ArrowRight, 
  Send, 
  Sparkles, 
  MessageSquare, 
  CheckCircle, 
  HelpCircle, 
  FileText, 
  ChevronRight, 
  Loader2, 
  X, 
  UserCheck, 
  AlertCircle,
  ExternalLink,
  Plus
} from 'lucide-react';
import { 
  SoftwareProject, 
  SoftwareTask, 
  ManagerProjectAnalysis, 
  PlanApprovalStatus, 
  AgentRole, 
  AgentProfile, 
  AgentExecutionLog,
  ProjectCategory
} from '../../types';
import { StorageService } from '../../services/storage';
import { GeminiService } from '../../services/gemini';

interface ManagerAgentWorkspaceProps {
  projects: SoftwareProject[];
  agents: AgentProfile[];
  logs: AgentExecutionLog[];
  onRefreshData: () => void;
  onNavigateToProjects?: () => void;
  onNavigateToWorkspace?: () => void;
  initialProjectId?: string;
}

export const ManagerAgentWorkspace: React.FC<ManagerAgentWorkspaceProps> = ({
  projects,
  agents,
  logs,
  onRefreshData,
  onNavigateToProjects,
  onNavigateToWorkspace,
  initialProjectId,
}) => {
  // Active Project Selection
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    initialProjectId || projects[0]?.id || ''
  );

  useEffect(() => {
    if (initialProjectId && projects.some((p) => p.id === initialProjectId)) {
      setSelectedProjectId(initialProjectId);
    } else if (!projects.some((p) => p.id === selectedProjectId) && projects[0]?.id) {
      setSelectedProjectId(projects[0].id);
    }
  }, [initialProjectId, projects]);

  const activeProject = projects.find((p) => p.id === selectedProjectId) || projects[0] || null;

  // Active Workspace Sub-Tab
  const [activeTab, setActiveTab] = useState<'analysis' | 'clarifications' | 'tasks' | 'approval' | 'dialogue'>('analysis');

  // Input Panel Form State for New Analysis
  const [isNewAnalysisModalOpen, setIsNewAnalysisModalOpen] = useState(false);
  const [inputProjectName, setInputProjectName] = useState('');
  const [inputCategory, setInputCategory] = useState<ProjectCategory>('Enterprise SaaS');
  const [inputBusinessObjective, setInputBusinessObjective] = useState('');
  const [inputTargetUsers, setInputTargetUsers] = useState('');
  const [inputDescription, setInputDescription] = useState('');
  const [inputRequirements, setInputRequirements] = useState('');
  const [inputTimeline, setInputTimeline] = useState('6-8 Weeks');
  const [inputBudget, setInputBudget] = useState('$45,000 Enterprise');

  // Execution States
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isGeneratingTasks, setIsGeneratingTasks] = useState(false);
  const [isClarifying, setIsClarifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Clarification Answers State (map question ID to answer text)
  const [answersMap, setAnswersMap] = useState<Record<string, string>>({});

  // Manager Interactive Chat State
  const [chatInput, setChatInput] = useState('');
  const [isChatSending, setIsChatSending] = useState(false);

  // Approval Form State
  const [approverName, setApproverName] = useState('Senior Enterprise Architect');
  const [approvalNotes, setApprovalNotes] = useState('Architecture specifications, database schemas, and task decomposition approved for autonomous execution.');

  // Quick Prompt Templates
  const sampleTemplates = [
    {
      title: 'B2B Multi-Tenant SaaS with Stripe & Audits',
      category: 'Enterprise SaaS' as ProjectCategory,
      objective: 'Provide multi-tenant fleet billing and telemetry with tenant-isolated database schemas.',
      users: 'Fleet dispatchers, accounting teams, logistics managers',
      desc: 'High-concurrency platform managing vehicle dispatch, carrier settlements, and automated invoice PDF generation.',
      reqs: 'Multi-tenant database isolation\nStripe recurring billing webhooks\nReal-time vehicle GPS WebSocket telemetry\nSOC-2 Type II audit logging'
    },
    {
      title: 'AI Telehealth Clinical Assistant with HIPAA',
      category: 'Healthcare & AI' as any,
      objective: 'Secure clinician notes synthesis and real-time patient triage assistance.',
      users: 'Physicians, triage nurses, clinical administrators',
      desc: 'End-to-end encrypted medical consultation platform with automatic transcription and clinical summary generation.',
      reqs: 'HIPAA compliant AES-256 data encryption at rest\nOAuth 2.0 with hospital Epic/Cerner EHR integration\nReal-time clinician audio note synthesis\nStrict audit logging of all patient record views'
    },
    {
      title: 'Real-Time Collaborative Code & Canvas Engine',
      category: 'Web Application' as ProjectCategory,
      objective: 'Allow remote distributed engineering teams to design architectures and write code concurrently.',
      users: 'Software architects, developers, DevOps leads',
      desc: 'Multiplayer reactive canvas with operational transformation and sandboxed code execution runtime.',
      reqs: 'Sub-50ms peer-to-peer or WebSocket multi-user sync\nMonaco editor code execution sandbox\nRole-based organization spaces\nExport to GitHub repositories'
    }
  ];

  const handleApplyTemplate = (tpl: typeof sampleTemplates[0]) => {
    setInputProjectName(tpl.title);
    setInputCategory(tpl.category);
    setInputBusinessObjective(tpl.objective);
    setInputTargetUsers(tpl.users);
    setInputDescription(tpl.desc);
    setInputRequirements(tpl.reqs);
  };

  // Run Deep Analysis via Gemini
  const handleRunAnalysis = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputProjectName.trim()) return;

    setIsAnalyzing(true);
    setErrorMsg(null);
    try {
      const result = await GeminiService.analyzeProjectWithManager({
        projectName: inputProjectName.trim(),
        projectDescription: inputDescription.trim(),
        businessObjective: inputBusinessObjective.trim(),
        targetUsers: inputTargetUsers.trim(),
        category: inputCategory,
        rawRequirements: inputRequirements.split('\n').filter(r => r.trim().length > 0),
        targetTimeline: inputTimeline,
        budgetTier: inputBudget
      });

      if (result.success && result.analysis) {
        // If updating active project or creating a new project
        let targetProjId = selectedProjectId;

        if (!activeProject || isNewAnalysisModalOpen) {
          const newProject = StorageService.addSoftwareProject({
            title: inputProjectName.trim(),
            clientName: 'Enterprise Client',
            clientCompany: 'Apex Global Technologies',
            clientEmail: 'lead@apextech.io',
            category: inputCategory,
            description: inputDescription.trim() || 'Software development project analyzed by NEXORA Manager Agent.',
            requirements: inputRequirements.split('\n').filter(r => r.trim().length > 0),
            targetTimeline: inputTimeline,
            budgetTier: inputBudget,
            status: 'planning',
            assignedAgents: ['manager', 'frontend', 'backend', 'testing'],
            tasks: [],
            feedbacks: [],
            planApprovalStatus: 'draft',
            managerAnalysis: result.analysis,
            architecturePlan: {
              overview: result.analysis.businessObjective,
              techStack: result.analysis.techRecommendations.map(t => `${t.category}: ${t.recommendation}`),
              frontendSpecs: result.analysis.frontendRequirements,
              backendSpecs: result.analysis.backendRequirements,
              testingStrategy: result.analysis.securityRequirements,
              milestones: [
                'Milestone 1: Architectural Blueprint & Sign-off',
                'Milestone 2: Schema & Core Gateway Implementation',
                'Milestone 3: Frontend Client Integration & UX Polish',
                'Milestone 4: Automated Testing & Production Shipped'
              ]
            }
          });
          targetProjId = newProject.id;
          setSelectedProjectId(targetProjId);
        } else {
          StorageService.saveManagerAnalysis(selectedProjectId, result.analysis);
        }

        setIsNewAnalysisModalOpen(false);
        setActiveTab('analysis');
        onRefreshData();
      } else {
        setErrorMsg('Manager analysis returned an empty response. Please refine your requirements.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to run Manager Agent analysis.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Run Task Generation for Frontend, Backend, Testing agents
  const handleGenerateTasks = async () => {
    if (!activeProject || !activeProject.managerAnalysis) return;

    setIsGeneratingTasks(true);
    setErrorMsg(null);
    try {
      const result = await GeminiService.generateStructuredTasks({
        projectName: activeProject.title,
        analysis: activeProject.managerAnalysis,
        targetTimeline: activeProject.targetTimeline
      });

      if (result.success && result.tasks) {
        StorageService.setProjectTasks(activeProject.id, result.tasks);
        setActiveTab('tasks');
        onRefreshData();
      } else {
        setErrorMsg('Task generation did not return structured tasks.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to generate structured agent tasks.');
    } finally {
      setIsGeneratingTasks(false);
    }
  };

  // Submit Answer to a Clarification Question
  const handleAnswerQuestion = async (qId: string) => {
    const answer = answersMap[qId];
    if (!activeProject || !answer || !answer.trim()) return;

    setIsClarifying(true);
    setErrorMsg(null);
    try {
      StorageService.answerClarificationQuestion(activeProject.id, qId, answer.trim());
      
      // Update analysis dynamically using Gemini
      if (activeProject.managerAnalysis) {
        const updateResult = await GeminiService.clarifyProjectRequirements({
          projectName: activeProject.title,
          currentAnalysis: activeProject.managerAnalysis,
          answeredQuestions: [{ question: qId, answer: answer.trim() }]
        });

        if (updateResult.success && updateResult.updatedAnalysis) {
          StorageService.saveManagerAnalysis(activeProject.id, updateResult.updatedAnalysis);
        }
      }

      onRefreshData();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Clarification saved locally, but live AI recalibration failed.');
    } finally {
      setIsClarifying(false);
    }
  };

  // Handle Plan Approval Workflow
  const handleApprovePlan = () => {
    if (!activeProject) return;

    StorageService.updateProjectPlanApproval(
      activeProject.id,
      'approved',
      approverName.trim() || 'Authorized Enterprise Architect',
      approvalNotes.trim()
    );

    setActiveTab('tasks');
    onRefreshData();
  };

  const handleRejectPlan = () => {
    if (!activeProject) return;

    StorageService.updateProjectPlanApproval(
      activeProject.id,
      'rejected',
      approverName.trim() || 'Authorized Enterprise Architect',
      'Plan rejected for architectural revision.'
    );

    onRefreshData();
  };

  // Handle Manager Agent Chat Message
  const handleSendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !activeProject) return;

    const userText = chatInput.trim();
    setChatInput('');
    setIsChatSending(true);

    // Save user message to storage
    StorageService.addManagerDialogueMessage(activeProject.id, 'client', userText);
    onRefreshData();

    try {
      const reply = await GeminiService.chatWithManagerAgent({
        message: userText,
        projectContext: {
          projectName: activeProject.title,
          category: activeProject.category,
          analysis: activeProject.managerAnalysis,
          tasksCount: activeProject.tasks?.length || 0,
          approvalStatus: activeProject.planApprovalStatus
        }
      });

      // Save manager reply to storage
      StorageService.addManagerDialogueMessage(activeProject.id, 'manager', reply);
      onRefreshData();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to get Manager Agent response.');
    } finally {
      setIsChatSending(false);
    }
  };

  // Compute metrics for active project
  const currentAnalysis = activeProject?.managerAnalysis;
  const projectTasks = activeProject?.tasks || [];
  const approvalStatus: PlanApprovalStatus = activeProject?.planApprovalStatus || 'draft';

  const pendingApprovalTasksCount = projectTasks.filter(t => t.status === 'pending_approval').length;
  const dispatchedTasksCount = projectTasks.filter(t => t.status !== 'pending_approval').length;
  const completedTasksCount = projectTasks.filter(t => t.status === 'completed').length;

  const frontendTasks = projectTasks.filter(t => t.assignedAgent === 'frontend');
  const backendTasks = projectTasks.filter(t => t.assignedAgent === 'backend');
  const testingTasks = projectTasks.filter(t => t.assignedAgent === 'testing');

  // Logs for manager agent
  const managerLogs = logs.filter(l => l.agentId === 'manager');

  const getPriorityBadgeClass = (priority: SoftwareTask['priority']) => {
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

  const getComplexityBadgeClass = (complexity?: string) => {
    switch (complexity) {
      case 'very_high':
        return 'bg-purple-500/20 text-purple-300 border-purple-500/40';
      case 'high':
        return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
      case 'medium':
        return 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40';
      case 'low':
      default:
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Agent Identity Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-950 via-slate-900 to-[#080d1a] p-6 border border-blue-500/30 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-500 text-white flex items-center justify-center shadow-lg shadow-blue-500/30 font-bold shrink-0">
              <Workflow className="w-7 h-7 text-white animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-300 border border-blue-500/40">
                  <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                  NEXORA Manager Agent
                </span>
                <span className="text-xs font-mono text-emerald-400 px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-800/60">
                  Gemini Interactions API
                </span>
                <span className="text-xs text-slate-400 hidden sm:inline">
                  Lead Architecture &amp; Task Orchestrator
                </span>
              </div>
              <h1 className="text-2xl font-bold text-white tracking-tight">
                Manager Agent Workspace
              </h1>
              <p className="text-xs text-slate-300 max-w-2xl mt-1">
                Understands natural-language requirements, performs multi-dimensional technical analysis, asks clarification questions, recommends tech stacks, and decomposes projects into discrete, verifiable agent tasks.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={() => setIsNewAnalysisModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-cyan-500/20 transition-all"
            >
              <Plus className="w-4 h-4" />
              New Intake &amp; Analysis
            </button>

            {activeProject && (
              <button
                onClick={() => {
                  if (activeProject) {
                    setInputProjectName(activeProject.title);
                    setInputCategory(activeProject.category);
                    setInputDescription(activeProject.description);
                    setInputRequirements((activeProject.requirements || []).join('\n'));
                    setIsNewAnalysisModalOpen(true);
                  }
                }}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium flex items-center gap-1.5 transition-all"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Re-Analyze Active
              </button>
            )}
          </div>
        </div>

        {/* Project Selector Bar */}
        <div className="mt-6 pt-4 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-400">Active Software Project:</span>
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded-lg text-xs text-white px-3 py-1.5 focus:outline-none focus:border-cyan-500 font-medium max-w-xs sm:max-w-md truncate"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.isDemo ? '[DEMO] ' : ''}{p.title} ({p.status})
                </option>
              ))}
            </select>
          </div>

          {/* Plan Approval Status Indicator */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">Plan Approval:</span>
            <span className={`px-2.5 py-0.5 rounded-full font-bold uppercase text-[11px] border ${
              approvalStatus === 'approved'
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : approvalStatus === 'under_review'
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                : approvalStatus === 'rejected'
                ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                : 'bg-slate-800 text-slate-300 border-slate-700'
            }`}>
              {approvalStatus.replace('_', ' ')}
            </span>
          </div>
        </div>
      </div>

      {/* 5-Stage Approval & Development Lifecycle Flow */}
      <div className="bg-[#090e1c] border border-slate-800 rounded-xl p-4">
        <div className="text-[11px] font-mono uppercase text-slate-400 tracking-wider mb-2 font-semibold flex items-center justify-between">
          <span>Manager Agent Orchestration Lifecycle</span>
          <span className="text-cyan-400 font-normal">Strict 5-Stage Governance Gate</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-center text-xs">
          <div className={`p-2.5 rounded-lg border flex flex-col items-center justify-center transition-all ${
            activeProject ? 'bg-blue-500/10 border-blue-500/40 text-blue-300 font-semibold' : 'bg-slate-900 border-slate-800 text-slate-500'
          }`}>
            <span className="text-[10px] font-mono text-blue-400">01. INTAKE</span>
            <span className="truncate">Natural Request</span>
          </div>

          <div className={`p-2.5 rounded-lg border flex flex-col items-center justify-center transition-all ${
            currentAnalysis ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-300 font-semibold' : 'bg-slate-900 border-slate-800 text-slate-500'
          }`}>
            <span className="text-[10px] font-mono text-cyan-400">02. ANALYSIS</span>
            <span className="truncate">12 Dimensions</span>
          </div>

          <div className={`p-2.5 rounded-lg border flex flex-col items-center justify-center transition-all ${
            currentAnalysis?.clarificationQuestions?.length ? 'bg-purple-500/10 border-purple-500/40 text-purple-300 font-semibold' : 'bg-slate-900 border-slate-800 text-slate-500'
          }`}>
            <span className="text-[10px] font-mono text-purple-400">03. CLARIFY</span>
            <span className="truncate">Missing Info Q&amp;A</span>
          </div>

          <div className={`p-2.5 rounded-lg border flex flex-col items-center justify-center transition-all ${
            approvalStatus === 'approved'
              ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 font-bold'
              : approvalStatus === 'under_review'
              ? 'bg-amber-500/10 border-amber-500/40 text-amber-300 font-semibold'
              : 'bg-slate-900 border-slate-800 text-slate-500'
          }`}>
            <span className="text-[10px] font-mono text-amber-400">04. APPROVAL</span>
            <span className="truncate">Admin/Client Sign-off</span>
          </div>

          <div className={`p-2.5 rounded-lg border flex flex-col items-center justify-center transition-all ${
            approvalStatus === 'approved' && dispatchedTasksCount > 0
              ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 font-bold'
              : 'bg-slate-900 border-slate-800 text-slate-500'
          }`}>
            <span className="text-[10px] font-mono text-emerald-400">05. DISPATCH</span>
            <span className="truncate">Agent Execution</span>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-950/70 border border-rose-500/40 text-xs text-rose-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-rose-300 hover:text-white font-semibold shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Workspace Navigation Tabs */}
      <div className="bg-[#090e1c] border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 overflow-x-auto gap-2">
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setActiveTab('analysis')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
                activeTab === 'analysis'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              12-Dimension AI Analysis
            </button>

            <button
              onClick={() => setActiveTab('clarifications')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all relative ${
                activeTab === 'clarifications'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              Clarification Q&amp;A
              {currentAnalysis?.clarificationQuestions?.filter(q => !q.answer).length ? (
                <span className="w-4 h-4 rounded-full bg-amber-500 text-black font-bold text-[9px] flex items-center justify-center ml-1">
                  {currentAnalysis.clarificationQuestions.filter(q => !q.answer).length}
                </span>
              ) : null}
            </button>

            <button
              onClick={() => setActiveTab('tasks')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
                activeTab === 'tasks'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Task Decomposition ({projectTasks.length})
            </button>

            <button
              onClick={() => setActiveTab('approval')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
                activeTab === 'approval'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              Plan Review &amp; Approval
            </button>

            <button
              onClick={() => setActiveTab('dialogue')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
                activeTab === 'dialogue'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Agent Dialogue &amp; Logs
            </button>
          </div>

          {/* Quick Task Generation button if analysis exists */}
          {currentAnalysis && projectTasks.length === 0 && (
            <button
              onClick={handleGenerateTasks}
              disabled={isGeneratingTasks}
              className="px-3 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-all shadow-sm"
            >
              {isGeneratingTasks ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>Decompose into Agent Tasks</span>
            </button>
          )}
        </div>

        {/* TAB 1: 12-DIMENSION AI ANALYSIS & ARCHITECTURE */}
        {activeTab === 'analysis' && (
          <div className="p-6 space-y-6">
            {!currentAnalysis ? (
              <div className="py-12 text-center text-slate-400 space-y-4">
                <Workflow className="w-12 h-12 mx-auto text-slate-600" />
                <div>
                  <h3 className="text-base font-semibold text-white">No Analysis Blueprint Found</h3>
                  <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                    The Manager Agent has not analyzed this project yet. Click below to run a full multi-dimensional requirements analysis using Gemini.
                  </p>
                </div>
                <button
                  onClick={() => setIsNewAnalysisModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md inline-flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  Initiate Project Analysis
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Executive Summary Card */}
                <div className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                    <div>
                      <span className="text-[11px] font-mono text-cyan-400 uppercase font-semibold">
                        Identified Architecture Classification
                      </span>
                      <h2 className="text-lg font-bold text-white mt-0.5">
                        {currentAnalysis.identifiedProjectType}
                      </h2>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span>Timeline: <strong className="text-slate-200">{currentAnalysis.estimatedDuration}</strong></span>
                      <span>•</span>
                      <span>Analyzed: <strong className="text-slate-200">{new Date(currentAnalysis.generatedAt).toLocaleDateString()}</strong></span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div>
                      <span className="text-slate-400 font-medium">Business Objective:</span>
                      <p className="text-slate-200 mt-0.5 font-normal leading-relaxed">{currentAnalysis.businessObjective}</p>
                    </div>
                    <div>
                      <span className="text-slate-400 font-medium">Target Users &amp; Personas:</span>
                      <p className="text-slate-200 mt-0.5 font-normal leading-relaxed">{currentAnalysis.targetUsers}</p>
                    </div>
                  </div>
                </div>

                {/* 8 Technical Dimensions Grid */}
                <div>
                  <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold mb-3">
                    Engineered System Specifications
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Frontend */}
                    <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1.5">
                      <div className="flex items-center gap-2 text-cyan-400 text-xs font-semibold">
                        <Code2 className="w-4 h-4" />
                        <span>Frontend Client Architecture</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {currentAnalysis.frontendRequirements}
                      </p>
                    </div>

                    {/* Backend */}
                    <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1.5">
                      <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold">
                        <Database className="w-4 h-4" />
                        <span>API Gateway &amp; Backend Logic</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {currentAnalysis.backendRequirements}
                      </p>
                    </div>

                    {/* Database */}
                    <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1.5">
                      <div className="flex items-center gap-2 text-blue-400 text-xs font-semibold">
                        <Layers className="w-4 h-4" />
                        <span>Relational &amp; Vector Data Tier</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {currentAnalysis.databaseRequirements}
                      </p>
                    </div>

                    {/* Authentication */}
                    <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1.5">
                      <div className="flex items-center gap-2 text-amber-400 text-xs font-semibold">
                        <ShieldCheck className="w-4 h-4" />
                        <span>Authentication &amp; RBAC Security</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {currentAnalysis.authRequirements}
                      </p>
                    </div>

                    {/* Third-Party Integrations */}
                    <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                      <div className="flex items-center gap-2 text-purple-400 text-xs font-semibold">
                        <Cpu className="w-4 h-4" />
                        <span>Third-Party APIs &amp; Integrations</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {currentAnalysis.thirdPartyIntegrations.map((api, i) => (
                          <span key={i} className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200 text-[11px]">
                            {api}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Security & SOC-2 */}
                    <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1.5">
                      <div className="flex items-center gap-2 text-rose-400 text-xs font-semibold">
                        <ShieldCheck className="w-4 h-4" />
                        <span>Security &amp; Hardening Requirements</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {currentAnalysis.securityRequirements}
                      </p>
                    </div>

                    {/* Deployment & Cloud */}
                    <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1.5 md:col-span-2">
                      <div className="flex items-center gap-2 text-teal-400 text-xs font-semibold">
                        <Workflow className="w-4 h-4" />
                        <span>Deployment &amp; Infrastructure Runtime</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {currentAnalysis.deploymentRequirements}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Technology Recommendations Table */}
                <div>
                  <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold mb-3">
                    Manager Agent Recommended Technology Stack
                  </h3>
                  <div className="rounded-xl border border-slate-800 overflow-hidden divide-y divide-slate-800/80">
                    {currentAnalysis.techRecommendations.map((rec, i) => (
                      <div key={i} className="p-3 bg-slate-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                        <div className="sm:w-1/4 font-semibold text-white">{rec.category}</div>
                        <div className="sm:w-1/3 font-mono text-cyan-300 bg-slate-950 px-2 py-1 rounded border border-slate-800">
                          {rec.recommendation}
                        </div>
                        <div className="sm:w-5/12 text-slate-400">{rec.rationale}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Risk Assessment */}
                {currentAnalysis.riskAssessment?.length > 0 && (
                  <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-2">
                    <h4 className="text-xs font-semibold text-amber-300 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-400" />
                      Identified Technical Risks &amp; Mitigation Strategy
                    </h4>
                    <ul className="list-disc list-inside text-xs text-slate-300 space-y-1">
                      {currentAnalysis.riskAssessment.map((risk, i) => (
                        <li key={i}>{risk}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: CLARIFICATION Q&A & MISSING INFO */}
        {activeTab === 'clarifications' && (
          <div className="p-6 space-y-6">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-purple-400" />
                Missing Requirement Detection &amp; Clarification
              </h3>
              <p className="text-xs text-slate-300 mt-1 max-w-2xl">
                The Manager Agent detects gaps in initial briefs and formulates targeted questions. Submitting answers recalibrates the technical PRD and task dependencies.
              </p>
            </div>

            {/* Missing Information Items */}
            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
              <h4 className="text-xs font-semibold text-slate-200 uppercase font-mono tracking-wider">
                Unstated or Ambiguous Constraints Identified
              </h4>
              {currentAnalysis?.missingInformation?.length ? (
                <ul className="space-y-2 text-xs">
                  {currentAnalysis.missingInformation.map((missing, i) => (
                    <li key={i} className="flex items-start gap-2 text-slate-300">
                      <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <span>{missing}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex items-center gap-2 text-emerald-400 text-xs">
                  <CheckCircle className="w-4 h-4" />
                  <span>All core engineering constraints have been clarified.</span>
                </div>
              )}
            </div>

            {/* Clarification Questions List */}
            <div className="space-y-4">
              <h4 className="text-xs font-semibold text-slate-200 uppercase font-mono tracking-wider">
                Clarification Questions Formulated by Manager Agent
              </h4>

              {(!currentAnalysis?.clarificationQuestions || currentAnalysis.clarificationQuestions.length === 0) ? (
                <div className="py-8 text-center text-slate-500 text-xs">
                  No clarification questions currently pending for this project.
                </div>
              ) : (
                currentAnalysis.clarificationQuestions.map((q) => {
                  const isAnswered = Boolean(q.answer);
                  return (
                    <div
                      key={q.id}
                      className={`p-4 rounded-xl border transition-all space-y-3 ${
                        isAnswered
                          ? 'bg-slate-900/40 border-slate-800'
                          : 'bg-purple-950/20 border-purple-500/30'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <span className="text-[10px] font-mono text-purple-400 uppercase font-bold">
                            Question {q.id}
                          </span>
                          <h4 className="text-sm font-semibold text-white">{q.question}</h4>
                          {q.context && (
                            <p className="text-[11px] text-slate-400">Context: {q.context}</p>
                          )}
                        </div>

                        {isAnswered && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold border border-emerald-500/30">
                            <CheckCircle2 className="w-3 h-3" />
                            Resolved
                          </span>
                        )}
                      </div>

                      {isAnswered ? (
                        <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200">
                          <span className="text-slate-500 text-[10px] uppercase font-semibold block mb-0.5">
                            Client Answer Provided:
                          </span>
                          <p>{q.answer}</p>
                          {q.answeredAt && (
                            <span className="text-[10px] text-slate-500 mt-1 block">
                              Recorded: {new Date(q.answeredAt).toLocaleString()}
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <textarea
                            rows={2}
                            placeholder="Provide your clarification answer here..."
                            value={answersMap[q.id] || ''}
                            onChange={(e) => setAnswersMap({ ...answersMap, [q.id]: e.target.value })}
                            className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                          />
                          <button
                            onClick={() => handleAnswerQuestion(q.id)}
                            disabled={isClarifying || !answersMap[q.id]?.trim()}
                            className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all"
                          >
                            {isClarifying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                            <span>Submit Answer &amp; Calibrate Blueprint</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 3: TASK DECOMPOSITION BOARD (Frontend, Backend, Testing) */}
        {activeTab === 'tasks' && (
          <div className="p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Layers className="w-5 h-5 text-cyan-400" />
                  Multi-Agent Task Decomposition &amp; Assignment
                </h3>
                <p className="text-xs text-slate-300 mt-1">
                  Tasks broken down by complexity, dependencies, and expected acceptance criteria for specialized agents.
                </p>
              </div>

              <button
                onClick={handleGenerateTasks}
                disabled={isGeneratingTasks}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-cyan-500/20 transition-all shrink-0"
              >
                {isGeneratingTasks ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>{projectTasks.length > 0 ? 'Regenerate Task Matrix' : 'Generate Tasks with Gemini'}</span>
              </button>
            </div>

            {/* Approval Gate Notification */}
            {approvalStatus !== 'approved' && projectTasks.length > 0 && (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-amber-300">
                      Approval Gate Active: Tasks Awaiting Formal Sign-Off
                    </h4>
                    <p className="text-[11px] text-slate-300 mt-0.5">
                      All {projectTasks.length} tasks are currently held in <strong className="text-amber-200 uppercase">pending_approval</strong>. Autonomous agents will not execute until the plan is approved by an authorized client or administrator.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setActiveTab('approval')}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold shrink-0 transition-colors"
                >
                  Review &amp; Approve Plan
                </button>
              </div>
            )}

            {projectTasks.length === 0 ? (
              <div className="py-12 text-center text-slate-400 space-y-4">
                <Layers className="w-12 h-12 mx-auto text-slate-600" />
                <p className="text-sm">No development tasks have been decomposed yet.</p>
                <button
                  onClick={handleGenerateTasks}
                  disabled={isGeneratingTasks}
                  className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-md inline-flex items-center gap-2"
                >
                  {isGeneratingTasks ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  <span>Decompose Tasks Now</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* 1. FRONTEND AGENT COLUMN */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-cyan-500/30">
                    <div className="flex items-center gap-2">
                      <Code2 className="w-4 h-4 text-cyan-400" />
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                        Frontend Agent Queue ({frontendTasks.length})
                      </h4>
                    </div>
                    <span className="text-[10px] text-cyan-400 font-mono">React 19 / UI</span>
                  </div>

                  <div className="space-y-3">
                    {frontendTasks.map((t) => (
                      <div
                        key={t.id}
                        className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-cyan-500/40 transition-all space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-mono font-bold text-cyan-400 bg-cyan-950 px-1.5 py-0.5 rounded border border-cyan-800">
                            {t.id}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className={`px-1.5 py-0.2 rounded text-[10px] font-semibold border uppercase ${getPriorityBadgeClass(t.priority)}`}>
                              {t.priority}
                            </span>
                            <span className={`px-1.5 py-0.2 rounded text-[10px] font-medium border uppercase ${getComplexityBadgeClass(t.estimatedComplexity)}`}>
                              {t.estimatedComplexity || 'med'}
                            </span>
                          </div>
                        </div>

                        <h5 className="text-xs font-semibold text-white">{t.title}</h5>
                        <p className="text-[11px] text-slate-300 line-clamp-2">{t.description}</p>

                        {/* Dependencies */}
                        {t.dependencies && t.dependencies.length > 0 && (
                          <div className="flex items-center gap-1 text-[10px] text-slate-400 flex-wrap">
                            <span>Requires:</span>
                            {t.dependencies.map((dep, idx) => (
                              <span key={idx} className="bg-slate-900 text-slate-300 px-1.5 py-0.2 rounded border border-slate-700">
                                {dep}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Acceptance Criteria */}
                        {t.acceptanceCriteria && t.acceptanceCriteria.length > 0 && (
                          <div className="pt-2 border-t border-slate-900 space-y-1">
                            <span className="text-[10px] font-semibold text-slate-400 uppercase">Acceptance:</span>
                            <ul className="text-[10px] text-slate-300 space-y-0.5">
                              {t.acceptanceCriteria.map((crit, idx) => (
                                <li key={idx} className="flex items-start gap-1">
                                  <span className="text-cyan-400">•</span>
                                  <span>{crit}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Status */}
                        <div className="pt-2 border-t border-slate-900 flex items-center justify-between text-[11px]">
                          <span className="text-slate-500">Status:</span>
                          <span className={`font-semibold uppercase text-[10px] px-2 py-0.5 rounded ${
                            t.status === 'pending_approval' ? 'bg-amber-500/10 text-amber-300' : 'bg-emerald-500/10 text-emerald-300'
                          }`}>
                            {t.status.replace('_', ' ')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. BACKEND AGENT COLUMN */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-emerald-500/30">
                    <div className="flex items-center gap-2">
                      <Database className="w-4 h-4 text-emerald-400" />
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                        Backend Agent Queue ({backendTasks.length})
                      </h4>
                    </div>
                    <span className="text-[10px] text-emerald-400 font-mono">APIs / SQL</span>
                  </div>

                  <div className="space-y-3">
                    {backendTasks.map((t) => (
                      <div
                        key={t.id}
                        className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-emerald-500/40 transition-all space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-950 px-1.5 py-0.5 rounded border border-emerald-800">
                            {t.id}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className={`px-1.5 py-0.2 rounded text-[10px] font-semibold border uppercase ${getPriorityBadgeClass(t.priority)}`}>
                              {t.priority}
                            </span>
                            <span className={`px-1.5 py-0.2 rounded text-[10px] font-medium border uppercase ${getComplexityBadgeClass(t.estimatedComplexity)}`}>
                              {t.estimatedComplexity || 'med'}
                            </span>
                          </div>
                        </div>

                        <h5 className="text-xs font-semibold text-white">{t.title}</h5>
                        <p className="text-[11px] text-slate-300 line-clamp-2">{t.description}</p>

                        {/* Dependencies */}
                        {t.dependencies && t.dependencies.length > 0 && (
                          <div className="flex items-center gap-1 text-[10px] text-slate-400 flex-wrap">
                            <span>Requires:</span>
                            {t.dependencies.map((dep, idx) => (
                              <span key={idx} className="bg-slate-900 text-slate-300 px-1.5 py-0.2 rounded border border-slate-700">
                                {dep}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Acceptance Criteria */}
                        {t.acceptanceCriteria && t.acceptanceCriteria.length > 0 && (
                          <div className="pt-2 border-t border-slate-900 space-y-1">
                            <span className="text-[10px] font-semibold text-slate-400 uppercase">Acceptance:</span>
                            <ul className="text-[10px] text-slate-300 space-y-0.5">
                              {t.acceptanceCriteria.map((crit, idx) => (
                                <li key={idx} className="flex items-start gap-1">
                                  <span className="text-emerald-400">•</span>
                                  <span>{crit}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Status */}
                        <div className="pt-2 border-t border-slate-900 flex items-center justify-between text-[11px]">
                          <span className="text-slate-500">Status:</span>
                          <span className={`font-semibold uppercase text-[10px] px-2 py-0.5 rounded ${
                            t.status === 'pending_approval' ? 'bg-amber-500/10 text-amber-300' : 'bg-emerald-500/10 text-emerald-300'
                          }`}>
                            {t.status.replace('_', ' ')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 3. TESTING AGENT COLUMN */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-purple-500/30">
                    <div className="flex items-center gap-2">
                      <CheckSquare className="w-4 h-4 text-purple-400" />
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                        Testing Agent Queue ({testingTasks.length})
                      </h4>
                    </div>
                    <span className="text-[10px] text-purple-400 font-mono">QA / Audit</span>
                  </div>

                  <div className="space-y-3">
                    {testingTasks.map((t) => (
                      <div
                        key={t.id}
                        className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-purple-500/40 transition-all space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-mono font-bold text-purple-400 bg-purple-950 px-1.5 py-0.5 rounded border border-purple-800">
                            {t.id}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className={`px-1.5 py-0.2 rounded text-[10px] font-semibold border uppercase ${getPriorityBadgeClass(t.priority)}`}>
                              {t.priority}
                            </span>
                            <span className={`px-1.5 py-0.2 rounded text-[10px] font-medium border uppercase ${getComplexityBadgeClass(t.estimatedComplexity)}`}>
                              {t.estimatedComplexity || 'med'}
                            </span>
                          </div>
                        </div>

                        <h5 className="text-xs font-semibold text-white">{t.title}</h5>
                        <p className="text-[11px] text-slate-300 line-clamp-2">{t.description}</p>

                        {/* Dependencies */}
                        {t.dependencies && t.dependencies.length > 0 && (
                          <div className="flex items-center gap-1 text-[10px] text-slate-400 flex-wrap">
                            <span>Requires:</span>
                            {t.dependencies.map((dep, idx) => (
                              <span key={idx} className="bg-slate-900 text-slate-300 px-1.5 py-0.2 rounded border border-slate-700">
                                {dep}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Acceptance Criteria */}
                        {t.acceptanceCriteria && t.acceptanceCriteria.length > 0 && (
                          <div className="pt-2 border-t border-slate-900 space-y-1">
                            <span className="text-[10px] font-semibold text-slate-400 uppercase">Acceptance:</span>
                            <ul className="text-[10px] text-slate-300 space-y-0.5">
                              {t.acceptanceCriteria.map((crit, idx) => (
                                <li key={idx} className="flex items-start gap-1">
                                  <span className="text-purple-400">•</span>
                                  <span>{crit}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Status */}
                        <div className="pt-2 border-t border-slate-900 flex items-center justify-between text-[11px]">
                          <span className="text-slate-500">Status:</span>
                          <span className={`font-semibold uppercase text-[10px] px-2 py-0.5 rounded ${
                            t.status === 'pending_approval' ? 'bg-amber-500/10 text-amber-300' : 'bg-emerald-500/10 text-emerald-300'
                          }`}>
                            {t.status.replace('_', ' ')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: FORMAL PLAN REVIEW & APPROVAL WORKFLOW */}
        {activeTab === 'approval' && (
          <div className="p-6 space-y-6">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-emerald-400" />
                Formal Architecture Review &amp; Approval Governance
              </h3>
              <p className="text-xs text-slate-300 mt-1 max-w-2xl">
                Strict governance requirement: Tasks cannot be dispatched to autonomous agents without client or authorized administrator sign-off.
              </p>
            </div>

            {/* Current Status Box */}
            <div className={`p-5 rounded-2xl border ${
              approvalStatus === 'approved'
                ? 'bg-emerald-500/10 border-emerald-500/30'
                : 'bg-amber-500/10 border-amber-500/30'
            }`}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  {approvalStatus === 'approved' ? (
                    <CheckCircle className="w-6 h-6 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-6 h-6 text-amber-400 shrink-0" />
                  )}
                  <div>
                    <h4 className="text-sm font-bold text-white">
                      {approvalStatus === 'approved'
                        ? 'Architecture Plan Approved & Dispatched'
                        : 'Plan Review Pending Formal Approval'}
                    </h4>
                    <p className="text-xs text-slate-300 mt-1">
                      {approvalStatus === 'approved'
                        ? `Approved by ${activeProject?.approvedBy || 'Authorized Lead'} on ${new Date(activeProject?.approvedAt || Date.now()).toLocaleDateString()}. Development tasks have been unlocked for autonomous execution.`
                        : 'Review the technical specifications, risk assessment, and decomposed tasks before approving.'}
                    </p>
                    {activeProject?.approvalNotes && (
                      <p className="text-xs text-slate-400 mt-2 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                        Sign-off Note: "{activeProject.approvalNotes}"
                      </p>
                    )}
                  </div>
                </div>

                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase border ${
                  approvalStatus === 'approved'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                }`}>
                  {approvalStatus.replace('_', ' ')}
                </span>
              </div>
            </div>

            {/* Sign-off Form (if not yet approved or to update) */}
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
              <h4 className="text-xs font-bold uppercase font-mono text-slate-300 tracking-wider">
                Authorized Sign-Off Credentials
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Approver Name &amp; Role</label>
                  <input
                    type="text"
                    value={approverName}
                    onChange={(e) => setApproverName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Target Action</label>
                  <div className="text-xs text-slate-400 py-2">
                    {approvalStatus === 'approved' ? 'Plan is currently certified.' : 'Sign-off will unlock agent execution queues.'}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Approval Verification Notes</label>
                <textarea
                  rows={2}
                  value={approvalNotes}
                  onChange={(e) => setApprovalNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={handleRejectPlan}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-rose-300 border border-rose-500/30 text-xs font-semibold transition-all"
                >
                  Request Architecture Revision
                </button>

                <button
                  type="button"
                  onClick={handleApprovePlan}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/20 flex items-center gap-2 transition-all"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Approve Plan &amp; Dispatch Tasks to Agents</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: AGENT DIALOGUE & LIVE EXECUTION LOGS */}
        {activeTab === 'dialogue' && (
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left: Interactive Communication Console */}
              <div className="space-y-4 flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-cyan-400" />
                    Manager Agent Consultation Terminal
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Consult with the Manager Agent regarding architectural trade-offs, technology choices, and task sequencing.
                  </p>
                </div>

                {/* Dialogue History Stream */}
                <div className="h-80 overflow-y-auto space-y-3 p-4 rounded-xl bg-slate-950 border border-slate-800">
                  {(!activeProject?.managerDialogue || activeProject.managerDialogue.length === 0) ? (
                    <div className="text-center py-16 text-slate-500 text-xs">
                      No dialogue logged yet. Send a query to consult with the Manager Agent.
                    </div>
                  ) : (
                    activeProject.managerDialogue.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${msg.sender === 'manager' ? 'items-start' : 'items-end'}`}
                      >
                        <div className={`max-w-[85%] rounded-xl p-3 text-xs ${
                          msg.sender === 'manager'
                            ? 'bg-blue-950/40 border border-blue-500/30 text-slate-200'
                            : 'bg-cyan-600 text-white'
                        }`}>
                          <span className="text-[10px] font-mono text-cyan-300 block mb-1 uppercase font-semibold">
                            {msg.sender === 'manager' ? 'NEXORA Manager Agent' : 'You (Client/Architect)'}
                          </span>
                          <p className="leading-relaxed">{msg.message}</p>
                          <span className="text-[9px] text-slate-400 mt-1 block text-right">
                            {new Date(msg.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Chat Input Bar */}
                <form onSubmit={handleSendChatMessage} className="flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask Manager Agent about specs, tasks, or scaling..."
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                  <button
                    type="submit"
                    disabled={isChatSending || !chatInput.trim()}
                    className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm"
                  >
                    {isChatSending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    <span>Send</span>
                  </button>
                </form>
              </div>

              {/* Right: Real-time Telemetry Logs for Manager Agent */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Workflow className="w-4 h-4 text-emerald-400" />
                    Manager Agent Telemetry &amp; Execution Audit
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Live system audit logs emitted during requirements parsing, Gemini model generation, and status transitions.
                  </p>
                </div>

                <div className="h-96 overflow-y-auto space-y-2 p-3 rounded-xl bg-[#030712] border border-slate-800 font-mono text-xs">
                  {managerLogs.length === 0 ? (
                    <div className="text-center py-20 text-slate-600">
                      No manager execution logs recorded.
                    </div>
                  ) : (
                    managerLogs.map((l) => (
                      <div
                        key={l.id}
                        className="p-2 rounded bg-slate-900/60 border border-slate-900 flex flex-col gap-1 text-[11px]"
                      >
                        <div className="flex items-center justify-between text-slate-500 text-[10px]">
                          <span>{new Date(l.timestamp).toLocaleTimeString()}</span>
                          <span className={`px-1 rounded uppercase font-bold text-[9px] ${
                            l.level === 'success' ? 'text-emerald-400 bg-emerald-950' : 'text-cyan-400 bg-cyan-950'
                          }`}>
                            {l.level}
                          </span>
                        </div>
                        <p className="text-slate-200">{l.message}</p>
                        {l.tokensUsed && (
                          <div className="text-[10px] text-slate-500 text-right">
                            {l.tokensUsed} tokens consumed • {l.executionDurationMs || 340}ms
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* NEW INTAKE & ANALYSIS MODAL */}
      {isNewAnalysisModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl shadow-2xl p-6 space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Workflow className="w-5 h-5 text-blue-400" />
                <h3 className="text-base font-bold text-white">
                  New Project Intake &amp; Manager AI Analysis
                </h3>
              </div>
              <button
                onClick={() => setIsNewAnalysisModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Template Selector */}
            <div>
              <span className="text-[11px] font-mono uppercase text-slate-400 block mb-1.5 font-semibold">
                Quick Industry Blueprint Templates:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {sampleTemplates.map((t, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleApplyTemplate(t)}
                    className="p-2.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-blue-500/50 text-left transition-all"
                  >
                    <div className="text-xs font-semibold text-white truncate">{t.title}</div>
                    <div className="text-[10px] text-cyan-400 mt-0.5">{t.category}</div>
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleRunAnalysis} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Project Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. OmniFlow Billing Engine"
                    value={inputProjectName}
                    onChange={(e) => setInputProjectName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Software Category</label>
                  <select
                    value={inputCategory}
                    onChange={(e) => setInputCategory(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Enterprise SaaS">Enterprise SaaS</option>
                    <option value="Web Application">Web Application</option>
                    <option value="AI & ML Platform">AI & ML Platform</option>
                    <option value="Mobile Application">Mobile Application</option>
                    <option value="E-Commerce">E-Commerce</option>
                    <option value="Cloud API & Backend">Cloud API & Backend</option>
                    <option value="Custom Software">Custom Software</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Business Objective</label>
                <input
                  type="text"
                  placeholder="e.g. Cut manual billing disputes by 80% with automated cryptographic invoices"
                  value={inputBusinessObjective}
                  onChange={(e) => setInputBusinessObjective(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Target End-Users</label>
                <input
                  type="text"
                  placeholder="e.g. Finance directors, automated billing webhooks, external auditors"
                  value={inputTargetUsers}
                  onChange={(e) => setInputTargetUsers(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Natural Language Project Description</label>
                <textarea
                  rows={2}
                  placeholder="Describe your vision, user flows, and core business expectations..."
                  value={inputDescription}
                  onChange={(e) => setInputDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Specific Functional Requirements (One per line)</label>
                <textarea
                  rows={3}
                  placeholder="Multi-tenant schema isolation&#10;Stripe payment webhooks&#10;Audit trail logging&#10;SOC-2 compliance"
                  value={inputRequirements}
                  onChange={(e) => setInputRequirements(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white font-mono focus:outline-none focus:border-cyan-500"
                />
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsNewAnalysisModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAnalyzing || !inputProjectName.trim()}
                  className="px-5 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white text-xs font-bold shadow-md flex items-center gap-2"
                >
                  {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  <span>Run Manager Agent Analysis</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
