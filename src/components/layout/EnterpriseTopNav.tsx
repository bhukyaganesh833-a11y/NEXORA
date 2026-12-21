import React, { useState, useRef, useEffect } from 'react';
import { AppNavigationTab, UserRole } from '../../types';
import { 
  Search, 
  Sparkles, 
  Bell, 
  ShieldCheck, 
  ChevronDown, 
  Plus, 
  Bot, 
  Menu,
  Activity,
  Terminal
} from 'lucide-react';

interface EnterpriseTopNavProps {
  activeTab: AppNavigationTab;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenNewProject: () => void;
  onOpenAssistant: () => void;
  currentRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  onToggleMobileSidebar: () => void;
}

export const EnterpriseTopNav: React.FC<EnterpriseTopNavProps> = ({
  activeTab,
  searchQuery,
  onSearchChange,
  onOpenNewProject,
  onOpenAssistant,
  currentRole,
  onChangeRole,
  onToggleMobileSidebar,
}) => {
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const roleMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (roleMenuRef.current && !roleMenuRef.current.contains(event.target as Node)) {
        setRoleMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setRoleMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const tabTitles: Record<AppNavigationTab, { title: string; subtitle: string }> = {
    dashboard: {
      title: 'Main Operations Dashboard',
      subtitle: 'Real-time project telemetry, agent status matrix, and delivery velocity',
    },
    orchestrator: {
      title: 'Multi-Agent Orchestration System',
      subtitle: 'Coordinated 9-step pipeline connecting Manager, Frontend, Backend, and Testing agents',
    },
    create_project: {
      title: 'Create New Software Project',
      subtitle: 'Submit client requirements, objectives, budget tier, and target timeline',
    },
    requirements: {
      title: 'Project Requirements & Constraints',
      subtitle: 'System specifications, functional scopes, and architectural boundaries',
    },
    agents_team: {
      title: 'Specialized AI Agent Team',
      subtitle: 'Manager, Frontend, Backend, and Testing agents collaborating autonomously',
    },
    agent_manager: {
      title: 'Manager Agent Workspace',
      subtitle: 'Central AI Coordinator — 12-dimension analysis, clarification Q&A, and task decomposition',
    },
    agent_frontend: {
      title: 'Frontend Agent Console',
      subtitle: 'Senior UI/UX Engineer — React 19, TypeScript, and responsive component synthesis',
    },
    agent_backend: {
      title: 'Backend Agent Console',
      subtitle: 'API Gateway Architect — Express REST routers, authentication, and PostgreSQL schemas',
    },
    agent_testing: {
      title: 'Testing Agent Console',
      subtitle: 'Automated QA Specialist — Assertion test runner, security score, and vulnerability fixes',
    },
    workflow_progress: {
      title: 'Project Progress Pipeline',
      subtitle: '6-stage lifecycle: Client Input → Manager PRD → Frontend/Backend Dev → Testing → Fixes → Delivery',
    },
    generated_files: {
      title: 'Generated Codebase & Artifacts',
      subtitle: 'Review, copy, and export production TypeScript, JSX, and SQL migration files',
    },
    project_files: {
      title: 'Project File Management System',
      subtitle: 'Structured repository directories, config generators, conflict guards, versions, and ZIP export',
    },
    testing_reports: {
      title: 'Testing Reports & QA Matrix',
      subtitle: 'Real automated test assertions, security scores, coverage %, and latency benchmarks',
    },
    client_delivery: {
      title: 'Client Delivery & Handover',
      subtitle: 'Production release checklist, release notes, client sign-off gate, and bundle export',
    },
    client_acquisition: {
      title: 'Client Acquisition & Lead Management',
      subtitle: 'Firestore lead pipeline, admin pre-outreach review, human-approved outreach, and opt-out enforcement',
    },
    sellbird_settings: {
      title: 'Sellbird Integration & Webhook Settings',
      subtitle: 'Backend webhook signature verification, compliance rules, and simulated test mode',
    },
    client_communication: {
      title: 'Client Communication Center',
      subtitle: 'Omnichannel outreach across WhatsApp, Voice Calls, SMS, and Secure Emails with consent & approval rules',
    },
    manager_agent: {
      title: 'Manager Agent Workspace',
      subtitle: 'Central AI Coordinator — 12-dimension analysis, clarification Q&A, and task decomposition',
    },
    agents: {
      title: 'AI Agent Management',
      subtitle: 'Four independent collaborative agents: Manager, Frontend, Backend, Testing',
    },
    projects: {
      title: 'Project Management & Task Lists',
      subtitle: 'Track client software specifications, decomposed tasks, and development phases',
    },
    agent_workspace: {
      title: 'Agent Collaborative Workspace',
      subtitle: 'Real-time execution telemetry, task assignments, and structured system logs',
    },
    client_workspace: {
      title: 'Client Project Portal',
      subtitle: 'Client project submissions, milestone sign-offs, and iterative reviews',
    },
    divisions_hub: {
      title: 'Enterprise Operations & Divisions Hub',
      subtitle: 'Commercial AI Agent Division, Student Internship Incubator & CEO Command',
    },
  };

  const roleMeta: Record<UserRole, { label: string; badge: string; color: string }> = {
    executive: { label: 'Executive Architect', badge: 'Admin', color: 'text-cyan-400' },
    sales_agent: { label: 'Commercial Lead', badge: 'Sales', color: 'text-blue-400' },
    student_intern: { label: 'Software Fellow', badge: 'Dev', color: 'text-emerald-400' },
    mentor: { label: 'Principal AI Mentor', badge: 'Lead', color: 'text-purple-400' },
    visitor: { label: 'Enterprise Client', badge: 'Client', color: 'text-amber-400' },
  };

  return (
    <header className="h-16 bg-[#080d1a]/90 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30 select-none">
      {/* Left: Mobile trigger & Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onToggleMobileSidebar}
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 lg:hidden"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <h1 className="text-sm sm:text-base font-bold text-white tracking-tight font-sans truncate">
            {tabTitles[activeTab]?.title || 'NEXORA AI'}
          </h1>
          <p className="text-[11px] text-slate-400 truncate hidden sm:block">
            {tabTitles[activeTab]?.subtitle}
          </p>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        {/* Search Input */}
        <div className="relative hidden md:block w-48 lg:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
          <input
            type="text"
            placeholder="Search projects &amp; tasks..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-900/90 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
          />
        </div>

        {/* AI Copilot Button */}
        <button
          onClick={onOpenAssistant}
          className="px-3 py-1.5 rounded-xl bg-cyan-950/60 border border-cyan-800/60 hover:bg-cyan-900/40 text-cyan-300 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm shadow-cyan-950/50"
          title="Launch AI Operating Copilot"
        >
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden sm:inline">AI Copilot</span>
        </button>

        {/* Quick New Project Button (Mobile) */}
        <button
          onClick={onOpenNewProject}
          className="p-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white sm:hidden"
          title="New Project"
        >
          <Plus className="w-4 h-4" />
        </button>

        {/* Role Selector */}
        <div className="relative" ref={roleMenuRef}>
          <button
            onClick={() => setRoleMenuOpen(!roleMenuOpen)}
            className="flex items-center gap-2 pl-2 pr-2.5 py-1 rounded-xl border border-slate-800 bg-slate-900/90 hover:bg-slate-850 transition-colors text-xs"
          >
            <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-cyan-500 to-blue-600 text-white font-bold flex items-center justify-center text-[10px]">
              {currentRole.charAt(0).toUpperCase()}
            </div>
            <div className="hidden lg:block text-left text-[11px]">
              <span className={`font-semibold ${roleMeta[currentRole].color} block`}>
                {roleMeta[currentRole].label.split(' ')[0]}
              </span>
            </div>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {roleMenuOpen && (
            <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-[#090e1c] border border-slate-800 shadow-2xl py-2 z-50 divide-y divide-slate-800/80">
              <div className="px-3 py-1.5 text-[10px] uppercase font-mono text-slate-500 tracking-wider">
                Operating Persona
              </div>
              <div className="py-1">
                {(Object.keys(roleMeta) as UserRole[]).map((r) => (
                  <button
                    key={r}
                    onClick={() => {
                      onChangeRole(r);
                      setRoleMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-800/60 transition-colors ${
                      currentRole === r ? 'bg-cyan-950/40 font-semibold' : 'text-slate-300'
                    }`}
                  >
                    <div>
                      <p className={`font-medium ${roleMeta[r].color}`}>{roleMeta[r].label}</p>
                      <p className="text-[10px] text-slate-500">
                        {r === 'executive' && 'Full administrator oversight'}
                        {r === 'sales_agent' && 'Manage client onboarding'}
                        {r === 'student_intern' && 'Execute development tasks'}
                        {r === 'mentor' && 'Review code & architecture'}
                        {r === 'visitor' && 'Client project perspective'}
                      </p>
                    </div>
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                      {roleMeta[r].badge}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
