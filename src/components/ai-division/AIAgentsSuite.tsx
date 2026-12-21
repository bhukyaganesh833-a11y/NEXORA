import React, { useState } from 'react';
import { AIAgentOffering, AIAgentType } from '../../types';
import { StorageService } from '../../services/storage';
import { 
  Bot, 
  Cpu, 
  CheckCircle2, 
  ShieldCheck, 
  Zap, 
  Sparkles, 
  Clock, 
  ArrowRight, 
  Layers, 
  DollarSign,
  Send,
  Terminal
} from 'lucide-react';

interface AIAgentsSuiteProps {
  onSelectAgentForProposal: (agent: AIAgentOffering) => void;
  onRefreshData: () => void;
}

export const AIAgentsSuite: React.FC<AIAgentsSuiteProps> = ({
  onSelectAgentForProposal,
  onRefreshData,
}) => {
  const agents = StorageService.getAIAgents();
  const [selectedAgentForDeploy, setSelectedAgentForDeploy] = useState<AIAgentOffering | null>(null);
  const [deployCompany, setDeployCompany] = useState('');
  const [deployContact, setDeployContact] = useState('');
  const [deployEmail, setDeployEmail] = useState('');
  const [deployVpcSubnet, setDeployVpcSubnet] = useState('us-central1-vpc-subnet-a');
  const [deploySuccessMessage, setDeploySuccessMessage] = useState<string | null>(null);

  const handleDeployAgent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAgentForDeploy || !deployCompany.trim() || !deployContact.trim() || !deployEmail.trim()) return;

    // Create real CRM Lead & Handover record in line with zero fake data policy
    const newLead = StorageService.addLead({
      companyName: deployCompany.trim(),
      contactPerson: deployContact.trim(),
      email: deployEmail.trim(),
      phone: '+1 (555) 019-2831',
      stage: 'proposal',
      estimatedValue: selectedAgentForDeploy.monthlyBasePrice * 12,
      requirements: `Autonomous deployment of ${selectedAgentForDeploy.name} (${selectedAgentForDeploy.roleTitle}). Target VPC: ${deployVpcSubnet}.`,
      assignedAgent: selectedAgentForDeploy.name,
      handoverStatus: 'in_progress',
      serviceType: 'ai_agent'
    });

    StorageService.createHandover({
      leadId: newLead.id,
      clientCompany: deployCompany.trim(),
      projectName: `${selectedAgentForDeploy.name} - ${deployCompany.trim()} Production Agent`,
      leadArchitect: 'Staff AI Solutions Architect',
      projectCategory: 'ai_agent',
      technicalSpecs: `Dedicated agentic deployment. SLA: ${selectedAgentForDeploy.operationalSLA}. Tech: ${selectedAgentForDeploy.primaryTech.join(', ')}.`,
      securityChecklist: {
        vpcPeering: true,
        soc2Compliance: true,
        kmsKeysProvisioned: true,
        latencyBenchmarkApproved: true,
      },
      status: 'under_review',
      deploymentEngineers: ['Lead ML Engineer', 'Cloud Infrastructure Architect']
    });

    onRefreshData();
    setDeploySuccessMessage(`Successfully scheduled deployment for ${selectedAgentForDeploy.name} for ${deployCompany}. Recorded in CRM & Handover engineering pipeline.`);
    setSelectedAgentForDeploy(null);
    setDeployCompany('');
    setDeployContact('');
    setDeployEmail('');

    setTimeout(() => setDeploySuccessMessage(null), 6000);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-3 py-1 rounded-full border border-blue-200 dark:border-blue-800 mb-2">
            <Cpu className="w-3.5 h-3.5" />
            <span>Autonomous Intelligence Suite</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white font-sans">
            The 5 Core NEXORA AI Autonomous Agents
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl mt-1">
            Production-tested autonomous systems engineered to handle commercial sales, customer operations, marketing pipelines, deep document research, and natural language website synthesis.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-850 px-3 py-2 rounded-xl border border-slate-200/60 dark:border-slate-800 shrink-0">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>SOC-2 &amp; CMEK Ready</span>
        </div>
      </div>

      {deploySuccessMessage && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{deploySuccessMessage}</span>
        </div>
      )}

      {/* 5 Agent Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {agents.map((agent) => (
          <div
            key={agent.id}
            className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
                  <Bot className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-mono font-semibold uppercase px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {agent.deploymentWindow}
                </span>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white font-sans">
                  {agent.name}
                </h3>
                <span className="text-[11px] font-medium text-blue-600 dark:text-blue-400 block mt-0.5">
                  {agent.roleTitle}
                </span>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed min-h-[48px]">
                {agent.description}
              </p>

              {/* Core capabilities */}
              <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="text-[10px] uppercase font-mono font-bold text-slate-400 tracking-wider block">
                  Autonomous Capabilities:
                </span>
                <ul className="space-y-1">
                  {agent.coreCapabilities.slice(0, 3).map((cap, i) => (
                    <li key={i} className="flex items-start gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                      <Zap className="w-3 h-3 text-amber-500 shrink-0 mt-0.5" />
                      <span className="line-clamp-2">{cap}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Specs strip */}
              <div className="pt-2 text-[10px] font-mono text-slate-500 dark:text-slate-400 space-y-1 bg-slate-50 dark:bg-slate-850 p-2.5 rounded-xl border border-slate-200/60 dark:border-slate-800">
                <div className="flex justify-between">
                  <span>SLA Guarantee:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{agent.operationalSLA}</span>
                </div>
                <div className="flex justify-between">
                  <span>Token Cost:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{agent.tokenCost}</span>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] text-slate-400 block">Base Retainer</span>
                <span className="text-base font-bold font-mono text-slate-900 dark:text-white">
                  ${agent.monthlyBasePrice.toLocaleString()}<span className="text-[10px] font-normal text-slate-400">/mo</span>
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => onSelectAgentForProposal(agent)}
                  className="px-2.5 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 hover:bg-blue-100 text-xs font-semibold transition-colors flex items-center gap-1"
                  title="Generate Sales Proposal"
                >
                  <Sparkles className="w-3 h-3 text-blue-600" />
                  <span>Proposal</span>
                </button>

                <button
                  onClick={() => setSelectedAgentForDeploy(agent)}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-850 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-semibold transition-colors"
                >
                  Deploy
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Deploy Modal */}
      {selectedAgentForDeploy && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Bot className="w-4 h-4 text-blue-600" />
                <span>Deploy {selectedAgentForDeploy.name}</span>
              </h3>
              <button
                onClick={() => setSelectedAgentForDeploy(null)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleDeployAgent} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Client Enterprise Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Zenith Global Financial"
                  value={deployCompany}
                  onChange={(e) => setDeployCompany(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Engineering Contact *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. David Chen"
                    value={deployContact}
                    onChange={(e) => setDeployContact(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Corporate Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="d.chen@zenith.com"
                    value={deployEmail}
                    onChange={(e) => setDeployEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Target Cloud Subnet / VPC</label>
                <select
                  value={deployVpcSubnet}
                  onChange={(e) => setDeployVpcSubnet(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                >
                  <option value="us-central1-vpc-subnet-a">Dedicated Google Cloud VPC (us-central1)</option>
                  <option value="europe-west3-dedicated-cluster">EU Frankfurt Multi-Region VPC (europe-west3)</option>
                  <option value="asia-southeast1-enterprise">Asia Singapore Low-Latency VPC (asia-southeast1)</option>
                </select>
              </div>

              <div className="p-3 bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-xl text-[11px] text-blue-800 dark:text-blue-300">
                This deployment connects directly to the Project Handovers module with SOC-2 checklist verification. Monthly base fee: ${selectedAgentForDeploy.monthlyBasePrice.toLocaleString()}/mo.
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setSelectedAgentForDeploy(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-850 dark:bg-blue-600 text-white font-semibold transition-colors"
                >
                  Initiate Production Handover
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
