import React, { useState } from 'react';
import { LeadRecord, LeadStage, ProjectHandover } from '../../types';
import { StorageService } from '../../services/storage';
import { 
  Building2, 
  Plus, 
  Search, 
  CheckCircle2, 
  ArrowRight, 
  FileText, 
  X,
  Activity,
  Layers
} from 'lucide-react';

interface LeadRecordsCRMProps {
  leads: LeadRecord[];
  onRefresh: () => void;
  onInitiateHandover: (lead: LeadRecord) => void;
  onOpenSalesAssistForLead: (lead: LeadRecord) => void;
}

export const LeadRecordsCRM: React.FC<LeadRecordsCRMProps> = ({
  leads,
  onRefresh,
  onInitiateHandover,
  onOpenSalesAssistForLead,
}) => {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'all' | LeadStage>('all');
  const [selectedLead, setSelectedLead] = useState<LeadRecord | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newActivityNote, setNewActivityNote] = useState('');

  // Form State
  const [formData, setFormData] = useState({
    companyName: '',
    contactPerson: '',
    email: '',
    phone: '',
    stage: 'lead' as LeadStage,
    estimatedValue: 35000,
    requirements: '',
    assignedAgent: 'Commercial Team',
  });

  const stages: { key: LeadStage; label: string }[] = [
    { key: 'lead', label: 'Intake' },
    { key: 'discovery', label: 'Discovery' },
    { key: 'qualified', label: 'Qualified' },
    { key: 'proposal', label: 'Proposal' },
    { key: 'negotiation', label: 'Negotiate' },
    { key: 'won', label: 'Won' },
  ];

  const filtered = leads.filter((item) => {
    const matchesSearch =
      item.companyName.toLowerCase().includes(search.toLowerCase()) ||
      item.contactPerson.toLowerCase().includes(search.toLowerCase()) ||
      item.email.toLowerCase().includes(search.toLowerCase()) ||
      item.requirements.toLowerCase().includes(search.toLowerCase());
    const matchesStage = stageFilter === 'all' || item.stage === stageFilter;
    return matchesSearch && matchesStage;
  });

  // Calculate Pipeline Sums
  const totalPipelineValue = leads
    .filter((l) => l.stage !== 'lost')
    .reduce((sum, l) => sum + (l.estimatedValue || 0), 0);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.companyName || !formData.contactPerson || !formData.email) return;

    StorageService.addLead({
      companyName: formData.companyName,
      contactPerson: formData.contactPerson,
      email: formData.email,
      phone: formData.phone,
      stage: formData.stage,
      estimatedValue: Number(formData.estimatedValue) || 25000,
      requirements: formData.requirements || 'Standard enterprise AI agent integration',
      assignedAgent: formData.assignedAgent,
      handoverStatus: 'pending',
    });

    setFormData({
      companyName: '',
      contactPerson: '',
      email: '',
      phone: '',
      stage: 'lead',
      estimatedValue: 35000,
      requirements: '',
      assignedAgent: 'Commercial Team',
    });
    setShowCreateModal(false);
    onRefresh();
  };

  const handleStageChange = (leadId: string, newStage: LeadStage) => {
    StorageService.updateLeadStage(leadId, newStage, `Updated stage via pipeline card`);
    onRefresh();
    if (selectedLead && selectedLead.id === leadId) {
      const refreshed = StorageService.getLeads().find((l) => l.id === leadId);
      if (refreshed) setSelectedLead(refreshed);
    }
  };

  const handleAddActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !newActivityNote.trim()) return;

    StorageService.addLeadActivity(selectedLead.id, newActivityNote.trim(), 'Commercial Representative');
    setNewActivityNote('');
    onRefresh();
    const refreshed = StorageService.getLeads().find((l) => l.id === selectedLead.id);
    if (refreshed) setSelectedLead(refreshed);
  };

  const getStageIndex = (stage: LeadStage) => {
    const idx = stages.findIndex((s) => s.key === stage);
    return idx === -1 ? 0 : idx;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white font-sans flex items-center gap-2">
            <Building2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <span>Lead Records &amp; Enterprise Pipeline</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            B2B client journey stages, valuation milestones, and engineering onboarding triggers.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-medium text-xs flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Register New Lead</span>
          </button>
        </div>
      </div>

      {/* Metrics Row matching reference top card style */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 rounded-2xl shadow-xs">
          <span className="text-slate-400 block text-[11px]">Active Opportunities</span>
          <span className="text-2xl font-bold font-mono text-slate-900 dark:text-white tabular-nums mt-0.5 block">
            {leads.filter((l) => l.stage !== 'lost').length}
          </span>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 rounded-2xl shadow-xs">
          <span className="text-slate-400 block text-[11px]">Pipeline Contract Total</span>
          <span className="text-2xl font-bold font-mono text-blue-600 dark:text-blue-400 tabular-nums mt-0.5 block">
            ${totalPipelineValue.toLocaleString()}
          </span>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 rounded-2xl shadow-xs">
          <span className="text-slate-400 block text-[11px]">Closed Won Contracts</span>
          <span className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5 block">
            ${leads.filter((l) => l.stage === 'won').reduce((sum, l) => sum + (l.estimatedValue || 0), 0).toLocaleString()}
          </span>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 rounded-2xl shadow-xs">
          <span className="text-slate-400 block text-[11px]">Handover Readiness</span>
          <span className="text-2xl font-bold font-mono text-amber-500 tabular-nums mt-0.5 block">
            {leads.filter((l) => (l.stage === 'qualified' || l.stage === 'won') && l.handoverStatus !== 'completed').length} Pending
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search leads by company, contact person, or requirements..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-blue-600"
          />
        </div>

        {/* Stage Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <button
            onClick={() => setStageFilter('all')}
            className={`px-3 py-1 text-xs font-medium rounded-full transition-all whitespace-nowrap ${
              stageFilter === 'all'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            All Stages
          </button>
          {stages.map((st) => (
            <button
              key={st.key}
              onClick={() => setStageFilter(st.key)}
              className={`px-3 py-1 text-xs font-medium rounded-full transition-all whitespace-nowrap capitalize ${
                stageFilter === st.key
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Leads Horizontal Cards matching reference layout */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-12 text-center space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
            <Building2 className="w-6 h-6" />
          </div>
          <div className="max-w-md mx-auto">
            <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
              {leads.length === 0 ? 'No Lead Records Registered Yet' : 'No Leads Match Filters'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              {leads.length === 0
                ? 'Zero fake customers policy is active. Use "Register New Lead" to begin tracking real enterprise client accounts.'
                : 'Clear the search filter or change the selected stage.'}
            </p>
          </div>
          {leads.length === 0 && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950 dark:hover:bg-blue-900 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Register First Lead</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((lead) => {
            const currentIdx = getStageIndex(lead.stage);
            return (
              <div
                key={lead.id}
                onClick={() => setSelectedLead(lead)}
                className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-blue-400/80 dark:hover:border-blue-600 rounded-2xl p-5 sm:p-6 shadow-xs hover:shadow-md transition-all cursor-pointer group"
              >
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-950 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold text-xs">
                      {lead.companyName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <span className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 transition-colors">
                        {lead.companyName}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                        Account Lead: {lead.contactPerson} · {lead.email}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 uppercase font-semibold">
                      {lead.stage} Stage
                    </span>
                    {lead.handoverStatus === 'completed' && (
                      <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                        Handover Done
                      </span>
                    )}
                  </div>
                </div>

                {/* Middle: Horizontal Pipeline Journey Stops (Matching reference UI) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center py-5">
                  <div className="lg:col-span-8 space-y-4">
                    {/* Visual Journey Bar */}
                    <div className="relative flex items-center justify-between">
                      <div className="absolute left-3 right-3 top-2.5 h-0.5 bg-slate-200 dark:bg-slate-700 -z-0" />

                      {stages.map((st, i) => {
                        const isPastOrCurrent = i <= currentIdx;
                        const isCurrent = i === currentIdx;
                        return (
                          <div key={st.key} className="relative z-10 text-center">
                            <div
                              className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] mx-auto transition-all ${
                                isCurrent
                                  ? 'bg-blue-600 text-white ring-4 ring-blue-100 dark:ring-blue-900'
                                  : isPastOrCurrent
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-slate-200 dark:bg-slate-700 text-slate-400'
                              }`}
                            >
                              {isPastOrCurrent ? '✓' : i + 1}
                            </div>
                            <span className={`text-[11px] block mt-1 ${isCurrent ? 'font-bold text-blue-600 dark:text-blue-400' : 'text-slate-600 dark:text-slate-400'}`}>
                              {st.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed bg-slate-50 dark:bg-slate-850 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                      "{lead.requirements}"
                    </p>
                  </div>

                  {/* Right Side: Deal Value & Action Button */}
                  <div className="lg:col-span-4 flex flex-col sm:items-end justify-center space-y-3 pt-3 lg:pt-0 lg:border-l lg:border-slate-100 dark:lg:border-slate-800 lg:pl-6">
                    <div>
                      <span className="text-[11px] text-slate-400 block sm:text-right">Contract Valuation</span>
                      <span className="text-2xl font-bold font-mono text-slate-900 dark:text-white tabular-nums sm:text-right block">
                        ${lead.estimatedValue.toLocaleString()}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono sm:text-right block">
                        Annualized enterprise terms
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenSalesAssistForLead(lead);
                        }}
                        className="px-3.5 py-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/70 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-semibold flex items-center gap-1 transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>AI Proposal</span>
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedLead(lead);
                        }}
                        className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-medium text-xs transition-colors shadow-xs"
                      >
                        Select
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Lead Detail & Activity Drawer/Modal */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-6">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-mono text-blue-600 dark:text-blue-400 uppercase tracking-wider block mb-1">
                  Lead Ref: {selectedLead.id}
                </span>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">{selectedLead.companyName}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Assigned Lead Agent: <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedLead.assignedAgent}</span>
                </p>
              </div>

              <button
                onClick={() => setSelectedLead(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Details Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-400 text-[11px] block">Contact</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 block mt-0.5">{selectedLead.contactPerson}</span>
                <span className="text-[11px] text-slate-400 truncate block">{selectedLead.email}</span>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-400 text-[11px] block">Contract Value</span>
                <span className="font-mono text-blue-600 dark:text-blue-400 font-bold block text-sm mt-0.5 tabular-nums">
                  ${selectedLead.estimatedValue.toLocaleString()}
                </span>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-400 text-[11px] block">Pipeline Stage</span>
                <select
                  value={selectedLead.stage}
                  onChange={(e) => handleStageChange(selectedLead.id, e.target.value as LeadStage)}
                  className="mt-1 w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs rounded-lg px-2 py-1 text-slate-800 dark:text-slate-200"
                >
                  {stages.map((st) => (
                    <option key={st.key} value={st.key}>
                      {st.label}
                    </option>
                  ))}
                  <option value="lost">Closed Lost</option>
                </select>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-400 text-[11px] block">Handover State</span>
                <span className="font-mono text-slate-800 dark:text-slate-200 block capitalize mt-0.5 font-semibold">
                  {selectedLead.handoverStatus}
                </span>
              </div>
            </div>

            {/* Requirements Box */}
            <div className="p-4 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/80 dark:border-slate-800 text-xs space-y-1">
              <span className="text-slate-400 font-medium block">Technical Requirements &amp; Scope:</span>
              <p className="text-slate-800 dark:text-slate-200 leading-relaxed">{selectedLead.requirements}</p>
            </div>

            {/* Activity History & Add Note */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-200">
                <span className="flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  Activity History &amp; Engagement Log
                </span>
              </div>

              <form onSubmit={handleAddActivity} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Log call note, objection response, or negotiation update..."
                  value={newActivityNote}
                  onChange={(e) => setNewActivityNote(e.target.value)}
                  className="flex-1 px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                />
                <button
                  type="submit"
                  disabled={!newActivityNote.trim()}
                  className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-50 text-white text-xs rounded-xl transition-colors font-medium"
                >
                  Log Note
                </button>
              </form>

              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {selectedLead.activities?.map((act) => (
                  <div key={act.id} className="p-2.5 bg-slate-50 dark:bg-slate-850 border border-slate-200/60 dark:border-slate-800 rounded-xl text-xs space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">{act.author}</span>
                      <span className="font-mono tabular-nums">{new Date(act.date).toLocaleString()}</span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-300">{act.note}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    onOpenSalesAssistForLead(selectedLead);
                    setSelectedLead(null);
                  }}
                  className="px-3.5 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-300 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Draft Proposal (AI)</span>
                </button>

                {(selectedLead.stage === 'qualified' || selectedLead.stage === 'won') && (
                  <button
                    onClick={() => {
                      onInitiateHandover(selectedLead);
                      setSelectedLead(null);
                    }}
                    className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                    <span>Initiate Project Handover</span>
                  </button>
                )}
              </div>

              <button
                onClick={() => setSelectedLead(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-xs rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Lead Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Register Enterprise Lead</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Add an enterprise B2B sales prospect to the CRM pipeline.</p>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Company Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Apex Financial Corp"
                    value={formData.companyName}
                    onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Contact Person *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. David Zhang, VP Ops"
                    value={formData.contactPerson}
                    onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="david@apexcorp.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Phone</label>
                  <input
                    type="tel"
                    placeholder="+1 (555) 019-2831"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Pipeline Stage</label>
                  <select
                    value={formData.stage}
                    onChange={(e) => setFormData({ ...formData, stage: e.target.value as LeadStage })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                  >
                    {stages.map((st) => (
                      <option key={st.key} value={st.key}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Contract Valuation ($ USD)</label>
                  <input
                    type="number"
                    min="1000"
                    step="1000"
                    value={formData.estimatedValue}
                    onChange={(e) => setFormData({ ...formData, estimatedValue: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Scope &amp; Architecture Requirements *</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Detail customer volume, security compliance needs, SLAs, and target deployment date..."
                  value={formData.requirements}
                  onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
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
                  Save Lead Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
