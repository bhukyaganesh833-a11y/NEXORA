import React from 'react';
import { DivisionId, UserRole } from '../../types';
import { 
  Building2, 
  GraduationCap, 
  ArrowLeftRight, 
  Calendar, 
  Users, 
  ShieldCheck, 
  Search, 
  Sparkles,
  SlidersHorizontal
} from 'lucide-react';

interface CommandSearchStripProps {
  activeDivision: DivisionId;
  onSelectDivision: (div: DivisionId) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedTier: string;
  onTierChange: (t: string) => void;
  selectedTrackOrAgent: string;
  onTrackOrAgentChange: (val: string) => void;
  onQuickSearchSubmit: () => void;
  onOpenAssistant: () => void;
}

export const CommandSearchStrip: React.FC<CommandSearchStripProps> = ({
  activeDivision,
  onSelectDivision,
  searchQuery,
  onSearchChange,
  selectedTier,
  onTierChange,
  selectedTrackOrAgent,
  onTrackOrAgentChange,
  onQuickSearchSubmit,
  onOpenAssistant,
}) => {
  const toggleDivision = () => {
    if (activeDivision === 'ai_agent') {
      onSelectDivision('internship');
    } else if (activeDivision === 'internship') {
      onSelectDivision('ceo');
    } else {
      onSelectDivision('ai_agent');
    }
  };

  return (
    <div className="w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm p-3 transition-colors">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
        
        {/* Input 1: Active Division / Domain (From) */}
        <div className="md:col-span-3 bg-slate-50 dark:bg-slate-850 hover:bg-slate-100/80 dark:hover:bg-slate-800 p-2.5 rounded-xl border border-slate-200/60 dark:border-slate-750 transition-colors flex items-center justify-between">
          <div className="flex-1 min-w-0 pr-2">
            <span className="text-[10px] font-medium text-slate-400 block uppercase tracking-wider">
              Operating Division
            </span>
            <span className="text-xs font-bold text-slate-900 dark:text-white truncate block mt-0.5">
              {activeDivision === 'ai_agent'
                ? 'Division 1: AI & Websites'
                : activeDivision === 'internship'
                ? 'Division 2: Internship'
                : activeDivision === 'ceo'
                ? 'CEO Command Center'
                : 'All Operations Hub'}
            </span>
          </div>

          <button
            onClick={toggleDivision}
            className="p-1.5 rounded-lg bg-white dark:bg-slate-750 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-blue-600 transition-colors shadow-2xs"
            title="Cycle Division"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Input 2: Solution / Track (To) */}
        <div className="md:col-span-3 bg-slate-50 dark:bg-slate-850 p-2.5 rounded-xl border border-slate-200/60 dark:border-slate-750 flex items-center gap-2">
          <div className="flex-1 min-w-0">
            <span className="text-[10px] font-medium text-slate-400 block uppercase tracking-wider">
              {activeDivision === 'internship' 
                ? 'Curriculum Track' 
                : activeDivision === 'ceo'
                ? 'Business Metric'
                : 'Agent / Web Service'}
            </span>
            <select
              value={selectedTrackOrAgent}
              onChange={(e) => onTrackOrAgentChange(e.target.value)}
              className="w-full bg-transparent text-xs font-bold text-slate-900 dark:text-white focus:outline-none cursor-pointer mt-0.5"
            >
              <option value="all">All Available Capabilities</option>
              {activeDivision === 'internship' ? (
                <>
                  <option value="agentic_systems">Autonomous Agentic Systems</option>
                  <option value="fullstack_ai">Full-Stack AI &amp; UX</option>
                  <option value="llm_eval">Automated LLM Evaluation</option>
                  <option value="data_engineering">Vector Search &amp; Data</option>
                  <option value="web_engineering">Web Engineering</option>
                </>
              ) : activeDivision === 'ceo' ? (
                <>
                  <option value="mrr">MRR &amp; Subscriptions</option>
                  <option value="pipeline">CRM Lead Pipeline</option>
                  <option value="handovers">Active Deliveries</option>
                  <option value="interns">Internship Pods</option>
                </>
              ) : (
                <>
                  <option value="AI Sales Agent">AI Sales Agent</option>
                  <option value="AI Customer Support Agent">AI Customer Support Agent</option>
                  <option value="AI Marketing Agent">AI Marketing Agent</option>
                  <option value="AI Research Agent">AI Research Agent</option>
                  <option value="AI Website Builder Agent">AI Website Builder Agent</option>
                  <option value="Business Websites">Business Websites</option>
                  <option value="E-commerce Websites">E-commerce Websites</option>
                  <option value="AI-powered Websites">AI-powered Websites</option>
                </>
              )}
            </select>
          </div>
        </div>

        {/* Input 3: Timeline / Sprint Date */}
        <div className="md:col-span-2 bg-slate-50 dark:bg-slate-850 p-2.5 rounded-xl border border-slate-200/60 dark:border-slate-750 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
          <div className="min-w-0 flex-1">
            <span className="text-[10px] font-medium text-slate-400 block uppercase tracking-wider">
              Deployment Window
            </span>
            <span className="text-xs font-bold text-slate-900 dark:text-white truncate block font-mono">
              Q4 2026 - Q1 2027
            </span>
          </div>
        </div>

        {/* Input 4: Enterprise Tier / Class */}
        <div className="md:col-span-3 bg-slate-50 dark:bg-slate-850 p-2.5 rounded-xl border border-slate-200/60 dark:border-slate-750 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <div className="flex-1 min-w-0">
            <span className="text-[10px] font-medium text-slate-400 block uppercase tracking-wider">
              Compliance &amp; SLA
            </span>
            <select
              value={selectedTier}
              onChange={(e) => onTierChange(e.target.value)}
              className="w-full bg-transparent text-xs font-bold text-slate-900 dark:text-white focus:outline-none cursor-pointer mt-0.5"
            >
              <option value="enterprise">Enterprise VPC (99.95% SLA)</option>
              <option value="soc2">SOC-2 Type II Certified</option>
              <option value="incubator">Student Capstone Pod</option>
            </select>
          </div>
        </div>

        {/* Action Button: Dark Search Icon like the reference image */}
        <div className="md:col-span-1 flex items-center justify-end">
          <button
            onClick={onQuickSearchSubmit}
            className="w-full h-11 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white flex items-center justify-center transition-transform active:scale-95 shadow-sm"
            title="Execute Filter Query"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>

      </div>
    </div>
  );
};
