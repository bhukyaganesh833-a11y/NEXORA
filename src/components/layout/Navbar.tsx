import React, { useState } from 'react';
import { DivisionId, UserRole } from '../../types';
import { 
  Bot, 
  Sparkles, 
  Building2, 
  GraduationCap, 
  Bell, 
  Globe, 
  ChevronDown, 
  Moon, 
  Sun,
  UserCheck,
  Search,
  BarChart3
} from 'lucide-react';

interface NavbarProps {
  activeDivision: DivisionId;
  onSelectDivision: (div: DivisionId) => void;
  currentRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  onOpenAssistant: () => void;
  enquiriesCount: number;
  leadsCount: number;
  applicationsCount: number;
  isDarkMode: boolean;
  onToggleTheme: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeDivision,
  onSelectDivision,
  currentRole,
  onChangeRole,
  onOpenAssistant,
  enquiriesCount,
  leadsCount,
  applicationsCount,
  isDarkMode,
  onToggleTheme,
}) => {
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);

  const roleLabels: Record<UserRole, { label: string; badge: string; color: string }> = {
    executive: { label: 'Executive Architect', badge: 'Admin', color: 'text-blue-600 dark:text-blue-400' },
    sales_agent: { label: 'Commercial Lead', badge: 'Sales', color: 'text-indigo-600 dark:text-indigo-400' },
    student_intern: { label: 'Student Fellow', badge: 'Intern', color: 'text-emerald-600 dark:text-emerald-400' },
    mentor: { label: 'Principal AI Mentor', badge: 'Mentor', color: 'text-purple-600 dark:text-purple-400' },
    visitor: { label: 'Enterprise Prospect', badge: 'Guest', color: 'text-slate-600 dark:text-slate-400' },
  };

  return (
    <header className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Left: Brand Identity (easyticket style: blue circle icon + clean title) */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => onSelectDivision('hub')}
              className="flex items-center gap-2.5 text-left group focus:outline-none"
            >
              <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white shadow-sm shadow-blue-500/30 group-hover:scale-105 transition-transform">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white font-sans">
                  nexora<span className="text-blue-600 dark:text-blue-400 font-extrabold">.ai</span>
                </span>
              </div>
            </button>
          </div>

          {/* Center: Clean Pill/Text Navigation Tabs */}
          <nav className="hidden md:flex items-center gap-1 sm:gap-2">
            <button
              onClick={() => onSelectDivision('hub')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-all whitespace-nowrap ${
                activeDivision === 'hub'
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Platform Hub
            </button>

            <button
              onClick={() => onSelectDivision('ai_agent')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-all whitespace-nowrap flex items-center gap-1.5 ${
                activeDivision === 'ai_agent'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>AI Agents &amp; Websites</span>
              {(enquiriesCount > 0 || leadsCount > 0) && (
                <span className={`ml-1 text-[10px] font-mono tabular-nums px-1.5 py-0.2 rounded-full ${
                  activeDivision === 'ai_agent' ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                }`}>
                  {enquiriesCount + leadsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => onSelectDivision('internship')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-all whitespace-nowrap flex items-center gap-1.5 ${
                activeDivision === 'internship'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Student Internship</span>
              {applicationsCount > 0 && (
                <span className={`ml-1 text-[10px] font-mono tabular-nums px-1.5 py-0.2 rounded-full ${
                  activeDivision === 'internship' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                }`}>
                  {applicationsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => onSelectDivision('ceo')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-all whitespace-nowrap flex items-center gap-1.5 ${
                activeDivision === 'ceo'
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5 text-amber-500" />
              <span>CEO Dashboard</span>
            </button>
          </nav>

          {/* Right: Notification, Theme Toggle, AI Copilot & User Profile */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* AI Assistant Copilot Button */}
            <button
              onClick={onOpenAssistant}
              className="px-3 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900 text-xs font-medium flex items-center gap-1.5 transition-colors"
              title="Launch AI Copilot"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span className="hidden sm:inline">AI Copilot</span>
            </button>

            {/* Theme Toggle Button */}
            <button
              onClick={onToggleTheme}
              className="p-2 rounded-full text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
            </button>

            {/* Notification Bell */}
            <div className="relative">
              <button
                className="p-2 rounded-full text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                {(enquiriesCount > 0 || applicationsCount > 0) && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-blue-600" />
                )}
              </button>
            </div>

            {/* Role Profile Dropdown (Circular avatar like the image) */}
            <div className="relative">
              <button
                onClick={() => setRoleMenuOpen(!roleMenuOpen)}
                className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors"
              >
                <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                  {currentRole.charAt(0).toUpperCase()}
                </div>
                <div className="hidden lg:block text-left text-xs">
                  <span className={`font-semibold ${roleLabels[currentRole].color} block text-[11px]`}>
                    {roleLabels[currentRole].label.split(' ')[0]}
                  </span>
                </div>
                <ChevronDown className="w-3 h-3 text-slate-400 ml-0.5" />
              </button>

              {roleMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl py-2 z-50 divide-y divide-slate-100 dark:divide-slate-800">
                  <div className="px-4 py-2 text-[11px] text-slate-500 dark:text-slate-400">
                    Active System Persona:
                  </div>
                  <div className="py-1">
                    {(Object.keys(roleLabels) as UserRole[]).map((r) => (
                      <button
                        key={r}
                        onClick={() => {
                          onChangeRole(r);
                          setRoleMenuOpen(false);
                        }}
                        className={`w-full text-left px-4 py-2.5 text-xs flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors ${
                          currentRole === r ? 'bg-blue-50/60 dark:bg-blue-950/40 font-medium' : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <div>
                          <p className={`font-medium ${roleLabels[r].color}`}>{roleLabels[r].label}</p>
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            {r === 'executive' && 'Full admin oversight over both divisions'}
                            {r === 'sales_agent' && 'Manage leads, proposals, and handovers'}
                            {r === 'student_intern' && 'Submit tasks, view pods, and feedback'}
                            {r === 'mentor' && 'Grade deliverables & rubric reviews'}
                            {r === 'visitor' && 'Customer inquiry & student intake view'}
                          </p>
                        </div>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                          {roleLabels[r].badge}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>

        {/* Mobile Tab row */}
        <div className="md:hidden flex items-center justify-around py-2 border-t border-slate-100 dark:border-slate-800 text-xs">
          <button
            onClick={() => onSelectDivision('hub')}
            className={`px-3 py-1 rounded-full ${activeDivision === 'hub' ? 'bg-slate-900 text-white font-medium' : 'text-slate-600 dark:text-slate-400'}`}
          >
            Hub
          </button>
          <button
            onClick={() => onSelectDivision('ai_agent')}
            className={`px-3 py-1 rounded-full ${activeDivision === 'ai_agent' ? 'bg-blue-600 text-white font-medium' : 'text-slate-600 dark:text-slate-400'}`}
          >
            AI Agents
          </button>
          <button
            onClick={() => onSelectDivision('internship')}
            className={`px-3 py-1 rounded-full ${activeDivision === 'internship' ? 'bg-emerald-600 text-white font-medium' : 'text-slate-600 dark:text-slate-400'}`}
          >
            Internship
          </button>
          <button
            onClick={() => onSelectDivision('ceo')}
            className={`px-3 py-1 rounded-full ${activeDivision === 'ceo' ? 'bg-amber-600 text-white font-medium' : 'text-slate-600 dark:text-slate-400'}`}
          >
            CEO
          </button>
        </div>
      </div>
    </header>
  );
};
