import React, { useState } from 'react';
import { LeadRecord, ProductItem, SalesCopilotResult } from '../../types';
import { GeminiService } from '../../services/gemini';
import { StorageService } from '../../services/storage';
import { 
  Sparkles, 
  Bot, 
  CheckCircle, 
  TrendingUp, 
  Clock, 
  FileText, 
  Loader2, 
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

interface SalesAssistantProps {
  initialLead?: LeadRecord | null;
  initialProduct?: ProductItem | null;
  onLeadCreatedOrUpdated: () => void;
}

export const SalesAssistant: React.FC<SalesAssistantProps> = ({
  initialLead,
  initialProduct,
  onLeadCreatedOrUpdated,
}) => {
  const [companyName, setCompanyName] = useState(initialLead?.companyName || '');
  const [industry, setIndustry] = useState('Enterprise Financial & B2B Services');
  const [painPoints, setPainPoints] = useState(
    initialLead?.requirements || 'High human triage latency, fragmented CRM records, and slow escalation handoffs.'
  );
  const [budgetRange, setBudgetRange] = useState(
    initialLead ? `$${initialLead.estimatedValue.toLocaleString()} contract` : '$25,000 - $50,000 / month'
  );
  const [timeline, setTimeline] = useState('Within 45 days');
  const [preferredSolutions, setPreferredSolutions] = useState(
    initialProduct?.name || 'NEXORA Autonomous Customer Operations Engine'
  );

  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<SalesCopilotResult | null>(null);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  React.useEffect(() => {
    if (initialLead) {
      setCompanyName(initialLead.companyName);
      setPainPoints(initialLead.requirements);
      setBudgetRange(`$${initialLead.estimatedValue.toLocaleString()} contract`);
    }
  }, [initialLead]);

  React.useEffect(() => {
    if (initialProduct) {
      setPreferredSolutions(initialProduct.name);
    }
  }, [initialProduct]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setResult(null);
    setSaveSuccessMsg(null);
    setErrorMsg(null);

    try {
      const res = await GeminiService.getSalesAssistance({
        companyName,
        industry,
        painPoints,
        budgetRange,
        timeline,
        preferredSolutions,
      });

      if (res.success && res.recommendation) {
        setResult(res.recommendation);
      } else {
        setErrorMsg('Unable to generate sales brief. Please verify prospect details.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to generate AI sales recommendation.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveToCRM = () => {
    if (!result) return;

    if (initialLead) {
      StorageService.addLeadActivity(
        initialLead.id,
        `AI Sales Proposal generated: ${result.executiveSummary.slice(0, 100)}...`,
        'AI Sales Copilot'
      );
      setSaveSuccessMsg(`Proposal attached to existing lead "${initialLead.companyName}".`);
    } else {
      StorageService.addLead({
        companyName: companyName || 'Prospective Account',
        contactPerson: 'Commercial Procurement Lead',
        email: 'procurement@' + (companyName ? companyName.toLowerCase().replace(/\s+/g, '') + '.com' : 'client.com'),
        phone: '',
        stage: 'proposal',
        estimatedValue: 45000,
        requirements: `AI Copilot Generated Proposal: ${result.executiveSummary}`,
        assignedAgent: 'AI Commercial Specialist',
        handoverStatus: 'pending',
      });
      setSaveSuccessMsg(`New CRM Lead registered for "${companyName}" in Proposal stage!`);
    }

    onLeadCreatedOrUpdated();
    setTimeout(() => setSaveSuccessMsg(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white font-sans flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <span>AI Sales Intelligence &amp; Proposal Architect</span>
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Synthesize client pain points, match NEXORA autonomous agent architectures, calculate ROI, and draft commercial proposals using Gemini AI.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Input Configuration (5 Cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <span className="text-xs font-bold text-slate-900 dark:text-white">Prospect Requirements</span>
            {initialLead && (
              <span className="text-[11px] font-mono text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-0.5 rounded-full border border-blue-200 dark:border-blue-800 font-semibold">
                Linked: {initialLead.companyName}
              </span>
            )}
          </div>

          <form onSubmit={handleGenerate} className="space-y-3.5 text-xs">
            <div>
              <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Company / Account Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Sovereign Healthcare"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Industry</label>
                <input
                  type="text"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Deployment Timeline</label>
                <input
                  type="text"
                  value={timeline}
                  onChange={(e) => setTimeline(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Budget Expectation / Tier</label>
              <input
                type="text"
                value={budgetRange}
                onChange={(e) => setBudgetRange(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Target Solutions</label>
              <input
                type="text"
                value={preferredSolutions}
                onChange={(e) => setPreferredSolutions(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Operational Pain Points &amp; Objectives</label>
              <textarea
                rows={3}
                required
                value={painPoints}
                onChange={(e) => setPainPoints(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
              />
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/40 text-xs text-rose-200 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading || !companyName}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-medium text-xs flex items-center justify-center gap-2 transition-all disabled:opacity-50 shadow-xs"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Synthesizing Architecture &amp; ROI...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-blue-300" />
                  <span>Generate AI Sales Brief &amp; Proposal</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Output Viewport (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          {!result && !isLoading && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-12 text-center space-y-3 shadow-xs">
              <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
                <Bot className="w-6 h-6" />
              </div>
              <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
                Awaiting Prospect Input
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                Provide client criteria on the left to invoke Gemini AI for multi-agent architecture recommendations, ROI payback modeling, and implementation timelines.
              </p>
            </div>
          )}

          {isLoading && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-12 text-center space-y-4 shadow-xs">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
              <p className="text-xs text-slate-600 dark:text-slate-300 font-mono">
                Running Gemini model inference on enterprise requirements...
              </p>
            </div>
          )}

          {result && !isLoading && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 space-y-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <span className="text-[11px] font-mono text-blue-600 dark:text-blue-400 uppercase tracking-wider block font-bold">
                    AI Solutions Brief
                  </span>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white font-sans">
                    Architecture Proposal for {companyName}
                  </h3>
                </div>

                <button
                  onClick={handleSaveToCRM}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Attach / Save to CRM Lead</span>
                </button>
              </div>

              {saveSuccessMsg && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 dark:bg-emerald-950/70 dark:border-emerald-800 dark:text-emerald-300 text-xs rounded-xl flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                  <span>{saveSuccessMsg}</span>
                </div>
              )}

              {/* Executive Summary */}
              <div className="space-y-1 text-xs">
                <span className="text-slate-400 font-mono text-[11px] uppercase tracking-wider block">
                  Executive Summary
                </span>
                <p className="text-slate-800 dark:text-slate-200 leading-relaxed bg-slate-50 dark:bg-slate-850 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800">
                  {result.executiveSummary}
                </p>
              </div>

              {/* Recommended Agents & ROI */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-2">
                  <span className="text-blue-600 dark:text-blue-400 font-mono text-[11px] uppercase tracking-wider block flex items-center gap-1 font-bold">
                    <Bot className="w-3.5 h-3.5" />
                    Recommended Agent Fleet
                  </span>
                  <ul className="space-y-1.5 text-slate-700 dark:text-slate-300">
                    {result.recommendedAgents.map((agent, i) => (
                      <li key={i} className="flex items-start gap-1.5 text-[11px]">
                        <CheckCircle className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                        <span>{agent}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-2">
                  <span className="text-emerald-600 dark:text-emerald-400 font-mono text-[11px] uppercase tracking-wider block flex items-center gap-1 font-bold">
                    <TrendingUp className="w-3.5 h-3.5" />
                    Projected ROI
                  </span>
                  <p className="text-slate-800 dark:text-slate-200 font-bold text-xs leading-relaxed">
                    {result.estimatedROI}
                  </p>
                  <div className="pt-1 text-[11px] text-slate-500">
                    Pricing Range: <span className="text-slate-900 dark:text-white font-mono font-bold">{result.pricingEstimate}</span>
                  </div>
                </div>
              </div>

              {/* Proposed Phases */}
              <div className="space-y-2 text-xs">
                <span className="text-slate-400 font-mono text-[11px] uppercase tracking-wider block flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-blue-600" />
                  Proposed Delivery &amp; Handover Roadmap
                </span>
                <div className="space-y-2">
                  {result.proposedPhases.map((phase, idx) => (
                    <div key={idx} className="p-2.5 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/60 dark:border-slate-800 flex items-start gap-2 text-slate-700 dark:text-slate-300 text-[11px]">
                      <span className="font-mono text-blue-600 font-bold shrink-0">{idx + 1}.</span>
                      <span>{phase}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
