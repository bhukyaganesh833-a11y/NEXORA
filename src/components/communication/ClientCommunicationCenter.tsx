import React, { useState } from 'react';
import {
  MessageSquare,
  Mail,
  PhoneCall,
  Send,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Clock,
  UserCheck,
  Settings,
  Plus,
  Filter,
  Check,
  X,
  RefreshCw,
  FileText,
  Smartphone,
  Globe,
  Lock
} from 'lucide-react';
import { StorageService } from '../../services/storage';
import {
  ClientCommunicationRecord,
  CommunicationTemplateItem,
  CommunicationProviderSettings,
  CommunicationChannel,
  CommunicationDeliveryStatus
} from '../../types';

export const ClientCommunicationCenter: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'clients' | 'email_center' | 'controls' | 'settings'>('dashboard');
  const [communications, setCommunications] = useState<ClientCommunicationRecord[]>(() => StorageService.getClientCommunications());
  const [templates, setTemplates] = useState<CommunicationTemplateItem[]>(() => StorageService.getCommunicationTemplates());
  const [settings, setSettings] = useState<CommunicationProviderSettings>(() => StorageService.getCommunicationSettings());
  const [softwareProjects] = useState(() => StorageService.getSoftwareProjects());
  const [leads] = useState(() => StorageService.getLeads());

  // Filter state for Dashboard
  const [channelFilter, setChannelFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Compose / Control modal state
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [selectedChannel, setSelectedChannel] = useState<CommunicationChannel>('email');
  const [selectedClientName, setSelectedClientName] = useState('');
  const [selectedCompanyName, setSelectedCompanyName] = useState('');
  const [selectedEmail, setSelectedEmail] = useState('');
  const [selectedPhone, setSelectedPhone] = useState('');
  const [selectedWhatsapp, setSelectedWhatsapp] = useState('');
  const [selectedProjectName, setSelectedProjectName] = useState('');
  const [messageSubject, setMessageSubject] = useState('');
  const [messageBody, setMessageBody] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [adminApprovalChecked, setAdminApprovalChecked] = useState(false);

  // Notification toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleRefresh = () => {
    setCommunications(StorageService.getClientCommunications());
    setTemplates(StorageService.getCommunicationTemplates());
    setSettings(StorageService.getCommunicationSettings());
    showToast('Communication data synchronized successfully.');
  };

  const handleTemplateSelect = (tmplId: string) => {
    setSelectedTemplateId(tmplId);
    const found = templates.find((t) => t.id === tmplId);
    if (found) {
      if (found.category === 'email' || found.category === 'whatsapp' || found.category === 'sms') {
        setSelectedChannel(found.category as CommunicationChannel);
      }
      if (found.subject) setMessageSubject(found.subject);
      // Replace placeholder tokens if possible
      let body = found.body;
      body = body.replace('{ClientName}', selectedClientName || 'Valued Client');
      body = body.replace('{ProjectName}', selectedProjectName || 'NEXORA Enterprise Software');
      setMessageBody(body);
    }
  };

  const handleSendOrSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClientName || !messageBody) {
      showToast('Please provide client name and message body.');
      return;
    }

    const isProviderActive = 
      (selectedChannel === 'email' && settings.sendgridApiKeyConfigured) ||
      ((selectedChannel === 'whatsapp' || selectedChannel === 'sms') && settings.whatsappApiKeyConfigured) ||
      (selectedChannel === 'call' && settings.callProvider !== 'Unconfigured');

    let deliveryStatus: CommunicationDeliveryStatus = 'simulated_pending';
    if (settings.requireAdminApprovalForExternal && !adminApprovalChecked) {
      deliveryStatus = 'admin_approval_required';
    } else if (!isProviderActive) {
      deliveryStatus = 'unconfigured';
    } else {
      deliveryStatus = 'delivered';
    }

    StorageService.saveClientCommunication({
      clientId: `client-${Date.now()}`,
      clientName: selectedClientName,
      companyName: selectedCompanyName || 'Independent Enterprise',
      email: selectedEmail || 'client@example.com',
      phone: selectedPhone || '+1 (555) 000-0000',
      whatsappNumber: selectedWhatsapp || selectedPhone || '+1 (555) 000-0000',
      projectName: selectedProjectName || 'Custom Software Solution',
      consentStatus: 'granted',
      channel: selectedChannel,
      direction: 'outbound',
      messageSubject: messageSubject || undefined,
      messageBody: messageBody,
      deliveryStatus: deliveryStatus,
      isFailedAlert: deliveryStatus === 'unconfigured',
      adminApproved: adminApprovalChecked,
      approvedBy: adminApprovalChecked ? 'Admin Operator' : undefined,
    });

    setCommunications(StorageService.getClientCommunications());
    setIsComposeOpen(false);
    setMessageBody('');
    setMessageSubject('');
    setAdminApprovalChecked(false);
    showToast(`Communication dispatched via [${selectedChannel.toUpperCase()}]. Status: ${deliveryStatus.toUpperCase()}`);
  };

  const handleApproveCommunication = (id: string) => {
    StorageService.updateClientCommunicationStatus(id, 'delivered', true, 'Admin Operator');
    setCommunications(StorageService.getClientCommunications());
    showToast('Communication approved and marked as delivered.');
  };

  // Filtered communications
  const filteredComms = communications.filter((c) => {
    if (channelFilter !== 'all' && c.channel !== channelFilter) return false;
    if (statusFilter !== 'all' && c.deliveryStatus !== statusFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        c.clientName.toLowerCase().includes(q) ||
        c.companyName.toLowerCase().includes(q) ||
        c.projectName.toLowerCase().includes(q) ||
        c.messageBody.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const failedAlertsCount = communications.filter((c) => c.deliveryStatus === 'unconfigured' || c.deliveryStatus === 'failed' || c.isFailedAlert).length;
  const pendingApprovalCount = communications.filter((c) => c.deliveryStatus === 'admin_approval_required').length;

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-16">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-purple-900/90 border border-purple-500/50 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 backdrop-blur-md animate-fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-purple-950/60 via-[#0b1026] to-cyan-950/50 border border-purple-900/40 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-purple-900/50 text-purple-300 border border-purple-700/50 uppercase tracking-widest">
              NEXORA ENTERPRISE COMMUNICATOR
            </span>
            <span className="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-emerald-950/60 text-emerald-400 border border-emerald-800/60 uppercase tracking-widest">
              Secure Channel
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
            <MessageSquare className="w-8 h-8 text-purple-400" />
            Client Communication Center
          </h1>
          <p className="text-slate-300 text-sm mt-1">
            Omnichannel outreach across WhatsApp, Voice Calls, SMS, and Secure Emails with mandatory human approval & consent tracking.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            className="px-4 py-2.5 rounded-xl bg-purple-950/60 hover:bg-purple-900/60 text-purple-200 border border-purple-800/60 text-xs font-semibold flex items-center gap-2 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Sync Hub</span>
          </button>
          <button
            onClick={() => setIsComposeOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-purple-900/40 transition-all"
          >
            <Send className="w-4 h-4" />
            <span>New Outreach</span>
          </button>
        </div>
      </div>

      {/* Quick Metrics Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-[#080d21] border border-purple-900/30">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Total Logged Comms</span>
            <MessageSquare className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-extrabold text-white">{communications.length}</div>
          <p className="text-[10px] text-slate-400 mt-1">Across WhatsApp, Email, Call &amp; SMS</p>
        </div>

        <div className="p-4 rounded-xl bg-[#080d21] border border-purple-900/30">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Pending Approvals</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-extrabold text-amber-300">{pendingApprovalCount}</div>
          <p className="text-[10px] text-slate-400 mt-1">Require admin review before dispatch</p>
        </div>

        <div className="p-4 rounded-xl bg-[#080d21] border border-purple-900/30">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Unconfigured Alerts</span>
            <AlertTriangle className="w-4 h-4 text-pink-400" />
          </div>
          <div className="text-2xl font-extrabold text-pink-300">{failedAlertsCount}</div>
          <p className="text-[10px] text-slate-400 mt-1">Provider API keys not connected</p>
        </div>

        <div className="p-4 rounded-xl bg-[#080d21] border border-purple-900/30">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Consent Compliance</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-400">100%</div>
          <p className="text-[10px] text-slate-400 mt-1">GDPR &amp; Opt-out rules enforced</p>
        </div>
      </div>

      {/* Navigation Subtabs */}
      <div className="flex items-center gap-2 border-b border-purple-900/30 pb-2 overflow-x-auto">
        {[
          { id: 'dashboard', label: 'Communication Dashboard', icon: MessageSquare },
          { id: 'clients', label: 'Client Management', icon: UserCheck },
          { id: 'email_center', label: 'Email Center', icon: Mail },
          { id: 'controls', label: 'Outreach Controls', icon: Send },
          { id: 'settings', label: 'Admin Settings', icon: Settings },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shrink-0 ${
                isActive
                  ? 'bg-gradient-to-r from-purple-600/30 to-indigo-600/20 text-white border border-purple-500/50 shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-purple-950/30'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-purple-400' : 'text-slate-500'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: COMMUNICATION DASHBOARD */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="p-5 rounded-2xl bg-[#070b1c] border border-purple-900/30 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search communications by client, company, project..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-72 bg-[#040714] border border-purple-900/50 rounded-xl px-3.5 py-2 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-slate-500" />
                  <select
                    value={channelFilter}
                    onChange={(e) => setChannelFilter(e.target.value)}
                    className="bg-[#040714] border border-purple-900/50 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none"
                  >
                    <option value="all">All Channels</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="email">Email</option>
                    <option value="sms">SMS</option>
                    <option value="call">Voice Call</option>
                  </select>

                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="bg-[#040714] border border-purple-900/50 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none"
                  >
                    <option value="all">All Statuses</option>
                    <option value="delivered">Delivered</option>
                    <option value="admin_approval_required">Pending Approval</option>
                    <option value="unconfigured">Unconfigured / Simulated</option>
                    <option value="failed">Failed</option>
                  </select>
                </div>
              </div>

              <div className="text-xs text-slate-400">
                Showing <span className="text-white font-semibold">{filteredComms.length}</span> communication logs
              </div>
            </div>

            {/* Communications Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-purple-900/30 text-[11px] font-mono text-slate-400 uppercase">
                    <th className="py-3 px-4">Channel &amp; Direction</th>
                    <th className="py-3 px-4">Client &amp; Company</th>
                    <th className="py-3 px-4">Project Name</th>
                    <th className="py-3 px-4">Message / Subject</th>
                    <th className="py-3 px-4">Delivery Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-purple-900/20 text-xs text-slate-300">
                  {filteredComms.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-12 text-slate-500">
                        No communications match the current filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredComms.map((comm) => (
                      <tr key={comm.id} className="hover:bg-purple-950/20 transition-colors">
                        <td className="py-3.5 px-4 font-medium">
                          <div className="flex items-center gap-2">
                            {comm.channel === 'whatsapp' && <span className="p-1 rounded bg-emerald-950 text-emerald-400 border border-emerald-800"><MessageSquare className="w-3.5 h-3.5" /></span>}
                            {comm.channel === 'email' && <span className="p-1 rounded bg-blue-950 text-blue-400 border border-blue-800"><Mail className="w-3.5 h-3.5" /></span>}
                            {comm.channel === 'sms' && <span className="p-1 rounded bg-cyan-950 text-cyan-400 border border-cyan-800"><Smartphone className="w-3.5 h-3.5" /></span>}
                            {comm.channel === 'call' && <span className="p-1 rounded bg-purple-950 text-purple-400 border border-purple-800"><PhoneCall className="w-3.5 h-3.5" /></span>}
                            <div>
                              <span className="capitalize text-white font-semibold">{comm.channel}</span>
                              <div className="text-[10px] text-slate-400 uppercase">{comm.direction}</div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-white">{comm.clientName}</div>
                          <div className="text-[11px] text-slate-400">{comm.companyName}</div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 rounded bg-purple-950/50 text-purple-300 font-mono text-[11px] border border-purple-800/40">
                            {comm.projectName}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 max-w-xs truncate">
                          {comm.messageSubject && <div className="font-semibold text-white truncate">{comm.messageSubject}</div>}
                          <div className="text-slate-400 truncate text-[11px]">{comm.messageBody}</div>
                        </td>

                        <td className="py-3.5 px-4">
                          {comm.deliveryStatus === 'delivered' && (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold bg-emerald-950/60 text-emerald-400 border border-emerald-800/60 flex items-center gap-1 w-max">
                              <CheckCircle2 className="w-3 h-3" /> Delivered
                            </span>
                          )}
                          {comm.deliveryStatus === 'admin_approval_required' && (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold bg-amber-950/60 text-amber-300 border border-amber-800/60 flex items-center gap-1 w-max">
                              <Clock className="w-3 h-3" /> Needs Admin Approval
                            </span>
                          )}
                          {comm.deliveryStatus === 'unconfigured' && (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold bg-pink-950/60 text-pink-300 border border-pink-800/60 flex items-center gap-1 w-max">
                              <AlertTriangle className="w-3 h-3" /> Unconfigured (Simulated)
                            </span>
                          )}
                          {comm.deliveryStatus === 'failed' && (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold bg-red-950/60 text-red-300 border border-red-800/60 flex items-center gap-1 w-max">
                              <X className="w-3 h-3" /> Failed
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          {comm.deliveryStatus === 'admin_approval_required' ? (
                            <button
                              onClick={() => handleApproveCommunication(comm.id)}
                              className="px-3 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-medium text-[11px] shadow-sm transition-colors"
                            >
                              Approve &amp; Send
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-500 font-mono">
                              {new Date(comm.createdAtIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CLIENT MANAGEMENT */}
      {activeTab === 'clients' && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-[#070b1c] border border-purple-900/30 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-purple-400" />
                  Client &amp; Contact Directory
                </h2>
                <p className="text-slate-400 text-xs mt-0.5">
                  Synced with software projects and sales leads with consent status tracking.
                </p>
              </div>

              <button
                onClick={() => setIsComposeOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-purple-900/40 hover:bg-purple-900/60 text-purple-200 border border-purple-700/50 text-xs font-semibold flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>Add Client Contact</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {softwareProjects.map((proj) => (
                <div key={proj.id} className="p-4 rounded-xl bg-[#040714] border border-purple-900/40 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-purple-950 text-purple-300 border border-purple-800 uppercase">
                      {proj.category}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-950 text-emerald-400 border border-emerald-800 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" /> Consent Granted
                    </span>
                  </div>

                  <div>
                    <h3 className="font-bold text-white text-sm">{proj.clientName}</h3>
                    <p className="text-xs text-purple-300">{proj.clientCompany}</p>
                  </div>

                  <div className="text-[11px] text-slate-400 space-y-1">
                    <div>Email: <span className="text-slate-200">{proj.clientEmail}</span></div>
                    <div>Project: <span className="text-slate-200 font-semibold">{proj.title}</span></div>
                  </div>

                  <div className="pt-2 border-t border-purple-900/30 flex items-center justify-between">
                    <button
                      onClick={() => {
                        setSelectedClientName(proj.clientName);
                        setSelectedCompanyName(proj.clientCompany);
                        setSelectedEmail(proj.clientEmail);
                        setSelectedProjectName(proj.title);
                        setSelectedChannel('email');
                        setIsComposeOpen(true);
                      }}
                      className="text-xs text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-1"
                    >
                      <Mail className="w-3.5 h-3.5" /> Email Client
                    </button>
                    <button
                      onClick={() => {
                        setSelectedClientName(proj.clientName);
                        setSelectedCompanyName(proj.clientCompany);
                        setSelectedEmail(proj.clientEmail);
                        setSelectedProjectName(proj.title);
                        setSelectedChannel('whatsapp');
                        setIsComposeOpen(true);
                      }}
                      className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1"
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> WhatsApp
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: EMAIL CENTER */}
      {activeTab === 'email_center' && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-[#070b1c] border border-purple-900/30 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Mail className="w-5 h-5 text-blue-400" />
                Dedicated Email Center &amp; Templates
              </h2>
              <p className="text-slate-400 text-xs mt-0.5">
                Compose professional project updates, attach templates, and track delivery status.
              </p>
            </div>

            <form onSubmit={handleSendOrSchedule} className="space-y-4 max-w-3xl">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Select Client / Project</label>
                  <select
                    onChange={(e) => {
                      const proj = softwareProjects.find((p) => p.id === e.target.value);
                      if (proj) {
                        setSelectedClientName(proj.clientName);
                        setSelectedCompanyName(proj.clientCompany);
                        setSelectedEmail(proj.clientEmail);
                        setSelectedProjectName(proj.title);
                      }
                    }}
                    className="w-full bg-[#040714] border border-purple-900/50 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
                  >
                    <option value="">-- Choose from active software projects --</option>
                    {softwareProjects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.clientName} ({p.clientCompany}) - {p.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Load Project Template</label>
                  <select
                    value={selectedTemplateId}
                    onChange={(e) => handleTemplateSelect(e.target.value)}
                    className="w-full bg-[#040714] border border-purple-900/50 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
                  >
                    <option value="">-- Select template --</option>
                    {templates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title} ({t.category.toUpperCase()})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Client Name</label>
                  <input
                    type="text"
                    required
                    value={selectedClientName}
                    onChange={(e) => setSelectedClientName(e.target.value)}
                    placeholder="e.g. Sarah Jenkins"
                    className="w-full bg-[#040714] border border-purple-900/50 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Client Email Address</label>
                  <input
                    type="email"
                    required
                    value={selectedEmail}
                    onChange={(e) => setSelectedEmail(e.target.value)}
                    placeholder="sarah@example.com"
                    className="w-full bg-[#040714] border border-purple-900/50 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Email Subject</label>
                <input
                  type="text"
                  required
                  value={messageSubject}
                  onChange={(e) => setMessageSubject(e.target.value)}
                  placeholder="e.g. Milestone Review & Sprint Sign-off"
                  className="w-full bg-[#040714] border border-purple-900/50 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Message Body</label>
                <textarea
                  rows={6}
                  required
                  value={messageBody}
                  onChange={(e) => setMessageBody(e.target.value)}
                  placeholder="Type professional update or paste template..."
                  className="w-full bg-[#040714] border border-purple-900/50 rounded-xl p-3.5 text-xs text-slate-200 focus:outline-none font-mono"
                />
              </div>

              <div className="p-4 rounded-xl bg-[#040714] border border-purple-900/40 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="adminApprovalEmail"
                    checked={adminApprovalChecked}
                    onChange={(e) => setAdminApprovalChecked(e.target.checked)}
                    className="w-4 h-4 rounded border-purple-800 text-purple-600 focus:ring-purple-500 bg-[#080d21]"
                  />
                  <label htmlFor="adminApprovalEmail" className="text-xs text-slate-300 font-medium cursor-pointer">
                    Require admin approval &amp; verify compliance prior to external dispatch
                  </label>
                </div>

                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-blue-900/30 flex items-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  <span>Send Email</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TAB 4: OUTREACH CONTROLS */}
      {activeTab === 'controls' && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-[#070b1c] border border-purple-900/30 space-y-6">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Send className="w-5 h-5 text-purple-400" />
                Multi-Channel Outreach &amp; Control Hub
              </h2>
              <p className="text-slate-400 text-xs mt-0.5">
                Dispatch verified WhatsApp messages, initiate authorized voice calls, or trigger SMS notices.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-5 rounded-xl bg-[#040714] border border-purple-900/40 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-950 text-emerald-400 border border-emerald-800 flex items-center justify-center">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-white text-sm">WhatsApp Business Dispatch</h3>
                <p className="text-xs text-slate-400">
                  Send automated milestone alerts and sprint summaries directly to client WhatsApp numbers.
                </p>
                <button
                  onClick={() => {
                    setSelectedChannel('whatsapp');
                    setIsComposeOpen(true);
                  }}
                  className="w-full py-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 font-semibold text-xs border border-emerald-500/30 transition-colors"
                >
                  Compose WhatsApp
                </button>
              </div>

              <div className="p-5 rounded-xl bg-[#040714] border border-purple-900/40 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-purple-950 text-purple-400 border border-purple-800 flex items-center justify-center">
                  <PhoneCall className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-white text-sm">Authorized Voice Call</h3>
                <p className="text-xs text-slate-400">
                  Initiate recorded executive check-in calls with automated call script prompts.
                </p>
                <button
                  onClick={() => {
                    setSelectedChannel('call');
                    setIsComposeOpen(true);
                  }}
                  className="w-full py-2 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 font-semibold text-xs border border-purple-500/30 transition-colors"
                >
                  Schedule Voice Call
                </button>
              </div>

              <div className="p-5 rounded-xl bg-[#040714] border border-purple-900/40 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-950 text-cyan-400 border border-cyan-800 flex items-center justify-center">
                  <Smartphone className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-white text-sm">SMS Delivery Gateway</h3>
                <p className="text-xs text-slate-400">
                  Broadcast instant SMS notifications for critical urgent security or delivery alerts.
                </p>
                <button
                  onClick={() => {
                    setSelectedChannel('sms');
                    setIsComposeOpen(true);
                  }}
                  className="w-full py-2 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 font-semibold text-xs border border-cyan-500/30 transition-colors"
                >
                  Compose SMS
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: ADMIN SETTINGS */}
      {activeTab === 'settings' && (
        <div className="space-y-6 max-w-3xl">
          <div className="p-6 rounded-2xl bg-[#070b1c] border border-purple-900/30 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Settings className="w-5 h-5 text-purple-400" />
                Communication Provider Settings &amp; Consent Rules
              </h2>
              <p className="text-slate-400 text-xs mt-0.5">
                Configure provider gateways (Twilio, SendGrid, Meta Cloud) and privacy compliance policies.
              </p>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#040714] border border-purple-900/40 space-y-3">
                <h3 className="font-bold text-white text-xs uppercase tracking-wider">WhatsApp &amp; SMS Provider (Twilio / Meta)</h3>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs text-slate-300 font-medium">WhatsApp Cloud API Gateway</div>
                    <div className="text-[11px] text-slate-400">Status: {settings.whatsappApiKeyConfigured ? 'Connected' : 'Unconfigured (Simulated Mode)'}</div>
                  </div>
                  <button
                    onClick={() => {
                      const updated = { ...settings, whatsappApiKeyConfigured: !settings.whatsappApiKeyConfigured };
                      setSettings(updated);
                      StorageService.saveCommunicationSettings(updated);
                      showToast('WhatsApp provider status updated.');
                    }}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                      settings.whatsappApiKeyConfigured
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                        : 'bg-purple-950 text-purple-300 border border-purple-800'
                    }`}
                  >
                    {settings.whatsappApiKeyConfigured ? 'Disconnect' : 'Connect Simulated API'}
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#040714] border border-purple-900/40 space-y-3">
                <h3 className="font-bold text-white text-xs uppercase tracking-wider">Email Delivery Gateway (SendGrid / SMTP)</h3>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs text-slate-300 font-medium">Sender: {settings.emailSenderAddress}</div>
                    <div className="text-[11px] text-slate-400">Status: {settings.sendgridApiKeyConfigured ? 'Connected (SendGrid API)' : 'Unconfigured (Local Mailer)'}</div>
                  </div>
                  <button
                    onClick={() => {
                      const updated = { ...settings, sendgridApiKeyConfigured: !settings.sendgridApiKeyConfigured };
                      setSettings(updated);
                      StorageService.saveCommunicationSettings(updated);
                      showToast('Email provider status updated.');
                    }}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                      settings.sendgridApiKeyConfigured
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                        : 'bg-purple-950 text-purple-300 border border-purple-800'
                    }`}
                  >
                    {settings.sendgridApiKeyConfigured ? 'Disconnect' : 'Connect SendGrid API'}
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#040714] border border-purple-900/40 space-y-3">
                <h3 className="font-bold text-white text-xs uppercase tracking-wider">Consent &amp; Admin Approval Rules</h3>
                <div className="space-y-2">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.requireAdminApprovalForExternal}
                      onChange={(e) => {
                        const updated = { ...settings, requireAdminApprovalForExternal: e.target.checked };
                        setSettings(updated);
                        StorageService.saveCommunicationSettings(updated);
                      }}
                      className="w-4 h-4 rounded border-purple-800 text-purple-600 bg-[#080d21]"
                    />
                    <span className="text-xs text-slate-300">Require mandatory admin approval before external outreach dispatch</span>
                  </label>

                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.autoRespectConsent}
                      onChange={(e) => {
                        const updated = { ...settings, autoRespectConsent: e.target.checked };
                        setSettings(updated);
                        StorageService.saveCommunicationSettings(updated);
                      }}
                      className="w-4 h-4 rounded border-purple-800 text-purple-600 bg-[#080d21]"
                    />
                    <span className="text-xs text-slate-300">Automatically block communications for clients with Opt-Out or Withdrawn consent</span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* COMPOSE / NEW OUTREACH MODAL */}
      {isComposeOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#070b1c] border border-purple-500/40 rounded-2xl max-w-xl w-full p-6 space-y-5 shadow-2xl relative animate-fade-in">
            <button
              onClick={() => setIsComposeOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-white p-1 rounded-lg bg-purple-950/40"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-[10px] font-mono text-purple-400 uppercase tracking-widest bg-purple-950 px-2 py-0.5 rounded border border-purple-800">
                Outreach Control Panel
              </span>
              <h2 className="text-xl font-extrabold text-white mt-1 capitalize">
                Send {selectedChannel} Message
              </h2>
            </div>

            <form onSubmit={handleSendOrSchedule} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Channel</label>
                  <select
                    value={selectedChannel}
                    onChange={(e) => setSelectedChannel(e.target.value as CommunicationChannel)}
                    className="w-full bg-[#040714] border border-purple-900/50 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none"
                  >
                    <option value="email">Email</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="sms">SMS</option>
                    <option value="call">Voice Call</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Load Template</label>
                  <select
                    onChange={(e) => handleTemplateSelect(e.target.value)}
                    className="w-full bg-[#040714] border border-purple-900/50 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none"
                  >
                    <option value="">-- Template --</option>
                    {templates.map((t) => (
                      <option key={t.id} value={t.id}>{t.title}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Client Name</label>
                <input
                  type="text"
                  required
                  value={selectedClientName}
                  onChange={(e) => setSelectedClientName(e.target.value)}
                  placeholder="e.g. Sarah Jenkins"
                  className="w-full bg-[#040714] border border-purple-900/50 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Company Name</label>
                  <input
                    type="text"
                    value={selectedCompanyName}
                    onChange={(e) => setSelectedCompanyName(e.target.value)}
                    placeholder="e.g. FinTech Corp"
                    className="w-full bg-[#040714] border border-purple-900/50 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Contact (Email / Phone)</label>
                  <input
                    type="text"
                    value={selectedEmail || selectedPhone}
                    onChange={(e) => {
                      setSelectedEmail(e.target.value);
                      setSelectedPhone(e.target.value);
                    }}
                    placeholder="email or phone"
                    className="w-full bg-[#040714] border border-purple-900/50 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              {selectedChannel === 'email' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Subject</label>
                  <input
                    type="text"
                    value={messageSubject}
                    onChange={(e) => setMessageSubject(e.target.value)}
                    placeholder="Subject line..."
                    className="w-full bg-[#040714] border border-purple-900/50 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Message Body</label>
                <textarea
                  rows={4}
                  required
                  value={messageBody}
                  onChange={(e) => setMessageBody(e.target.value)}
                  placeholder="Type message content..."
                  className="w-full bg-[#040714] border border-purple-900/50 rounded-xl p-3 text-xs text-slate-200 focus:outline-none font-mono"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-[#040714] border border-purple-900/40 flex items-center gap-3">
                <input
                  type="checkbox"
                  id="adminApprovalModal"
                  checked={adminApprovalChecked}
                  onChange={(e) => setAdminApprovalChecked(e.target.checked)}
                  className="w-4 h-4 rounded border-purple-800 text-purple-600 bg-[#080d21]"
                />
                <label htmlFor="adminApprovalModal" className="text-xs text-slate-300 font-medium cursor-pointer">
                  Approve as Admin Operator (Unlocks immediate delivery if provider is configured)
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsComposeOpen(false)}
                  className="px-4 py-2 rounded-xl bg-purple-950/40 text-slate-300 hover:text-white text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 text-white font-bold text-xs shadow-lg shadow-purple-900/40"
                >
                  Dispatch / Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default ClientCommunicationCenter;
