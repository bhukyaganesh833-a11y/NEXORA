import React, { useState, useEffect, useMemo } from 'react';
import {
  Calculator,
  Sparkles,
  TrendingUp,
  DollarSign,
  Clock,
  Layers,
  ShieldCheck,
  Bot,
  Database,
  Code2,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ArrowRight,
  RefreshCw,
  X,
  Sliders,
  Check,
  Zap
} from 'lucide-react';
import { ProjectCategory, ProjectCostEstimate } from '../../types';
import { GeminiService } from '../../services/gemini';
import { StorageService } from '../../services/storage';

interface ProjectCostCalculatorProps {
  initialTitle?: string;
  initialCategory?: ProjectCategory;
  initialDescription?: string;
  initialRequirements?: string[] | string;
  initialTimeline?: string;
  projectId?: string;
  variant?: 'modal' | 'embedded';
  onApplyEstimate?: (applied: {
    budgetTier: string;
    timeline: string;
    estimate: ProjectCostEstimate;
  }) => void;
  onClose?: () => void;
}

export const ProjectCostCalculator: React.FC<ProjectCostCalculatorProps> = ({
  initialTitle = '',
  initialCategory = 'Web Application',
  initialDescription = '',
  initialRequirements = [],
  initialTimeline = '6 Weeks',
  projectId,
  variant = 'modal',
  onApplyEstimate,
  onClose,
}) => {
  // Input parameters
  const [title, setTitle] = useState(initialTitle);
  const [category, setCategory] = useState<ProjectCategory>(initialCategory);
  const [description, setDescription] = useState(initialDescription);
  const [requirementsText, setRequirementsText] = useState(() => {
    if (Array.isArray(initialRequirements)) {
      return initialRequirements.join('\n');
    }
    return initialRequirements || '';
  });

  // Interactive complexity sliders & options
  const [uiScreens, setUiScreens] = useState<number>(8);
  const [apiEndpoints, setApiEndpoints] = useState<number>(12);
  const [securityLevel, setSecurityLevel] = useState<'basic' | 'standard' | 'enterprise'>('standard');
  const [aiTier, setAiTier] = useState<'none' | 'basic' | 'advanced' | 'custom'>('advanced');
  const [databaseScale, setDatabaseScale] = useState<'standard' | 'high_throughput' | 'multi_region'>('standard');

  // Calculation state
  const [isCalculating, setIsCalculating] = useState(false);
  const [estimate, setEstimate] = useState<ProjectCostEstimate | null>(null);
  const [calcSource, setCalcSource] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [appliedSuccess, setAppliedSuccess] = useState(false);
  const [activeTab, setActiveTab] = useState<'calculator' | 'breakdown' | 'drivers'>('calculator');

  // Load existing estimate if project already has one
  useEffect(() => {
    if (projectId) {
      const proj = StorageService.getSoftwareProjects().find((p) => p.id === projectId);
      if (proj?.costEstimate) {
        setEstimate(proj.costEstimate);
        setCalcSource('Saved Project Estimate');
      }
    }
  }, [projectId]);

  // Sync initial parameters when opened
  useEffect(() => {
    if (initialTitle) setTitle(initialTitle);
    if (initialCategory) setCategory(initialCategory);
    if (initialDescription) setDescription(initialDescription);
    if (initialRequirements) {
      const text = Array.isArray(initialRequirements)
        ? initialRequirements.join('\n')
        : initialRequirements;
      setRequirementsText(text);
      // Auto-set sliders based on initial requirements density
      const reqLines = text.split('\n').filter((r) => r.trim().length > 0);
      if (reqLines.length > 0) {
        setUiScreens(Math.min(30, Math.max(5, reqLines.length + 3)));
        setApiEndpoints(Math.min(40, Math.max(8, reqLines.length * 2)));
      }
    }
  }, [initialTitle, initialCategory, initialDescription, initialRequirements]);

  // Categories list
  const categories: ProjectCategory[] = [
    'Web Application',
    'Enterprise SaaS',
    'AI & ML Platform',
    'Mobile Application',
    'E-Commerce',
    'Cloud API & Backend',
    'Custom Software',
  ];

  // Perform AI Calculation
  const handleCalculateEstimate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsCalculating(true);
    setErrorMsg(null);
    setAppliedSuccess(false);

    const parsedRequirements = requirementsText
      .split('\n')
      .map((r) => r.trim())
      .filter((r) => r.length > 0);

    try {
      const result = await GeminiService.estimateProjectCost({
        title: title.trim() || 'Software Project Solution',
        category,
        description: description.trim(),
        requirements: parsedRequirements,
        targetTimeline: initialTimeline,
        complexityInputs: {
          uiScreens,
          apiEndpoints,
          securityLevel,
          aiTier,
          databaseScale,
        },
      });

      if (result.success && result.estimate) {
        setEstimate(result.estimate);
        setCalcSource(result.source || 'Gemini AI Estimation Engine');
      } else {
        throw new Error(result.error || 'Failed to compute estimate');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Calculation request failed. Using algorithmic estimator fallback.');
    } finally {
      setIsCalculating(false);
    }
  };

  // Run initial calculation automatically if no estimate exists
  useEffect(() => {
    if (!estimate && (title || requirementsText)) {
      handleCalculateEstimate();
    }
  }, []);

  const handleApplyEstimate = () => {
    if (!estimate) return;

    const formattedBudget = `$${estimate.estimatedMinBudget.toLocaleString()} - $${estimate.estimatedMaxBudget.toLocaleString()} (Target: $${estimate.estimatedTargetBudget.toLocaleString()}) · ${estimate.complexityLevel} Complexity`;
    const formattedTimeline = `${estimate.estimatedDurationWeeks} Weeks`;

    // Persist to project if projectId exists
    if (projectId) {
      StorageService.updateSoftwareProject(projectId, {
        budgetTier: formattedBudget,
        targetTimeline: formattedTimeline,
        costEstimate: estimate,
      });
      window.dispatchEvent(new Event('nexora-storage-updated'));
    }

    if (onApplyEstimate) {
      onApplyEstimate({
        budgetTier: formattedBudget,
        timeline: formattedTimeline,
        estimate,
      });
    }

    setAppliedSuccess(true);
    setTimeout(() => {
      setAppliedSuccess(false);
      if (onClose && variant === 'modal') {
        onClose();
      }
    }, 1200);
  };

  // Quick preset helper
  const applyPreset = (preset: 'mvp' | 'standard' | 'enterprise') => {
    if (preset === 'mvp') {
      setUiScreens(5);
      setApiEndpoints(6);
      setSecurityLevel('basic');
      setAiTier('basic');
      setDatabaseScale('standard');
    } else if (preset === 'standard') {
      setUiScreens(12);
      setApiEndpoints(16);
      setSecurityLevel('standard');
      setAiTier('advanced');
      setDatabaseScale('standard');
    } else if (preset === 'enterprise') {
      setUiScreens(24);
      setApiEndpoints(32);
      setSecurityLevel('enterprise');
      setAiTier('custom');
      setDatabaseScale('high_throughput');
    }
  };

  const complexityBadgeStyle = useMemo(() => {
    if (!estimate) return 'bg-slate-800 text-slate-300 border-slate-700';
    switch (estimate.complexityLevel) {
      case 'Enterprise':
        return 'bg-purple-950/80 text-purple-300 border-purple-700';
      case 'High':
        return 'bg-amber-950/80 text-amber-300 border-amber-700';
      case 'Medium':
        return 'bg-cyan-950/80 text-cyan-300 border-cyan-700';
      case 'Low':
      default:
        return 'bg-emerald-950/80 text-emerald-300 border-emerald-700';
    }
  }, [estimate]);

  const content = (
    <div className="space-y-5 text-slate-200">
      {/* Top Banner / Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-purple-900/30 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-cyan-950 text-cyan-400 border border-cyan-800/60">
              <Calculator className="w-4 h-4" />
            </span>
            <span className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 font-bold bg-cyan-950/50 px-2 py-0.5 rounded border border-cyan-800/40">
              AI ESTIMATION CALCULATOR
            </span>
            {calcSource && (
              <span className="text-[9px] font-mono text-purple-300 bg-purple-950/60 px-2 py-0.5 rounded border border-purple-800/40 truncate max-w-[200px]">
                {calcSource}
              </span>
            )}
          </div>
          <h2 className="text-base sm:text-lg font-bold text-white mt-1">
            Upfront Project Cost &amp; Complexity Estimator
          </h2>
          <p className="text-xs text-slate-400">
            Intelligent algorithmic &amp; Gemini AI budget projection based on architecture tiers, screen density, and security scopes.
          </p>
        </div>

        {variant === 'modal' && onClose && (
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg bg-slate-900 border border-slate-800 self-end sm:self-center"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-amber-950/50 border border-amber-800/60 text-xs text-amber-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg(null)} className="text-amber-300 hover:text-white text-[10px]">
            Dismiss
          </button>
        </div>
      )}

      {/* Main 2-Column Layout: Controls on Left (5 cols) & Calculated Estimate on Right (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        
        {/* Left Column: Scope & Complexity Tuning Parameters */}
        <div className="lg:col-span-6 space-y-4 bg-[#070b1c] border border-purple-900/30 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between border-b border-purple-900/30 pb-2.5">
            <h3 className="text-xs font-bold text-white uppercase font-mono flex items-center gap-2">
              <Sliders className="w-3.5 h-3.5 text-cyan-400" />
              <span>Complexity Inputs</span>
            </h3>

            {/* Quick Presets */}
            <div className="flex items-center gap-1 text-[10px] font-mono">
              <span className="text-slate-500 mr-1">Presets:</span>
              <button
                type="button"
                onClick={() => applyPreset('mvp')}
                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                MVP
              </button>
              <button
                type="button"
                onClick={() => applyPreset('standard')}
                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300"
              >
                Standard
              </button>
              <button
                type="button"
                onClick={() => applyPreset('enterprise')}
                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-purple-300"
              >
                Enterprise
              </button>
            </div>
          </div>

          <div className="space-y-3.5 text-xs">
            {/* Category */}
            <div>
              <label className="font-semibold text-slate-300 block mb-1">Architecture Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProjectCategory)}
                className="w-full px-3 py-2 bg-[#040714] border border-purple-900/40 rounded-xl text-white focus:outline-none focus:border-cyan-500"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Slider 1: UI Screens */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                  <Code2 className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Frontend Screens &amp; Views</span>
                </label>
                <span className="font-mono text-cyan-300 font-bold bg-cyan-950/70 px-2 py-0.5 rounded border border-cyan-800">
                  {uiScreens} {uiScreens === 1 ? 'Screen' : 'Screens'}
                </span>
              </div>
              <input
                type="range"
                min="2"
                max="40"
                step="1"
                value={uiScreens}
                onChange={(e) => setUiScreens(Number(e.target.value))}
                className="w-full accent-cyan-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-0.5">
                <span>Minimal (2-4)</span>
                <span>Standard (8-16)</span>
                <span>Large SaaS (25-40)</span>
              </div>
            </div>

            {/* Slider 2: API Endpoints */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Backend REST APIs / Routers</span>
                </label>
                <span className="font-mono text-emerald-300 font-bold bg-emerald-950/70 px-2 py-0.5 rounded border border-emerald-800">
                  {apiEndpoints} Endpoints
                </span>
              </div>
              <input
                type="range"
                min="4"
                max="60"
                step="2"
                value={apiEndpoints}
                onChange={(e) => setApiEndpoints(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-0.5">
                <span>CRUD Core (4-8)</span>
                <span>Microservices (16-30)</span>
                <span>Enterprise (45-60)</span>
              </div>
            </div>

            {/* Security Level Selector */}
            <div>
              <label className="font-semibold text-slate-300 block mb-1.5 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                <span>Security &amp; Compliance Level</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'basic', label: 'Basic', desc: 'Standard SSL & Auth' },
                  { id: 'standard', label: 'Standard', desc: 'OAuth + RBAC + Audit' },
                  { id: 'enterprise', label: 'Enterprise', desc: 'SOC-2 / HIPAA / KMS' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSecurityLevel(item.id as any)}
                    className={`p-2 rounded-xl border text-left transition-all ${
                      securityLevel === item.id
                        ? 'bg-blue-950/60 border-blue-500 text-white shadow-xs'
                        : 'bg-[#040714] border-purple-900/30 text-slate-400 hover:border-purple-800'
                    }`}
                  >
                    <div className="font-bold text-[11px] text-white">{item.label}</div>
                    <div className="text-[9px] text-slate-400 truncate">{item.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* AI Integration Tier */}
            <div>
              <label className="font-semibold text-slate-300 block mb-1.5 flex items-center gap-1.5">
                <Bot className="w-3.5 h-3.5 text-purple-400" />
                <span>AI &amp; Agentic Capabilities</span>
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { id: 'none', label: 'None' },
                  { id: 'basic', label: 'Prompting' },
                  { id: 'advanced', label: 'RAG / Agents' },
                  { id: 'custom', label: 'Custom LLM' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setAiTier(item.id as any)}
                    className={`py-1.5 px-2 rounded-xl border text-center transition-all ${
                      aiTier === item.id
                        ? 'bg-purple-950/70 border-purple-500 text-white font-bold'
                        : 'bg-[#040714] border-purple-900/30 text-slate-400 hover:border-purple-800 text-[11px]'
                    }`}
                  >
                    <span className="text-[10px] block truncate">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Declared Requirements Text */}
            <div>
              <label className="font-semibold text-slate-300 block mb-1 flex items-center justify-between">
                <span>Declared Requirements Scope</span>
                <span className="text-[10px] font-mono text-slate-400">
                  {requirementsText.split('\n').filter((r) => r.trim()).length} declared
                </span>
              </label>
              <textarea
                rows={3}
                placeholder="Declare key requirements (1 per line) to factor into estimation..."
                value={requirementsText}
                onChange={(e) => setRequirementsText(e.target.value)}
                className="w-full px-3 py-2 bg-[#040714] border border-purple-900/40 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 resize-none font-mono text-[11px]"
              />
            </div>

            <button
              type="button"
              onClick={() => handleCalculateEstimate()}
              disabled={isCalculating}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 via-indigo-600 to-purple-600 hover:from-cyan-500 hover:to-purple-500 text-white font-semibold text-xs shadow-lg shadow-purple-900/30 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              {isCalculating ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Calculating with AI...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                  <span>Recalculate with AI Engine</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Column: Calculated Upfront Estimate & Cost Breakdown */}
        <div className="lg:col-span-6 space-y-4">
          {estimate ? (
            <div className="space-y-4">
              {/* Hero Budget Card */}
              <div className="p-5 rounded-2xl bg-gradient-to-br from-[#0c1330] via-[#090d24] to-[#050714] border border-cyan-500/40 shadow-xl space-y-4">
                <div className="flex items-center justify-between">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border ${complexityBadgeStyle}`}>
                    {estimate.complexityLevel} Complexity
                  </span>
                  <div className="flex items-center gap-1.5 text-xs font-mono text-slate-400">
                    <Clock className="w-3.5 h-3.5 text-cyan-400" />
                    <span className="text-white font-semibold">{estimate.estimatedDurationWeeks} Weeks</span>
                    <span>timeline</span>
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block mb-0.5">
                    Estimated Budget Range (USD)
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                      ${estimate.estimatedMinBudget.toLocaleString()} – ${estimate.estimatedMaxBudget.toLocaleString()}
                    </span>
                  </div>
                  <div className="text-xs text-cyan-300 mt-1 flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5" />
                    <span>Target Median: <strong>${estimate.estimatedTargetBudget.toLocaleString()}</strong> ({estimate.currency})</span>
                  </div>
                </div>

                {/* Complexity Score Indicator */}
                <div className="space-y-1.5 pt-2 border-t border-purple-900/30">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-slate-400">Complexity Index:</span>
                    <span className="text-white font-bold">{estimate.complexityScore} / 100</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 via-cyan-500 to-purple-500 transition-all duration-500"
                      style={{ width: `${Math.min(100, Math.max(10, estimate.complexityScore))}%` }}
                    />
                  </div>
                </div>

                {/* Apply Button */}
                <button
                  type="button"
                  onClick={handleApplyEstimate}
                  className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                    appliedSuccess
                      ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/40'
                      : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-lg shadow-emerald-900/30'
                  }`}
                >
                  {appliedSuccess ? (
                    <>
                      <Check className="w-4 h-4 text-white" />
                      <span>Applied to Project Intake!</span>
                    </>
                  ) : (
                    <>
                      <ArrowRight className="w-4 h-4" />
                      <span>Apply Estimate to Project Budget &amp; Timeline</span>
                    </>
                  )}
                </button>
              </div>

              {/* Cost Breakdown Cards */}
              <div className="p-4 rounded-2xl bg-[#070b1c] border border-purple-900/30 space-y-3">
                <h4 className="text-xs font-mono font-bold text-slate-300 uppercase flex items-center justify-between">
                  <span>Transparent Cost Allocation</span>
                  <span className="text-[10px] text-slate-500 font-normal">Based on ${estimate.estimatedTargetBudget.toLocaleString()} target</span>
                </h4>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-[#040714] border border-cyan-900/40">
                    <span className="text-[10px] text-cyan-400 font-mono block">Frontend UI</span>
                    <span className="text-sm font-bold text-white">${estimate.breakdown.frontendDevelopment.toLocaleString()}</span>
                    <span className="text-[9px] text-slate-500 block">Components &amp; Views</span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-[#040714] border border-emerald-900/40">
                    <span className="text-[10px] text-emerald-400 font-mono block">Backend &amp; APIs</span>
                    <span className="text-sm font-bold text-white">${estimate.breakdown.backendDevelopment.toLocaleString()}</span>
                    <span className="text-[9px] text-slate-500 block">Routers &amp; Schemas</span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-[#040714] border border-purple-900/40">
                    <span className="text-[10px] text-purple-400 font-mono block">AI &amp; Tokens</span>
                    <span className="text-sm font-bold text-white">${estimate.breakdown.aiAndModelTokens.toLocaleString()}</span>
                    <span className="text-[9px] text-slate-500 block">Gemini Execution</span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-[#040714] border border-pink-900/40">
                    <span className="text-[10px] text-pink-400 font-mono block">QA &amp; Testing</span>
                    <span className="text-sm font-bold text-white">${estimate.breakdown.qaAndTesting.toLocaleString()}</span>
                    <span className="text-[9px] text-slate-500 block">Automated Harness</span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-[#040714] border border-blue-900/40 col-span-2 sm:col-span-1">
                    <span className="text-[10px] text-blue-400 font-mono block">Cloud &amp; DevOps</span>
                    <span className="text-sm font-bold text-white">${estimate.breakdown.cloudInfraAndDevops.toLocaleString()}</span>
                    <span className="text-[9px] text-slate-500 block">Deployment Infra</span>
                  </div>
                </div>

                {/* Proportional Segmented Visual Bar */}
                <div className="w-full h-2.5 rounded-full overflow-hidden flex bg-slate-800">
                  <div title="Frontend" className="bg-cyan-500 h-full" style={{ width: '35%' }} />
                  <div title="Backend" className="bg-emerald-500 h-full" style={{ width: '30%' }} />
                  <div title="AI & Tokens" className="bg-purple-500 h-full" style={{ width: '15%' }} />
                  <div title="QA & Testing" className="bg-pink-500 h-full" style={{ width: '12%' }} />
                  <div title="DevOps" className="bg-blue-500 h-full" style={{ width: '8%' }} />
                </div>
              </div>

              {/* Complexity Drivers & Analysis */}
              <div className="p-4 rounded-2xl bg-[#070b1c] border border-purple-900/30 space-y-2.5">
                <h4 className="text-xs font-mono font-bold text-slate-300 uppercase">
                  Identified Complexity Drivers
                </h4>
                <div className="space-y-2">
                  {estimate.complexityFactors.map((f, idx) => (
                    <div key={idx} className="p-2.5 rounded-xl bg-[#040714] border border-purple-900/20 text-xs">
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="font-semibold text-white">{f.factor}</span>
                        <span className={`text-[9px] font-mono px-1.5 py-0.2 rounded border ${
                          f.impact === 'High'
                            ? 'bg-red-950/60 text-red-300 border-red-800'
                            : f.impact === 'Medium'
                            ? 'bg-amber-950/60 text-amber-300 border-amber-800'
                            : 'bg-emerald-950/60 text-emerald-300 border-emerald-800'
                        }`}>
                          {f.impact} Impact
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">{f.explanation}</p>
                    </div>
                  ))}
                </div>

                {estimate.summary && (
                  <p className="text-[11px] text-slate-400 italic pt-1 border-t border-purple-900/20">
                    "{estimate.summary}"
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="p-12 text-center bg-[#070b1c] border border-purple-900/30 rounded-2xl space-y-3">
              <Calculator className="w-10 h-10 text-cyan-400 mx-auto animate-pulse" />
              <h3 className="text-sm font-bold text-white">Ready to Estimate</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Tweak the complexity sliders on the left or click "Recalculate with AI Engine" to generate upfront budget projections.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (variant === 'embedded') {
    return content;
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#0b1022] border border-purple-500/40 rounded-2xl w-full max-w-4xl p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto animate-fade-in">
        {content}
      </div>
    </div>
  );
};
export default ProjectCostCalculator;
