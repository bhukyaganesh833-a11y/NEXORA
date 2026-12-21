import React from 'react';
import { DivisionId, UserRole } from '../../types';
import { 
  Building2, 
  GraduationCap, 
  Bot, 
  ArrowRight, 
  ShieldCheck, 
  Users, 
  Sparkles, 
  Workflow, 
  CheckCircle,
  Clock,
  Layers,
  Inbox,
  FileCheck,
  ChevronRight,
  BarChart3,
  Globe,
  DollarSign,
  Code2,
  Smartphone
} from 'lucide-react';

interface HomeHubProps {
  onSelectDivision: (div: DivisionId) => void;
  onOpenAssistant: () => void;
  enquiriesCount: number;
  leadsCount: number;
  handoversCount: number;
  applicationsCount: number;
  teamsCount: number;
  submissionsCount: number;
  currentRole: UserRole;
  onNewEnquiry: () => void;
  onNewApplication: () => void;
}

export const HomeHub: React.FC<HomeHubProps> = ({
  onSelectDivision,
  onOpenAssistant,
  enquiriesCount,
  leadsCount,
  handoversCount,
  applicationsCount,
  teamsCount,
  submissionsCount,
  currentRole,
  onNewEnquiry,
  onNewApplication,
}) => {
  return (
    <div className="space-y-6">
      {/* Top Welcome / Overview Hero Card */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs transition-colors">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-3 py-1 rounded-full border border-blue-200 dark:border-blue-800">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Building Smarter Digital Solutions 🚀</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white font-sans">
              Transforming Ideas Into <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 dark:from-blue-400 dark:via-indigo-300 dark:to-purple-400">Practical Digital Solutions</span>.
            </h1>

            <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm leading-relaxed">
              <strong>NEXORA AI</strong> is a technology company specializing in AI-powered software development, intelligent AI agents, website development, Android applications, custom software solutions, and business automation.
            </p>

            {/* 6 Core Specializations */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800/60 text-blue-700 dark:text-blue-300 text-[11px] font-medium">
                <Bot className="w-3 h-3 text-blue-600 dark:text-blue-400" /> AI-Powered Software
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-medium">
                <Sparkles className="w-3 h-3 text-indigo-600 dark:text-indigo-400" /> Intelligent AI Agents
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800/60 text-cyan-700 dark:text-cyan-300 text-[11px] font-medium">
                <Globe className="w-3 h-3 text-cyan-600 dark:text-cyan-400" /> Website Development
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-medium">
                <Smartphone className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> Android Applications
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800/60 text-purple-700 dark:text-purple-300 text-[11px] font-medium">
                <Code2 className="w-3 h-3 text-purple-600 dark:text-purple-400" /> Custom Software
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/60 text-amber-700 dark:text-amber-300 text-[11px] font-medium">
                <Workflow className="w-3 h-3 text-amber-600 dark:text-amber-400" /> Business Automation
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={() => onSelectDivision('ai_agent')}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-medium text-xs flex items-center gap-2 transition-all shadow-xs"
            >
              <Building2 className="w-4 h-4" />
              <span>AI Agent Division</span>
              <ArrowRight className="w-4 h-4 ml-0.5" />
            </button>

            <button
              onClick={() => onSelectDivision('internship')}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs flex items-center gap-2 transition-all shadow-xs"
            >
              <GraduationCap className="w-4 h-4" />
              <span>Internship Division</span>
              <ArrowRight className="w-4 h-4 ml-0.5" />
            </button>

            <button
              onClick={() => onSelectDivision('ceo')}
              className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-medium text-xs flex items-center gap-2 transition-all shadow-xs"
            >
              <BarChart3 className="w-4 h-4" />
              <span>CEO Dashboard</span>
              <ArrowRight className="w-4 h-4 ml-0.5" />
            </button>
          </div>
        </div>

        {/* Real Live Metrics Strip matching reference UI stats */}
        <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-slate-50 dark:bg-slate-850 border border-slate-200/60 dark:border-slate-800 rounded-xl p-4">
            <span className="text-[11px] text-slate-400 block mb-1">Customer Inquiries</span>
            <span className="text-2xl font-bold font-mono text-slate-900 dark:text-white tabular-nums">{enquiriesCount}</span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">Real inbound queue</span>
          </div>

          <div className="bg-slate-50 dark:bg-slate-850 border border-slate-200/60 dark:border-slate-800 rounded-xl p-4">
            <span className="text-[11px] text-slate-400 block mb-1">Active CRM Leads</span>
            <span className="text-2xl font-bold font-mono text-blue-600 dark:text-blue-400 tabular-nums">{leadsCount}</span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">Commercial pipeline</span>
          </div>

          <div className="bg-slate-50 dark:bg-slate-850 border border-slate-200/60 dark:border-slate-800 rounded-xl p-4">
            <span className="text-[11px] text-slate-400 block mb-1">Student Applicants</span>
            <span className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">{applicationsCount}</span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">Fellowship candidate pool</span>
          </div>

          <div className="bg-slate-50 dark:bg-slate-850 border border-slate-200/60 dark:border-slate-800 rounded-xl p-4">
            <span className="text-[11px] text-slate-400 block mb-1">Collaborative Pods</span>
            <span className="text-2xl font-bold font-mono text-purple-600 dark:text-purple-400 tabular-nums">{teamsCount}</span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">Active sprint cohorts</span>
          </div>
        </div>
      </section>

      {/* Division Itinerary Feature Cards (Like the horizontal British Rail / Eurostar cards) */}
      <section className="space-y-4">
        {/* Division 1: AI AGENT DIVISION Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 shadow-xs hover:shadow-md transition-all">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-950 flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-2xs">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <span className="text-base font-bold text-slate-900 dark:text-white">
                  Division 01: AI Agent Commercial &amp; Engineering Operations
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 block">
                  Autonomous enterprise agent deployments, lead CRM records, and technical handovers
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-mono px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-semibold">
                SLA 99.95% Availability
              </span>
            </div>
          </div>

          {/* Horizontal Workflow Line */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center py-6">
            <div className="lg:col-span-8 space-y-4">
              <div className="relative flex items-center justify-between">
                <div className="absolute left-3 right-3 top-2.5 h-0.5 bg-slate-200 dark:bg-slate-700 -z-0" />

                <div className="relative z-10 text-center">
                  <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] mx-auto">1</div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block mt-1">Inquiry Intake</span>
                  <span className="text-[10px] text-slate-400">Queue Triage</span>
                </div>

                <div className="relative z-10 text-center">
                  <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] mx-auto">2</div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block mt-1">CRM Pipeline</span>
                  <span className="text-[10px] text-slate-400">Stage Qualification</span>
                </div>

                <div className="relative z-10 text-center">
                  <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] mx-auto">3</div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block mt-1">AI Proposal</span>
                  <span className="text-[10px] text-slate-400">Gemini Sales Copilot</span>
                </div>

                <div className="relative z-10 text-center">
                  <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] mx-auto">4</div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block mt-1">Handover</span>
                  <span className="text-[10px] text-slate-400">VPC &amp; SOC2 Gate</span>
                </div>
              </div>

              {/* Capabilities chips */}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">Autonomous Inquiries</span>
                <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">B2B CRM Pipeline</span>
                <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">Product Specifications</span>
                <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">Engineering Sign-Offs</span>
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col sm:items-end justify-center space-y-3 pt-3 lg:pt-0 lg:border-l lg:border-slate-100 dark:lg:border-slate-800 lg:pl-6">
              <div>
                <span className="text-[11px] text-slate-400 block sm:text-right">Enterprise Base Tier</span>
                <span className="text-2xl font-bold font-mono text-slate-900 dark:text-white tabular-nums sm:text-right block">
                  $4,500<span className="text-xs font-normal text-slate-400">/mo</span>
                </span>
                <span className="text-[10px] text-slate-400 font-mono sm:text-right block">
                  Includes 24/7 autonomous monitoring
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={onNewEnquiry}
                  className="px-3.5 py-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-300 text-xs font-semibold transition-colors"
                >
                  + New Enquiry
                </button>

                <button
                  onClick={() => onSelectDivision('ai_agent')}
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-medium text-xs transition-colors shadow-xs"
                >
                  Select Division
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Division 2: STUDENT INTERNSHIP DIVISION Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 shadow-xs hover:shadow-md transition-all">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shadow-2xs">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <span className="text-base font-bold text-slate-900 dark:text-white">
                  Division 02: Student AI Internship &amp; Talent Incubator
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 block">
                  Fellowship intake, collaborative pods, staff AI mentors, and rubric reviews
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-mono px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-semibold">
                4 Specialized Disciplines
              </span>
            </div>
          </div>

          {/* Horizontal Workflow Line */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center py-6">
            <div className="lg:col-span-8 space-y-4">
              <div className="relative flex items-center justify-between">
                <div className="absolute left-3 right-3 top-2.5 h-0.5 bg-slate-200 dark:bg-slate-700 -z-0" />

                <div className="relative z-10 text-center">
                  <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] mx-auto">1</div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block mt-1">Application</span>
                  <span className="text-[10px] text-slate-400">Intake &amp; GitHub</span>
                </div>

                <div className="relative z-10 text-center">
                  <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] mx-auto">2</div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block mt-1">Pod Form</span>
                  <span className="text-[10px] text-slate-400">Collaborative Team</span>
                </div>

                <div className="relative z-10 text-center">
                  <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] mx-auto">3</div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block mt-1">Sprint Tasks</span>
                  <span className="text-[10px] text-slate-400">Milestone Code</span>
                </div>

                <div className="relative z-10 text-center">
                  <div className="w-5 h-5 rounded-full bg-purple-600 text-white flex items-center justify-center text-[10px] mx-auto">4</div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block mt-1">Certification</span>
                  <span className="text-[10px] text-slate-400">Mentor Rubric</span>
                </div>
              </div>

              {/* Capabilities chips */}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">Candidate Admissions</span>
                <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">Student Pods</span>
                <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">1-on-1 Office Hours</span>
                <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">Calibrated Rubrics</span>
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col sm:items-end justify-center space-y-3 pt-3 lg:pt-0 lg:border-l lg:border-slate-100 dark:lg:border-slate-800 lg:pl-6">
              <div>
                <span className="text-[11px] text-slate-400 block sm:text-right">Curriculum Sprint Units</span>
                <span className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400 tabular-nums sm:text-right block">
                  100% Free
                </span>
                <span className="text-[10px] text-slate-400 font-mono sm:text-right block">
                  Full scholarship &amp; mentorship
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={onNewApplication}
                  className="px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950 dark:text-emerald-300 text-xs font-semibold transition-colors"
                >
                  + Apply
                </button>

                <button
                  onClick={() => onSelectDivision('internship')}
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-medium text-xs transition-colors shadow-xs"
                >
                  Select Division
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* CEO & Executive Command Center Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 shadow-xs hover:shadow-md transition-all">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-950 flex items-center justify-center text-amber-600 dark:text-amber-400 shadow-2xs">
                <BarChart3 className="w-5 h-5" />
              </div>
              <div>
                <span className="text-base font-bold text-slate-900 dark:text-white">
                  CEO Executive Command Center &amp; Business Analytics
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 block">
                  Cross-division intelligence, MRR/ARR financial health, subscription tiers, and project delivery velocity
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-mono px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-semibold">
                Consolidated Telemetry
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center py-6">
            <div className="lg:col-span-8 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="bg-slate-50 dark:bg-slate-850 p-3 rounded-xl border border-slate-200/60 dark:border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase font-mono">Financial Model</span>
                  <span className="font-bold text-slate-900 dark:text-white text-xs block mt-0.5">3 Subscription Tiers</span>
                  <span className="text-[10px] text-slate-500">Free, Premium, Pro</span>
                </div>
                <div className="bg-slate-50 dark:bg-slate-850 p-3 rounded-xl border border-slate-200/60 dark:border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase font-mono">Autonomous Fleet</span>
                  <span className="font-bold text-slate-900 dark:text-white text-xs block mt-0.5">5 AI Agents</span>
                  <span className="text-[10px] text-slate-500">Sales, Support, Mktg</span>
                </div>
                <div className="bg-slate-50 dark:bg-slate-850 p-3 rounded-xl border border-slate-200/60 dark:border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase font-mono">Web Services</span>
                  <span className="font-bold text-slate-900 dark:text-white text-xs block mt-0.5">7 Offerings</span>
                  <span className="text-[10px] text-slate-500">B2B, E-comm, Custom</span>
                </div>
                <div className="bg-slate-50 dark:bg-slate-850 p-3 rounded-xl border border-slate-200/60 dark:border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase font-mono">Compliance</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 text-xs block mt-0.5">Zero Fake Data</span>
                  <span className="text-[10px] text-slate-500">Strict Audit Trail</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col sm:items-end justify-center space-y-3 pt-3 lg:pt-0 lg:border-l lg:border-slate-100 dark:lg:border-slate-800 lg:pl-6">
              <div>
                <span className="text-[11px] text-slate-400 block sm:text-right">Executive Single Pane</span>
                <span className="text-xl font-bold font-mono text-slate-900 dark:text-white sm:text-right block">
                  Real-Time Analytics
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => onSelectDivision('ceo')}
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-amber-600 dark:hover:bg-amber-500 text-white font-medium text-xs transition-colors shadow-xs"
                >
                  Open CEO Dashboard
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
