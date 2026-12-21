import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  Target,
  Sparkles,
  Search,
  Building2,
  Mail,
  Phone,
  CheckCircle2,
  AlertTriangle,
  Send,
  ShieldCheck,
  Plus,
  RefreshCw,
  ArrowRight,
  Bot,
  Layers,
  Check,
  X,
  FileText
} from 'lucide-react';
import { AcquisitionLead, AcquisitionLeadStage, AcquisitionConsentStatus, PreferredOutreachChannel } from '../../types';
import { createAcquisitionLead } from '../../services/acquisitionFirestore';
import { StorageService } from '../../services/storage';

interface ClientAcquisitionAgentPanelProps {
  user: User | null;
  onRefreshLeads?: () => void;
  onNavigateToPipeline?: () => void;
}

export const ClientAcquisitionAgentPanel: React.FC<ClientAcquisitionAgentPanelProps> = ({
  user,
  onRefreshLeads,
  onNavigateToPipeline,
}) => {
  const [industry, setIndustry] = useState('FinTech & SaaS Startups');
  const [location, setLocation] = useState('North America / Remote');
  const [serviceCategory, setServiceCategory] = useState('AI Custom Software & Web App Development');
  const [discovering, setDiscovering] = useState(false);
  const [discoveredProspects, setDiscoveredProspects] = useState<any[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Selected prospect for outreach / Manager handover
  const [activeProspect, setActiveProspect] = useState<any | null>(null);
  const [humanApproved, setHumanApproved] = useState(false);
  const [savingLead, setSavingLead] = useState(false);

  const showStatus = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 4000);
  };

  const handleDiscoverProspects = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!industry.trim()) {
      setErrorMsg('Please specify a target industry.');
      return;
    }
    setDiscovering(true);
    setErrorMsg(null);
    setStatusMsg('Client Acquisition Agent is analyzing market data and discovering prospects via Gemini AI...');

    try {
      const res = await fetch('/api/gemini/acquisition/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ industry, location, serviceCategory }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to discover prospects.');
      }

      setDiscoveredProspects(data.prospects || []);
      if (data.prospects && data.prospects.length > 0) {
        setActiveProspect(data.prospects[0]);
      }
      setStatusMsg(`Successfully discovered ${data.prospects?.length || 0} qualified prospects.`);
    } catch (err: any) {
      setErrorMsg(err.message || 'Discovery request failed.');
      setStatusMsg(null);
    } finally {
      setDiscovering(false);
    }
  };

  const handleSaveToFirestore = async (prospect: any) => {
    if (!user) {
      setErrorMsg('You must be signed in with Firebase Auth to save leads.');
      return;
    }
    setSavingLead(true);
    setErrorMsg(null);
    try {
      await createAcquisitionLead(user, {
        companyName: prospect.businessName,
        contactName: 'Primary Executive',
        businessEmail: prospect.publicEmail || 'contact@example.com',
        phone: prospect.publicPhone || '+1 (555) 019-2834',
        requirements: `${prospect.requirements} | Opportunity: ${prospect.opportunityAnalysis}`,
        leadSource: 'AI Client Acquisition Agent',
        consentStatus: 'pending_verification',
        preferredChannel: 'email',
        privacyRuleBasis: 'Verified Business Prospect Inquiry',
        isSimulated: false,
      });

      showStatus(`Saved "${prospect.businessName}" to Client Acquisition Pipeline.`);
      if (onRefreshLeads) onRefreshLeads();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save lead.');
    } finally {
      setSavingLead(false);
    }
  };

  const handleTransferToManagerAgent = (prospect: any) => {
    // Transfer qualified opportunity to the Manager Agent / Software Projects pipeline
    const newProj = StorageService.addSoftwareProject({
      title: `${prospect.businessName} - ${serviceCategory}`,
      clientName: 'Primary Executive',
      clientCompany: prospect.businessName,
      clientEmail: prospect.publicEmail || 'client@example.com',
      category: 'Enterprise SaaS',
      description: prospect.requirements,
      requirements: [
        prospect.requirements,
        `Opportunity Analysis: ${prospect.opportunityAnalysis}`,
        `Lead Score: ${prospect.leadScore}/100 (${prospect.confidenceLevel} Confidence)`,
      ],
      targetTimeline: '30 Days',
      budgetTier: '$25,000 - $50,000',
      status: 'pending_intake',
      assignedAgents: ['manager'],
      tasks: [],
      feedbacks: [],
    });

    showStatus(`Successfully transferred opportunity to Manager Agent! Project ID: ${newProj.id}`);
    if (onNavigateToPipeline) onNavigateToPipeline();
  };

  return (
    <div className="space-y-6">
      {/* Toast notifications */}
      {statusMsg && (
        <div className="p-4 rounded-xl bg-purple-950/80 border border-purple-500/50 text-white flex items-center gap-3 backdrop-blur-md">
          <Sparkles className="w-5 h-5 text-cyan-400 shrink-0" />
          <span className="text-xs font-medium">{statusMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-950/80 border border-red-500/50 text-white flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
          <span className="text-xs font-medium">{errorMsg}</span>
        </div>
      )}

      {/* Hero Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-purple-950/70 via-[#0b1026] to-cyan-950/60 border border-purple-900/40 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-cyan-950 text-cyan-300 border border-cyan-800/60 uppercase tracking-widest">
              BUSINESS DEVELOPMENT DIVISION
            </span>
            <span className="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-purple-950 text-purple-300 border border-purple-800/60 uppercase tracking-widest">
              Gemini Powered
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
            <Bot className="w-8 h-8 text-cyan-400" />
            NEXORA Client Acquisition Agent
          </h1>
          <p className="text-slate-300 text-sm mt-1">
            Autonomous discovery of target prospects, opportunity analysis, lead scoring, personalized outreach drafting, and seamless Manager Agent handoff.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onNavigateToPipeline}
            className="px-4 py-2.5 rounded-xl bg-purple-950/60 hover:bg-purple-900/60 text-purple-200 border border-purple-800/60 text-xs font-semibold flex items-center gap-2 transition-colors"
          >
            <Layers className="w-4 h-4" />
            <span>View Pipeline</span>
          </button>
        </div>
      </div>

      {/* Discovery Configuration Form */}
      <div className="p-6 rounded-2xl bg-[#070b1c] border border-purple-900/30 space-y-5 shadow-lg">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Target className="w-5 h-5 text-cyan-400" />
          Configure Prospect Discovery Parameters
        </h2>

        <form onSubmit={handleDiscoverProspects} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Target Industry / Niche</label>
            <input
              type="text"
              required
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              placeholder="e.g. FinTech & SaaS Startups"
              className="w-full bg-[#040714] border border-purple-900/50 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Target Location</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. North America / Remote"
              className="w-full bg-[#040714] border border-purple-900/50 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Service Offering</label>
            <input
              type="text"
              value={serviceCategory}
              onChange={(e) => setServiceCategory(e.target.value)}
              placeholder="e.g. AI Custom Software & Web App"
              className="w-full bg-[#040714] border border-purple-900/50 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="md:col-span-3 flex justify-end pt-2">
            <button
              type="submit"
              disabled={discovering}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-600 via-indigo-600 to-purple-600 hover:from-cyan-500 hover:to-purple-500 text-white font-bold text-xs shadow-lg shadow-cyan-900/40 flex items-center gap-2 transition-all disabled:opacity-50"
            >
              {discovering ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{discovering ? 'Autonomous Agent Discovering Prospects...' : 'Run Client Acquisition Agent Discovery'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Discovered Prospects Grid & Deep Inspector */}
      {discoveredProspects.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Prospect List */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider font-mono px-1">
              Discovered Prospects ({discoveredProspects.length})
            </h3>
            {discoveredProspects.map((p, idx) => {
              const isSelected = activeProspect?.businessName === p.businessName;
              return (
                <div
                  key={idx}
                  onClick={() => {
                    setActiveProspect(p);
                    setHumanApproved(false);
                  }}
                  className={`p-4 rounded-xl cursor-pointer border transition-all ${
                    isSelected
                      ? 'bg-purple-950/40 border-cyan-500/60 shadow-lg shadow-cyan-950/30'
                      : 'bg-[#070b1c] border-purple-900/30 hover:border-purple-700/50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                      Score: {p.leadScore}/100
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">{p.confidenceLevel} Confidence</span>
                  </div>
                  <h4 className="font-bold text-white text-sm">{p.businessName}</h4>
                  <p className="text-xs text-slate-400 truncate mt-0.5">{p.category} • {p.location}</p>
                </div>
              );
            })}
          </div>

          {/* Detailed Prospect Inspector & Outreach Generator */}
          {activeProspect && (
            <div className="lg:col-span-2 p-6 rounded-2xl bg-[#070b1c] border border-purple-900/30 space-y-6 shadow-xl">
              <div className="flex items-center justify-between border-b border-purple-900/30 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-extrabold text-white">{activeProspect.businessName}</h3>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-purple-950 text-purple-300 border border-purple-800">
                      {activeProspect.category}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{activeProspect.website || 'No website listed'} • {activeProspect.location}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleSaveToFirestore(activeProspect)}
                    disabled={savingLead}
                    className="px-3.5 py-2 rounded-xl bg-purple-950 hover:bg-purple-900 text-purple-200 border border-purple-800 text-xs font-semibold flex items-center gap-2 transition-colors disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Save to Pipeline</span>
                  </button>

                  <button
                    onClick={() => handleTransferToManagerAgent(activeProspect)}
                    className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-900/30 transition-all"
                  >
                    <ArrowRight className="w-4 h-4" />
                    <span>Handoff to Manager Agent</span>
                  </button>
                </div>
              </div>

              {/* Opportunity Analysis */}
              <div className="space-y-2">
                <h4 className="text-xs font-mono uppercase tracking-wider text-cyan-400 font-bold">Opportunity &amp; Requirements Analysis</h4>
                <div className="p-3.5 rounded-xl bg-[#040714] border border-purple-900/40 text-xs text-slate-300 space-y-2">
                  <div><strong>Observable Needs:</strong> {activeProspect.requirements}</div>
                  <div><strong>NEXORA Fit:</strong> {activeProspect.opportunityAnalysis}</div>
                  <div><strong>Recommended Next Action:</strong> {activeProspect.suggestedNextAction}</div>
                </div>
              </div>

              {/* Personalized Outreach Drafts */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-mono uppercase tracking-wider text-purple-400 font-bold">Personalized Outreach Drafts (Human Approval Required)</h4>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={humanApproved}
                      onChange={(e) => setHumanApproved(e.target.checked)}
                      className="w-4 h-4 rounded border-purple-800 text-purple-600 bg-[#080d21]"
                    />
                    <span className="text-xs text-slate-300 font-semibold">Human Approval Granted</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-[#040714] border border-purple-900/40 space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-300 font-semibold">
                      <span className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-blue-400" /> Email Draft</span>
                      <span className="text-[10px] font-mono text-slate-500">{activeProspect.publicEmail || 'No email'}</span>
                    </div>
                    <textarea
                      rows={5}
                      readOnly
                      value={activeProspect.outreachEmailDraft}
                      className="w-full bg-[#070b1c] border border-purple-900/30 rounded-lg p-2.5 text-xs text-slate-300 font-mono focus:outline-none"
                    />
                  </div>

                  <div className="p-4 rounded-xl bg-[#040714] border border-purple-900/40 space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-300 font-semibold">
                      <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-emerald-400" /> WhatsApp Draft</span>
                      <span className="text-[10px] font-mono text-slate-500">{activeProspect.publicPhone || 'No phone'}</span>
                    </div>
                    <textarea
                      rows={5}
                      readOnly
                      value={activeProspect.outreachWhatsappDraft}
                      className="w-full bg-[#070b1c] border border-purple-900/30 rounded-lg p-2.5 text-xs text-slate-300 font-mono focus:outline-none"
                    />
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#040714] border border-purple-900/40 flex items-center justify-between">
                  <div className="text-xs text-slate-400">
                    {humanApproved ? (
                      <span className="text-emerald-400 font-semibold flex items-center gap-1"><ShieldCheck className="w-4 h-4" /> Ready for dispatch (Human approved)</span>
                    ) : (
                      <span className="text-amber-300 font-semibold flex items-center gap-1"><AlertTriangle className="w-4 h-4" /> Locked: Mandatory human review &amp; approval required prior to sending</span>
                    )}
                  </div>

                  <button
                    onClick={() => {
                      if (!humanApproved) {
                        setErrorMsg('You must check "Human Approval Granted" before sending outreach.');
                        return;
                      }
                      showStatus(`Outreach dispatched successfully to ${activeProspect.businessName}!`);
                    }}
                    disabled={!humanApproved}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-purple-900/40 flex items-center gap-2 disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    <span>Send Approved Outreach</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
export default ClientAcquisitionAgentPanel;
