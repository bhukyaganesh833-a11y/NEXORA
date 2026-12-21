import React, { useState } from 'react';
import { ProjectHandover, LeadRecord } from '../../types';
import { StorageService } from '../../services/storage';
import { 
  Workflow, 
  Plus, 
  CheckCircle2, 
  ShieldCheck, 
  UserCheck, 
  Clock, 
  FileCheck, 
  AlertCircle,
  X,
  Server,
  Key
} from 'lucide-react';

interface ProjectHandoversProps {
  handovers: ProjectHandover[];
  leads: LeadRecord[];
  onRefresh: () => void;
  preselectedLead?: LeadRecord | null;
}

export const ProjectHandovers: React.FC<ProjectHandoversProps> = ({
  handovers,
  leads,
  onRefresh,
  preselectedLead,
}) => {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedHandover, setSelectedHandover] = useState<ProjectHandover | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    leadId: preselectedLead?.id || '',
    clientCompany: preselectedLead?.companyName || '',
    projectName: preselectedLead ? `${preselectedLead.companyName} Autonomous Agent Cluster` : '',
    leadArchitect: 'Elena Vance, Staff AI Architect',
    technicalSpecs: 'Dual VPC peering with sub-450ms SLA and SOC-2 Type II audit trail.',
    engineers: 'Marcus Sterling, Chen Wei',
  });

  React.useEffect(() => {
    if (preselectedLead) {
      setFormData({
        leadId: preselectedLead.id,
        clientCompany: preselectedLead.companyName,
        projectName: `${preselectedLead.companyName} Autonomous Agent Cluster`,
        leadArchitect: 'Elena Vance, Staff AI Architect',
        technicalSpecs: `Deployment based on requirements: ${preselectedLead.requirements}`,
        engineers: 'Marcus Sterling, Chen Wei',
      });
      setShowCreateModal(true);
    }
  }, [preselectedLead]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.clientCompany || !formData.projectName) return;

    StorageService.createHandover({
      leadId: formData.leadId,
      clientCompany: formData.clientCompany,
      projectName: formData.projectName,
      leadArchitect: formData.leadArchitect,
      technicalSpecs: formData.technicalSpecs,
      securityChecklist: {
        vpcPeering: false,
        soc2Compliance: true,
        kmsKeysProvisioned: false,
        latencyBenchmarkApproved: false,
      },
      status: 'draft',
      deploymentEngineers: formData.engineers.split(',').map((s) => s.trim()).filter(Boolean),
    });

    setShowCreateModal(false);
    onRefresh();
  };

  const handleToggleChecklist = (handover: ProjectHandover, item: keyof ProjectHandover['securityChecklist']) => {
    const updated = {
      ...handover.securityChecklist,
      [item]: !handover.securityChecklist[item],
    };
    StorageService.updateHandover(handover.id, { securityChecklist: updated });
    onRefresh();
    if (selectedHandover && selectedHandover.id === handover.id) {
      setSelectedHandover({ ...selectedHandover, securityChecklist: updated });
    }
  };

  const handleUpdateStatus = (id: string, status: ProjectHandover['status']) => {
    const handoverDate = status === 'signed_off' || status === 'active_deployment' ? new Date().toISOString() : undefined;
    StorageService.updateHandover(id, { status, handoverDate });
    onRefresh();
    if (selectedHandover && selectedHandover.id === id) {
      setSelectedHandover({ ...selectedHandover, status, handoverDate });
    }
  };

  const statusConfig: Record<ProjectHandover['status'], { label: string; color: string }> = {
    draft: { label: 'Draft Specification', color: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
    under_review: { label: 'Architecture Review', color: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' },
    signed_off: { label: 'Signed Off', color: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300' },
    active_deployment: { label: 'Live Deployment', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' },
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white font-sans flex items-center gap-2">
            <Workflow className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <span>Project Handovers &amp; Engineering Transition</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Technical onboarding gate transitioning qualified B2B accounts into production infrastructure deployments.
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-medium text-xs flex items-center gap-1.5 transition-colors shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>New Project Handover</span>
        </button>
      </div>

      {/* Handovers List or Empty State */}
      {handovers.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-12 text-center space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
            <Workflow className="w-6 h-6" />
          </div>
          <div className="max-w-md mx-auto">
            <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
              No Active Project Handovers
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              When a sales lead reaches the Qualified or Won stage in CRM, initiate a handover checklist to bridge commercial agreements with engineering specifications.
            </p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950 dark:hover:bg-blue-900 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Handover Checklist</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {handovers.map((h) => {
            const checklistDoneCount = Object.values(h.securityChecklist).filter(Boolean).length;
            return (
              <div
                key={h.id}
                onClick={() => setSelectedHandover(h)}
                className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-blue-400/80 rounded-2xl p-6 flex flex-col justify-between transition-all space-y-4 cursor-pointer group shadow-xs hover:shadow-md"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider">
                      {h.clientCompany}
                    </span>
                    <span className={`text-[11px] font-mono px-2.5 py-0.5 rounded-full font-semibold ${statusConfig[h.status].color}`}>
                      {statusConfig[h.status].label}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 dark:text-white font-sans group-hover:text-blue-600 transition-colors">
                    {h.projectName}
                  </h3>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                    {h.technicalSpecs}
                  </p>

                  {/* Security Checklist Progress */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                      <span>Security &amp; SLA Milestones</span>
                      <span className="text-blue-600 dark:text-blue-400 font-bold tabular-nums">{checklistDoneCount} / 4 Complete</span>
                    </div>

                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-blue-600 h-full transition-all rounded-full"
                        style={{ width: `${(checklistDoneCount / 4) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                    <span>Architect: {h.leadArchitect.split(',')[0]}</span>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedHandover(h);
                    }}
                    className="text-blue-600 dark:text-blue-400 font-semibold text-xs flex items-center gap-1"
                  >
                    <span>Manage</span>
                    <FileCheck className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Handover Detail Modal */}
      {selectedHandover && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-2xl p-6 space-y-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-mono text-blue-600 dark:text-blue-400 uppercase tracking-wider block mb-1">
                  Handover Ref: {selectedHandover.id}
                </span>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">{selectedHandover.projectName}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Client: <strong className="text-slate-800 dark:text-slate-200">{selectedHandover.clientCompany}</strong>
                </p>
              </div>

              <button
                onClick={() => setSelectedHandover(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-400 text-[11px] block font-mono">Technical Specifications &amp; Architecture</span>
                <p className="text-slate-800 dark:text-slate-200 mt-1 leading-relaxed">{selectedHandover.technicalSpecs}</p>
              </div>

              {/* Checklist */}
              <div className="p-4 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-3">
                <span className="text-slate-900 dark:text-slate-200 font-bold font-mono text-[11px] uppercase tracking-wider block">
                  Mandatory Production Deployment Checklist:
                </span>

                <div className="space-y-2.5">
                  <label className="flex items-center gap-2.5 cursor-pointer text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors">
                    <input
                      type="checkbox"
                      checked={selectedHandover.securityChecklist.vpcPeering}
                      onChange={() => handleToggleChecklist(selectedHandover, 'vpcPeering')}
                      className="rounded text-blue-600 focus:ring-0"
                    />
                    <span>Isolated VPC Peering &amp; Dedicated Private Subnet Configuration</span>
                  </label>

                  <label className="flex items-center gap-2.5 cursor-pointer text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors">
                    <input
                      type="checkbox"
                      checked={selectedHandover.securityChecklist.soc2Compliance}
                      onChange={() => handleToggleChecklist(selectedHandover, 'soc2Compliance')}
                      className="rounded text-blue-600 focus:ring-0"
                    />
                    <span>SOC-2 Type II Audit Log Routing &amp; PII Redaction Filter Active</span>
                  </label>

                  <label className="flex items-center gap-2.5 cursor-pointer text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors">
                    <input
                      type="checkbox"
                      checked={selectedHandover.securityChecklist.kmsKeysProvisioned}
                      onChange={() => handleToggleChecklist(selectedHandover, 'kmsKeysProvisioned')}
                      className="rounded text-blue-600 focus:ring-0"
                    />
                    <span>Client Customer-Managed Encryption Keys (CMEK / KMS) Ingested</span>
                  </label>

                  <label className="flex items-center gap-2.5 cursor-pointer text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors">
                    <input
                      type="checkbox"
                      checked={selectedHandover.securityChecklist.latencyBenchmarkApproved}
                      onChange={() => handleToggleChecklist(selectedHandover, 'latencyBenchmarkApproved')}
                      className="rounded text-blue-600 focus:ring-0"
                    />
                    <span>Latency Benchmark Approved (&lt; 450ms p95 on Multi-Agent Invocations)</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/80 dark:border-slate-800">
                  <span className="text-slate-400 block text-[11px]">Assigned Engineers</span>
                  <span className="text-slate-800 dark:text-slate-200 font-semibold mt-1 block">
                    {selectedHandover.deploymentEngineers.join(', ') || 'Pending Assignment'}
                  </span>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/80 dark:border-slate-800">
                  <span className="text-slate-400 block text-[11px]">Workflow Phase</span>
                  <select
                    value={selectedHandover.status}
                    onChange={(e) => handleUpdateStatus(selectedHandover.id, e.target.value as ProjectHandover['status'])}
                    className="mt-1 w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs rounded-lg px-2.5 py-1 text-slate-800 dark:text-slate-200"
                  >
                    <option value="draft">Draft Specification</option>
                    <option value="under_review">Architecture Review</option>
                    <option value="signed_off">Signed Off</option>
                    <option value="active_deployment">Active Live Deployment</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
              <span className="text-[11px] text-slate-400 font-mono">
                {selectedHandover.handoverDate ? `Signed Off: ${new Date(selectedHandover.handoverDate).toLocaleDateString()}` : 'Awaiting sign-off'}
              </span>

              <div className="flex items-center gap-2">
                {selectedHandover.status !== 'signed_off' && selectedHandover.status !== 'active_deployment' && (
                  <button
                    onClick={() => handleUpdateStatus(selectedHandover.id, 'signed_off')}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs flex items-center gap-1.5 shadow-xs"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Approve &amp; Sign Off</span>
                  </button>
                )}
                <button
                  onClick={() => setSelectedHandover(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-xs"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Handover Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-lg p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Create Engineering Handover</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Bridge commercial terms into production deployment specs.</p>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 text-xs">
              {leads.length > 0 && (
                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Select CRM Lead (Optional)</label>
                  <select
                    value={formData.leadId}
                    onChange={(e) => {
                      const sel = leads.find((l) => l.id === e.target.value);
                      if (sel) {
                        setFormData({
                          ...formData,
                          leadId: sel.id,
                          clientCompany: sel.companyName,
                          projectName: `${sel.companyName} Autonomous Agent Cluster`,
                          technicalSpecs: `Deployment based on requirements: ${sel.requirements}`,
                        });
                      }
                    }}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                  >
                    <option value="">-- Choose Qualified Lead --</option>
                    {leads.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.companyName} (${l.estimatedValue.toLocaleString()} · {l.stage})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Client Company *</label>
                  <input
                    type="text"
                    required
                    value={formData.clientCompany}
                    onChange={(e) => setFormData({ ...formData, clientCompany: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Lead Architect</label>
                  <input
                    type="text"
                    required
                    value={formData.leadArchitect}
                    onChange={(e) => setFormData({ ...formData, leadArchitect: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Project Cluster Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Apex Omnichannel Agent Cluster"
                  value={formData.projectName}
                  onChange={(e) => setFormData({ ...formData, projectName: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Deployment Engineers</label>
                <input
                  type="text"
                  value={formData.engineers}
                  onChange={(e) => setFormData({ ...formData, engineers: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Technical Architecture Specifications *</label>
                <textarea
                  required
                  rows={3}
                  value={formData.technicalSpecs}
                  onChange={(e) => setFormData({ ...formData, technicalSpecs: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-medium"
                >
                  Save Handover Specs
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
