import React from 'react';
import { AppNavigationTab, AgentRole } from '../../types';
import { 
  LayoutDashboard, 
  FolderGit2, 
  Cpu, 
  Terminal, 
  Users, 
  Layers, 
  Sparkles, 
  ShieldCheck, 
  Bot, 
  Plus, 
  Activity,
  Globe,
  Briefcase,
  PanelLeftClose,
  PanelLeft,
  Workflow,
  Code2,
  Database,
  CheckSquare,
  FileCode,
  Send,
  ClipboardList,
  GitBranch,
  ChevronRight,
  Target,
  Settings2,
  MessageSquare
} from 'lucide-react';

interface EnterpriseSidebarProps {
  activeTab: AppNavigationTab;
  onSelectTab: (tab: AppNavigationTab) => void;
  totalProjectsCount: number;
  activeProjectsCount: number;
  isCollapsed: boolean;
  onToggleCollapsed: () => void;
  onOpenNewProject: () => void;
}

export const EnterpriseSidebar: React.FC<EnterpriseSidebarProps> = ({
  activeTab,
  onSelectTab,
  totalProjectsCount,
  activeProjectsCount,
  isCollapsed,
  onToggleCollapsed,
  onOpenNewProject,
}) => {
  // Navigation categories representing the 12 platform modules
  const coreModules = [
    {
      id: 'dashboard' as AppNavigationTab,
      label: 'Dashboard Overview',
      icon: LayoutDashboard,
      badge: activeProjectsCount > 0 ? `${activeProjectsCount} active` : undefined,
      badgeColor: 'bg-purple-950 text-purple-300 border border-purple-800',
    },
    {
      id: 'create_project' as AppNavigationTab,
      label: 'Create New Project',
      icon: Plus,
      badge: 'Intake',
      badgeColor: 'bg-cyan-950 text-cyan-300 border border-cyan-800',
    },
    {
      id: 'requirements' as AppNavigationTab,
      label: 'Project Requirements',
      icon: ClipboardList,
      badge: 'Specs',
      badgeColor: 'bg-blue-950 text-blue-300 border border-blue-800',
    },
    {
      id: 'workflow_progress' as AppNavigationTab,
      label: 'Project Progress',
      icon: GitBranch,
      badge: '6 Stages',
      badgeColor: 'bg-emerald-950 text-emerald-300 border border-emerald-800',
    },
  ];

  const agentModules = [
    {
      id: 'orchestrator' as AppNavigationTab,
      label: 'Multi-Agent Orchestrator',
      icon: GitBranch,
      badge: '9 Steps',
      badgeColor: 'bg-purple-950 text-purple-300 border border-purple-800',
    },
    {
      id: 'agents_team' as AppNavigationTab,
      label: 'AI Agent Team',
      icon: Cpu,
      badge: '4 Agents',
      badgeColor: 'bg-purple-950 text-purple-300 border border-purple-800',
    },
    {
      id: 'agent_manager' as AppNavigationTab,
      label: 'Manager Agent',
      icon: Workflow,
      badge: 'PRD',
      badgeColor: 'bg-blue-950 text-blue-400 border border-blue-800',
    },
    {
      id: 'agent_frontend' as AppNavigationTab,
      label: 'Frontend Agent',
      icon: Code2,
      badge: 'React 19',
      badgeColor: 'bg-cyan-950 text-cyan-400 border border-cyan-800',
    },
    {
      id: 'agent_backend' as AppNavigationTab,
      label: 'Backend Agent',
      icon: Database,
      badge: 'Express/SQL',
      badgeColor: 'bg-teal-950 text-teal-400 border border-teal-800',
    },
    {
      id: 'agent_testing' as AppNavigationTab,
      label: 'Testing Agent',
      icon: CheckSquare,
      badge: 'QA Harness',
      badgeColor: 'bg-pink-950 text-pink-400 border border-pink-800',
    },
  ];

  const deliveryModules = [
    {
      id: 'generated_files' as AppNavigationTab,
      label: 'Generated Files',
      icon: FileCode,
      badge: 'Artifacts',
      badgeColor: 'bg-cyan-950 text-cyan-300 border border-cyan-800',
    },
    {
      id: 'project_files' as AppNavigationTab,
      label: 'Project File System',
      icon: FolderGit2,
      badge: 'Repo & ZIP',
      badgeColor: 'bg-emerald-950 text-emerald-300 border border-emerald-800',
    },
    {
      id: 'testing_reports' as AppNavigationTab,
      label: 'Testing Reports',
      icon: ShieldCheck,
      badge: 'Real Runs',
      badgeColor: 'bg-emerald-950 text-emerald-400 border border-emerald-800',
    },
    {
      id: 'client_delivery' as AppNavigationTab,
      label: 'Client Delivery',
      icon: Send,
      badge: 'Release',
      badgeColor: 'bg-purple-950 text-purple-300 border border-purple-800',
    },
  ];

  const acquisitionModules = [
    {
      id: 'client_acquisition' as AppNavigationTab,
      label: 'Client Acquisition',
      icon: Target,
      badge: '8 Stages',
      badgeColor: 'bg-cyan-950 text-cyan-300 border border-cyan-800',
    },
    {
      id: 'client_communication' as AppNavigationTab,
      label: 'Client Comm Center',
      icon: MessageSquare,
      badge: 'Hub',
      badgeColor: 'bg-emerald-950 text-emerald-300 border border-emerald-800',
    },
    {
      id: 'sellbird_settings' as AppNavigationTab,
      label: 'Sellbird Integration',
      icon: Settings2,
      badge: 'Webhook',
      badgeColor: 'bg-purple-950 text-purple-300 border border-purple-800',
    },
  ];

  return (
    <aside
      className={`h-screen sticky top-0 z-40 bg-[#040714] border-r border-purple-900/30 flex flex-col justify-between transition-all duration-300 select-none overflow-y-auto ${
        isCollapsed ? 'w-20' : 'w-72'
      }`}
    >
      {/* Top Header & Brand */}
      <div>
        <div className="p-4 border-b border-purple-900/30 flex items-center justify-between">
          {!isCollapsed && (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-purple-600/30 text-white font-black text-lg">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-base tracking-tight text-white font-sans">
                    NEXORA<span className="text-purple-400">.AI</span>
                  </span>
                  <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-purple-950 text-purple-300 border border-purple-800/60 uppercase font-semibold">
                    ENTERPRISE
                  </span>
                </div>
                <p className="text-[10px] text-purple-300/80 truncate tracking-wide">
                  Building Smarter Digital Solutions 🚀
                </p>
              </div>
            </div>
          )}

          {isCollapsed && (
            <div className="mx-auto w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-600 to-cyan-500 flex items-center justify-center text-white shadow-md">
              <Bot className="w-5 h-5 text-white" />
            </div>
          )}

          <button
            onClick={onToggleCollapsed}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-purple-950/40 transition-colors hidden lg:block"
            title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {isCollapsed ? <PanelLeft className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        {/* Quick Action Button */}
        <div className="p-3">
          <button
            onClick={onOpenNewProject}
            className={`w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg shadow-purple-900/40 transition-all ${
              isCollapsed ? 'px-0' : ''
            }`}
            title="Create Software Project"
          >
            <Plus className="w-4 h-4" />
            {!isCollapsed && <span>Create New Project</span>}
          </button>
        </div>

        {/* 1. Core Modules Navigation */}
        <div className="px-3 py-1 space-y-1">
          {!isCollapsed && (
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 px-3 block mb-1 font-semibold">
              Project Management
            </span>
          )}

          {coreModules.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`w-full text-left flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all group ${
                  isActive
                    ? 'bg-gradient-to-r from-purple-600/20 via-indigo-600/15 to-transparent text-white border border-purple-500/40 shadow-xs'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-purple-950/20'
                }`}
                title={item.label}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-colors ${
                      isActive ? 'text-purple-400' : 'text-slate-500 group-hover:text-purple-300'
                    }`}
                  />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </div>

                {!isCollapsed && item.badge && (
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full shrink-0 ${item.badgeColor}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* 2. Specialized AI Agents Fleet */}
        <div className="px-3 py-2 mt-2 pt-2 border-t border-purple-900/30 space-y-1">
          {!isCollapsed && (
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 px-3 block mb-1 font-semibold">
              Specialized Agent Fleet
            </span>
          )}

          {agentModules.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`w-full text-left flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all group ${
                  isActive
                    ? 'bg-gradient-to-r from-purple-600/20 via-indigo-600/15 to-transparent text-white border border-purple-500/40 shadow-xs'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-purple-950/20'
                }`}
                title={item.label}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-colors ${
                      isActive ? 'text-purple-400' : 'text-slate-500 group-hover:text-purple-300'
                    }`}
                  />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </div>

                {!isCollapsed && item.badge && (
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full shrink-0 ${item.badgeColor}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* 3. Engineering Outputs & Handover */}
        <div className="px-3 py-2 mt-2 pt-2 border-t border-purple-900/30 space-y-1">
          {!isCollapsed && (
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 px-3 block mb-1 font-semibold">
              Outputs &amp; Verification
            </span>
          )}

          {deliveryModules.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`w-full text-left flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all group ${
                  isActive
                    ? 'bg-gradient-to-r from-purple-600/20 via-indigo-600/15 to-transparent text-white border border-purple-500/40 shadow-xs'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-purple-950/20'
                }`}
                title={item.label}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-colors ${
                      isActive ? 'text-purple-400' : 'text-slate-500 group-hover:text-purple-300'
                    }`}
                  />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </div>

                {!isCollapsed && item.badge && (
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full shrink-0 ${item.badgeColor}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* 3B. Client Acquisition & Sellbird */}
        <div className="px-3 py-2 mt-2 pt-2 border-t border-purple-900/30 space-y-1">
          {!isCollapsed && (
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 px-3 block mb-1 font-semibold">
              Client Acquisition
            </span>
          )}

          {acquisitionModules.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`w-full text-left flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all group ${
                  isActive
                    ? 'bg-gradient-to-r from-purple-600/20 via-indigo-600/15 to-transparent text-white border border-purple-500/40 shadow-xs'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-purple-950/20'
                }`}
                title={item.label}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-colors ${
                      isActive ? 'text-purple-400' : 'text-slate-500 group-hover:text-purple-300'
                    }`}
                  />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </div>

                {!isCollapsed && item.badge && (
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full shrink-0 ${item.badgeColor}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* 4. Cross-Division Access */}
        <div className="px-3 py-2 mt-2 pt-2 border-t border-purple-900/30 space-y-1">
          {!isCollapsed && (
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 px-3 block mb-1 font-semibold">
              Enterprise Ecosystem
            </span>
          )}

          <button
            onClick={() => onSelectTab('divisions_hub')}
            className={`w-full text-left flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all group ${
              activeTab === 'divisions_hub'
                ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-purple-950/20'
            }`}
            title="Commercial B2B & Student Internship Divisions"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Globe className={`w-4 h-4 shrink-0 ${activeTab === 'divisions_hub' ? 'text-amber-400' : 'text-slate-500'}`} />
              {!isCollapsed && <span className="truncate">Dual Divisions Hub</span>}
            </div>
            {!isCollapsed && <ChevronRight className="w-3.5 h-3.5 text-slate-500" />}
          </button>
        </div>
      </div>

      {/* Bottom Agent Fleet Status Card */}
      <div className="p-3 border-t border-purple-900/30">
        {!isCollapsed ? (
          <div className="p-3 rounded-xl bg-[#070b1c] border border-purple-900/30 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase text-slate-400 font-semibold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>AI Fleet Core</span>
              </span>
              <span className="text-[10px] font-mono text-purple-300 bg-purple-950 px-1.5 py-0.5 rounded border border-purple-800">
                Gemini Flash
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5 pt-1">
              <div 
                onClick={() => onSelectTab('agent_manager')}
                className="text-center cursor-pointer hover:bg-purple-950/40 p-1 rounded transition-colors" 
                title="Manager Agent: Ready"
              >
                <div className="w-2 h-2 rounded-full bg-blue-500 mx-auto" />
                <span className="text-[9px] font-mono text-slate-400 block mt-0.5">MGR</span>
              </div>
              <div 
                onClick={() => onSelectTab('agent_frontend')}
                className="text-center cursor-pointer hover:bg-purple-950/40 p-1 rounded transition-colors" 
                title="Frontend Agent: Active"
              >
                <div className="w-2 h-2 rounded-full bg-cyan-400 mx-auto" />
                <span className="text-[9px] font-mono text-slate-400 block mt-0.5">FE</span>
              </div>
              <div 
                onClick={() => onSelectTab('agent_backend')}
                className="text-center cursor-pointer hover:bg-purple-950/40 p-1 rounded transition-colors" 
                title="Backend Agent: Ready"
              >
                <div className="w-2 h-2 rounded-full bg-emerald-400 mx-auto" />
                <span className="text-[9px] font-mono text-slate-400 block mt-0.5">BE</span>
              </div>
              <div 
                onClick={() => onSelectTab('agent_testing')}
                className="text-center cursor-pointer hover:bg-purple-950/40 p-1 rounded transition-colors" 
                title="Testing Agent: Ready"
              >
                <div className="w-2 h-2 rounded-full bg-purple-400 mx-auto" />
                <span className="text-[9px] font-mono text-slate-400 block mt-0.5">QA</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="w-8 h-8 rounded-lg bg-[#070b1c] flex items-center justify-center mx-auto text-emerald-400" title="AI Fleet Ready">
            <Activity className="w-4 h-4 animate-pulse" />
          </div>
        )}
      </div>
    </aside>
  );
};
export default EnterpriseSidebar;
