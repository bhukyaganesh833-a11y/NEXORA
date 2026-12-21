import React, { useState, useEffect, useMemo } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  Users,
  ShieldCheck,
  ShieldAlert,
  Mail,
  Phone,
  Calendar,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Plus,
  Search,
  RefreshCw,
  LogIn,
  LogOut,
  Settings,
  Lock,
  Ban,
  Send,
  Trash2,
  FlaskConical,
  ClipboardCheck,
  History,
  Bot,
} from 'lucide-react';
import { auth, signInWithGoogle, signOutFirebase, isFirebaseQuotaError, getFirebaseUpgradeUrl } from '../../firebase';
import {
  ACQUISITION_LEAD_STAGES,
  AcquisitionLead,
  AcquisitionLeadStage,
  AcquisitionConsentStatus,
  PreferredOutreachChannel,
  OutreachAuditLog,
  SellbirdWebhookEventRecord,
  SellbirdIntegrationStatus,
} from '../../types';
import {
  subscribeAcquisitionLeads,
  subscribeWebhookEvents,
  fetchOutreachLogs,
  createAcquisitionLead,
  reviewAcquisitionLead,
  setHumanOutreachApproval,
  updateLeadStage,
  updateLeadCompliancePreferences,
  deleteAcquisitionLead,
  syncPendingWebhookEventsToFirestore,
  fetchSellbirdStatus,
  executeCompliantOutreach,
  isAdminUser,
} from '../../services/acquisitionFirestore';
import { SellbirdSettingsPanel } from './SellbirdSettingsPanel';
import { ClientAcquisitionAgentPanel } from './ClientAcquisitionAgentPanel';

interface ClientAcquisitionDashboardProps {
  initialView?: 'pipeline' | 'agent' | 'settings';
}

export const ClientAcquisitionDashboard: React.FC<ClientAcquisitionDashboardProps> = ({
  initialView = 'pipeline',
}) => {
  const [subView, setSubView] = useState<'pipeline' | 'agent' | 'settings'>(initialView);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [leads, setLeads] = useState<AcquisitionLead[]>([]);
  const [webhookEvents, setWebhookEvents] = useState<SellbirdWebhookEventRecord[]>([]);
  const [sellbirdStatus, setSellbirdStatus] = useState<SellbirdIntegrationStatus | null>(null);

  const [selectedStage, setSelectedStage] = useState<'ALL' | AcquisitionLeadStage>('ALL');
  const [recordModeFilter, setRecordModeFilter] = useState<'all' | 'live' | 'simulated'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);

  const [auditLogs, setAuditLogs] = useState<OutreachAuditLog[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [syncingInbox, setSyncingInbox] = useState(false);

  // Manual Intake Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCompany, setNewCompany] = useState('');
  const [newContact, setNewContact] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newRequirements, setNewRequirements] = useState('');
  const [newSource, setNewSource] = useState('Direct Enterprise Inbound');
  const [newConsent, setNewConsent] = useState<AcquisitionConsentStatus>('granted');
  const [newPreferredChannel, setNewPreferredChannel] = useState<PreferredOutreachChannel>('email');
  const [newPrivacyBasis, setNewPrivacyBasis] = useState('Explicit Inbound Inquiry Consent');
  const [savingNewLead, setSavingNewLead] = useState(false);

  // Review & Outreach Inspector Form State
  const [reviewNotes, setReviewNotes] = useState('');
  const [outreachChannel, setOutreachChannel] = useState<'email' | 'call'>('email');
  const [outreachSubject, setOutreachSubject] = useState('');
  const [outreachMessage, setOutreachMessage] = useState('');
  const [dispatchingOutreach, setDispatchingOutreach] = useState(false);

  useEffect(() => {
    setSubView(initialView);
  }, [initialView]);

  useEffect(() => {
    fetchSellbirdStatus()
      .then(setSellbirdStatus)
      .catch(() => {});
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setLeads([]);
      setWebhookEvents([]);
      return;
    }

    const unsubLeads = subscribeAcquisitionLeads(
      user,
      (rows) => setLeads(rows),
      (err) => setErrorMsg(err.message)
    );

    const unsubEvents = subscribeWebhookEvents(
      user,
      (events) => setWebhookEvents(events),
      (err) => setErrorMsg(err.message)
    );

    return () => {
      unsubLeads();
      unsubEvents();
    };
  }, [authReady, user]);

  const selectedLead = useMemo(
    () => leads.find((l) => l.id === selectedLeadId) || leads[0] || null,
    [leads, selectedLeadId]
  );

  useEffect(() => {
    if (!selectedLead) {
      setAuditLogs([]);
      return;
    }
    setReviewNotes(selectedLead.outreachApprovalNotes || '');
    setOutreachSubject(`NEXORA AI Engineering Proposal for ${selectedLead.companyName}`);
    setOutreachMessage(
      `Hi ${selectedLead.contactName},\n\nThank you for sharing your requirements for ${selectedLead.companyName}. Our solutions team at NEXORA AI has reviewed your scope and would be glad to walk through next steps.`
    );
    if (selectedLead.preferredChannel === 'call' || selectedLead.doNotEmail) {
      setOutreachChannel('call');
    } else {
      setOutreachChannel('email');
    }

    let cancelled = false;
    setLoadingLogs(true);
    fetchOutreachLogs(selectedLead.id)
      .then((logs) => {
        if (!cancelled) setAuditLogs(logs);
      })
      .catch((err) => {
        if (!cancelled) setErrorMsg(err?.message || 'Failed to load outreach audit logs.');
      })
      .finally(() => {
        if (!cancelled) setLoadingLogs(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedLead?.id]);

  const handleSyncWebhookInbox = async () => {
    if (!user || !user.emailVerified) {
      setErrorMsg('Please sign in with Google before syncing webhook events to Firestore.');
      return;
    }
    setSyncingInbox(true);
    setErrorMsg(null);
    try {
      const result = await syncPendingWebhookEventsToFirestore(user, leads);
      const updatedStatus = await fetchSellbirdStatus();
      setSellbirdStatus(updatedStatus);
      if (result.syncedCount > 0) {
        setStatusMsg(
          `Synced ${result.syncedCount} event(s) into Firestore${
            result.simulatedCount > 0 ? ` (${result.simulatedCount} Simulated Test Mode)` : ''
          }.`
        );
      } else {
        setStatusMsg('No pending backend webhook events to sync.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to sync webhook events.');
    } finally {
      setSyncingInbox(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Google authentication was cancelled or failed.');
    }
  };

  const handleCreateManualLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingNewLead(true);
    setErrorMsg(null);
    try {
      const id = await createAcquisitionLead(user, {
        companyName: newCompany,
        contactName: newContact,
        businessEmail: newEmail,
        phone: newPhone,
        requirements: newRequirements,
        leadSource: newSource,
        consentStatus: newConsent,
        preferredChannel: newPreferredChannel,
        privacyRuleBasis: newPrivacyBasis,
        isSimulated: false,
      });
      setSelectedLeadId(id);
      setShowAddModal(false);
      setNewCompany('');
      setNewContact('');
      setNewEmail('');
      setNewPhone('');
      setNewRequirements('');
      setStatusMsg('Prospect saved to Firebase Firestore at stage "New" (pending admin review).');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save prospect to Firestore.');
    } finally {
      setSavingNewLead(false);
    }
  };

  const handleAdminReview = async (status: 'approved_for_outreach' | 'hold' | 'rejected') => {
    if (!user || !selectedLead) return;
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await reviewAcquisitionLead(user, selectedLead, {
        reviewStatus: status,
        notes: reviewNotes,
        advanceToReviewed: status === 'approved_for_outreach',
      });
      const updatedLogs = await fetchOutreachLogs(selectedLead.id);
      setAuditLogs(updatedLogs);
      setStatusMsg(`Prospect review updated to "${status}".`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to update review decision.');
    }
  };

  const handleToggleHumanApproval = async (approve: boolean) => {
    if (!user || !selectedLead) return;
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await setHumanOutreachApproval(user, selectedLead, approve, reviewNotes);
      const updatedLogs = await fetchOutreachLogs(selectedLead.id);
      setAuditLogs(updatedLogs);
      setStatusMsg(
        approve
          ? 'Human outreach approval GRANTED. Email/Call actions unlocked per contact preferences.'
          : 'Human outreach approval REVOKED.'
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to update human approval gate.');
    }
  };

  const handleStageChange = async (stage: AcquisitionLeadStage) => {
    if (!user || !selectedLead) return;
    setErrorMsg(null);
    try {
      await updateLeadStage(user, selectedLead, stage);
      const updatedLogs = await fetchOutreachLogs(selectedLead.id);
      setAuditLogs(updatedLogs);
      setStatusMsg(`Lead stage moved to "${stage}".`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to update lead stage.');
    }
  };

  const handleEnforceOptOut = async () => {
    if (!user || !selectedLead) return;
    setErrorMsg(null);
    try {
      await updateLeadCompliancePreferences(user, selectedLead, {
        optedOut: true,
        consentStatus: 'opted_out',
        preferredChannel: 'none',
        doNotCall: true,
        doNotEmail: true,
        privacyRuleBasis: 'Prospect Opt-Out Enforced (GDPR/CAN-SPAM/DNC)',
      });
      const updatedLogs = await fetchOutreachLogs(selectedLead.id);
      setAuditLogs(updatedLogs);
      setStatusMsg('Opt-out enforced. All outbound email and call capabilities are permanently blocked.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to enforce opt-out.');
    }
  };

  const handleUpdatePreferences = async (
    consentStatus: AcquisitionConsentStatus,
    preferredChannel: PreferredOutreachChannel,
    doNotEmail: boolean,
    doNotCall: boolean
  ) => {
    if (!user || !selectedLead) return;
    setErrorMsg(null);
    try {
      await updateLeadCompliancePreferences(user, selectedLead, {
        optedOut: consentStatus === 'opted_out' || consentStatus === 'withdrawn',
        consentStatus,
        preferredChannel,
        doNotEmail,
        doNotCall,
        privacyRuleBasis:
          consentStatus === 'granted'
            ? 'Verified B2B Consent Granted'
            : consentStatus === 'opted_out'
            ? 'Opt-Out Honored'
            : 'Pending Verification',
      });
      const updatedLogs = await fetchOutreachLogs(selectedLead.id);
      setAuditLogs(updatedLogs);
      setStatusMsg('Consent & contact preferences updated in Firestore.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to update compliance preferences.');
    }
  };

  const handleExecuteOutreach = async () => {
    if (!user || !selectedLead) return;
    setDispatchingOutreach(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const result = await executeCompliantOutreach(user, selectedLead, {
        channel: outreachChannel,
        subject: outreachSubject,
        message: outreachMessage,
      });
      const updatedLogs = await fetchOutreachLogs(selectedLead.id);
      setAuditLogs(updatedLogs);
      setStatusMsg(
        result.simulated
          ? `[Simulated Test Mode] ${result.summary}`
          : result.summary
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Outreach dispatch failed.');
    } finally {
      setDispatchingOutreach(false);
    }
  };

  const handleDeleteLead = async () => {
    if (!user || !selectedLead) return;
    setErrorMsg(null);
    try {
      await deleteAcquisitionLead(selectedLead.id);
      setSelectedLeadId(null);
      setStatusMsg('Lead record deleted from Firestore.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to delete lead.');
    }
  };

  const filteredLeads = useMemo(() => {
    return leads.filter((l) => {
      if (selectedStage !== 'ALL' && l.leadStage !== selectedStage) return false;
      if (recordModeFilter === 'live' && l.isSimulated) return false;
      if (recordModeFilter === 'simulated' && !l.isSimulated) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const hay = `${l.companyName} ${l.contactName} ${l.businessEmail} ${l.leadSource} ${l.requirements}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [leads, selectedStage, recordModeFilter, searchTerm]);

  const stageCounts = useMemo(() => {
    const map: Record<string, number> = {};
    ACQUISITION_LEAD_STAGES.forEach((s) => (map[s] = 0));
    leads.forEach((l) => {
      map[l.leadStage] = (map[l.leadStage] || 0) + 1;
    });
    return map;
  }, [leads]);

  const kpis = useMemo(() => {
    const pendingReview = leads.filter((l) => l.reviewStatus === 'pending_review').length;
    const outreachApproved = leads.filter((l) => l.humanOutreachApproved && !l.optedOut).length;
    const meetingsBooked = leads.filter((l) => l.leadStage === 'Meeting Booked' || l.meetingStatus === 'scheduled').length;
    const optedOutCount = leads.filter((l) => l.optedOut || l.consentStatus === 'opted_out').length;
    return { pendingReview, outreachApproved, meetingsBooked, optedOutCount };
  }, [leads]);

  const isSelectedOutreachEligible = Boolean(
    selectedLead &&
      !selectedLead.optedOut &&
      selectedLead.consentStatus === 'granted' &&
      selectedLead.reviewStatus === 'approved_for_outreach' &&
      selectedLead.humanOutreachApproved &&
      ((outreachChannel === 'email' &&
        !selectedLead.doNotEmail &&
        selectedLead.preferredChannel !== 'call' &&
        selectedLead.preferredChannel !== 'none') ||
        (outreachChannel === 'call' &&
          !selectedLead.doNotCall &&
          selectedLead.preferredChannel !== 'email' &&
          selectedLead.preferredChannel !== 'none'))
  );

  return (
    <div className="space-y-6">
      {/* Module Header Bar */}
      <div className="bg-[#0a0f1f] border border-purple-900/40 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg font-bold text-white tracking-tight">
              NEXORA AI Client Acquisition &amp; Lead Management
            </h2>
            <span
              className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full border ${
                sellbirdStatus?.connected
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                  : 'bg-amber-950 text-amber-300 border-amber-700'
              }`}
            >
              Sellbird: {sellbirdStatus?.connected ? 'Connected' : 'Integration Not Connected'}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Firestore-backed lead intake, 8-stage pipeline, Sellbird webhook signature validation, mandatory admin review, human-approved outreach, and opt-out enforcement.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-[#060a14] border border-slate-800 p-1">
            <button
              onClick={() => setSubView('pipeline')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                subView === 'pipeline' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Lead Pipeline
            </button>
            <button
              onClick={() => setSubView('agent')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                subView === 'agent' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              Acquisition Agent
            </button>
            <button
              onClick={() => setSubView('settings')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                subView === 'settings' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              Sellbird Settings
            </button>
          </div>

          {user ? (
            <div className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-xl bg-[#060a14] border border-slate-800 text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span className="text-slate-200 truncate max-w-[160px]">{user.email}</span>
              {isAdminUser(user) && (
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-700">
                  ADMIN
                </span>
              )}
              <button
                onClick={() => signOutFirebase()}
                className="text-slate-400 hover:text-red-300 ml-1"
                title="Sign out of Firebase"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={handleGoogleSignIn}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-xs font-semibold text-white flex items-center gap-1.5"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign In (Google)
            </button>
          )}
        </div>
      </div>

      {/* Global Feedback Banners */}
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-800/60 text-xs text-red-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            <span>
              {errorMsg}
              {isFirebaseQuotaError(errorMsg) && (
                <>
                  {' '}
                  <a
                    href={getFirebaseUpgradeUrl()}
                    target="_blank"
                    rel="noreferrer"
                    className="underline text-cyan-300"
                  >
                    Open Firebase Console Usage &amp; Upgrade
                  </a>
                </>
              )}
            </span>
          </div>
          <button onClick={() => setErrorMsg(null)} className="text-red-300 hover:text-white text-[11px]">
            Dismiss
          </button>
        </div>
      )}

      {statusMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-800/60 text-xs text-emerald-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{statusMsg}</span>
          </div>
          <button onClick={() => setStatusMsg(null)} className="text-emerald-300 hover:text-white text-[11px]">
            Dismiss
          </button>
        </div>
      )}

      {subView === 'settings' ? (
        <SellbirdSettingsPanel
          user={user}
          webhookEvents={webhookEvents}
          onSyncInbox={handleSyncWebhookInbox}
          onNavigateToPipeline={() => setSubView('pipeline')}
        />
      ) : subView === 'agent' ? (
        <ClientAcquisitionAgentPanel
          user={user}
          onRefreshLeads={() => {}}
          onNavigateToPipeline={() => setSubView('pipeline')}
        />
      ) : !user || !user.emailVerified ? (
        /* Auth Required Gate to protect Firestore PII */
        <div className="bg-[#0a0f1f] border border-slate-800 rounded-2xl p-8 text-center max-w-2xl mx-auto space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-purple-950 border border-purple-700/60 flex items-center justify-center mx-auto text-purple-300">
            <Lock className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-white">
            Authenticate to Access Protected Lead &amp; PII Pipeline
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed max-w-lg mx-auto">
            Lead records contain business emails, contact names, and project requirements protected by Firestore security rules. Sign in with your verified Google account to review incoming leads, authorize outreach, and sync Sellbird webhook events.
          </p>
          <button
            onClick={handleGoogleSignIn}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 text-xs font-semibold text-white inline-flex items-center gap-2 shadow-lg shadow-purple-900/30"
          >
            <LogIn className="w-4 h-4" />
            Sign in with Google
          </button>
        </div>
      ) : (
        <>
          {/* Real KPI Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              { label: 'Total Leads (Firestore)', value: leads.length, accent: 'text-white' },
              { label: 'Pending Admin Review', value: kpis.pendingReview, accent: 'text-amber-300' },
              { label: 'Human-Approved Outreach', value: kpis.outreachApproved, accent: 'text-emerald-300' },
              { label: 'Meetings Booked', value: kpis.meetingsBooked, accent: 'text-cyan-300' },
              { label: 'Opt-Outs Protected', value: kpis.optedOutCount, accent: 'text-red-300' },
            ].map((card) => (
              <div key={card.label} className="bg-[#0a0f1f] border border-slate-800 rounded-2xl p-4">
                <span className="text-[11px] text-slate-400 block">{card.label}</span>
                <span className={`text-2xl font-bold font-mono mt-1 block ${card.accent}`}>{card.value}</span>
              </div>
            ))}
          </div>

          {/* Pipeline Action Toolbar + 8 Stage Filter Chips */}
          <div className="bg-[#0a0f1f] border border-slate-800 rounded-2xl p-4 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 flex-1">
                <div className="relative flex-1 min-w-[200px] max-w-sm">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search company, contact, email, or source..."
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#060a14] border border-slate-800 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-purple-500"
                  />
                </div>

                <select
                  value={recordModeFilter}
                  onChange={(e) => setRecordModeFilter(e.target.value as any)}
                  className="px-3 py-2 rounded-xl bg-[#060a14] border border-slate-800 text-xs text-slate-200"
                >
                  <option value="all">All Records (Live + Simulated)</option>
                  <option value="live">Live / Manual Leads Only</option>
                  <option value="simulated">Simulated Test Mode Only</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleSyncWebhookInbox}
                  disabled={syncingInbox}
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-cyan-500 text-xs font-semibold text-cyan-300 flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingInbox ? 'animate-spin' : ''}`} />
                  Sync Webhook Inbox ({sellbirdStatus?.pendingInboxCount ?? 0})
                </button>
                <button
                  onClick={() => setShowAddModal(true)}
                  className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-semibold text-white flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Prospect Manually
                </button>
              </div>
            </div>

            {/* 8 Required Lead Stages Filter Bar */}
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => setSelectedStage('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                  selectedStage === 'ALL'
                    ? 'bg-purple-600/30 border-purple-500 text-white'
                    : 'bg-[#060a14] border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                All ({leads.length})
              </button>
              {ACQUISITION_LEAD_STAGES.map((stage) => (
                <button
                  key={stage}
                  onClick={() => setSelectedStage(stage)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                    selectedStage === stage
                      ? 'bg-purple-600/30 border-purple-500 text-white'
                      : 'bg-[#060a14] border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {stage} ({stageCounts[stage] || 0})
                </button>
              ))}
            </div>
          </div>

          {/* 12-Col Master-Detail Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Lead Queue List */}
            <div className="lg:col-span-5 bg-[#0a0f1f] border border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold">
                  Prospect Queue ({filteredLeads.length})
                </h3>
              </div>

              {filteredLeads.length === 0 ? (
                <div className="p-8 text-center border border-dashed border-slate-800 rounded-xl space-y-2">
                  <p className="text-xs text-slate-300 font-semibold">No leads in this view</p>
                  <p className="text-[11px] text-slate-500">
                    NEXORA AI never fabricates fake leads. Add a real prospect manually, connect Sellbird webhooks, or emit a clearly labelled test lead in Sellbird Settings → Simulated Test Mode.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-[680px] overflow-y-auto pr-1">
                  {filteredLeads.map((lead) => {
                    const active = selectedLead?.id === lead.id;
                    return (
                      <button
                        key={lead.id}
                        onClick={() => setSelectedLeadId(lead.id)}
                        className={`w-full text-left p-3.5 rounded-xl border transition-all space-y-2 ${
                          active
                            ? 'bg-purple-950/30 border-purple-500/70'
                            : 'bg-[#060a14] border-slate-800/90 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-white truncate">{lead.companyName}</p>
                            <p className="text-xs text-slate-400 truncate">
                              {lead.contactName} • {lead.businessEmail}
                            </p>
                          </div>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-cyan-300 border border-slate-700 shrink-0">
                            {lead.leadStage}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-800">
                            {lead.leadSource}
                          </span>
                          {lead.isSimulated && (
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800 flex items-center gap-1">
                              <FlaskConical className="w-2.5 h-2.5" />
                              SIMULATED
                            </span>
                          )}
                          {lead.optedOut ? (
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-950 text-red-300 border border-red-800">
                              OPTED OUT
                            </span>
                          ) : lead.humanOutreachApproved ? (
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                              OUTREACH APPROVED
                            </span>
                          ) : (
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800">
                              {lead.reviewStatus === 'pending_review' ? 'NEEDS ADMIN REVIEW' : 'AWAITING HUMAN APPROVAL'}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right: Prospect Review, Compliance, Approval & Outreach Console */}
            <div className="lg:col-span-7 bg-[#0a0f1f] border border-slate-800 rounded-2xl p-5 space-y-5">
              {!selectedLead ? (
                <div className="p-10 text-center text-xs text-slate-400">
                  Select a prospect on the left to review requirements, verify consent, approve outreach, and manage pipeline progression.
                </div>
              ) : (
                <>
                  {/* Header */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-800 pb-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold text-white">{selectedLead.companyName}</h3>
                        {selectedLead.isSimulated && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-700">
                            SIMULATED TEST RECORD
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-300">
                        {selectedLead.contactName} •{' '}
                        <span className="text-cyan-300">{selectedLead.businessEmail}</span>
                        {selectedLead.phone ? ` • ${selectedLead.phone}` : ''}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Source: <span className="text-slate-200">{selectedLead.leadSource}</span> • Privacy Basis:{' '}
                        <span className="text-slate-200">{selectedLead.privacyRuleBasis}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={selectedLead.leadStage}
                        onChange={(e) => handleStageChange(e.target.value as AcquisitionLeadStage)}
                        className="px-3 py-1.5 rounded-xl bg-[#060a14] border border-purple-700/60 text-xs font-semibold text-white"
                      >
                        {ACQUISITION_LEAD_STAGES.map((st) => (
                          <option key={st} value={st}>
                            Stage: {st}
                          </option>
                        ))}
                      </select>
                      {isAdminUser(user) && (
                        <button
                          onClick={handleDeleteLead}
                          className="p-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-red-700 text-slate-400 hover:text-red-300"
                          title="Delete lead record"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Requirements + Reply / Meeting Webhook Telemetry */}
                  <div className="space-y-3">
                    <div className="p-3.5 rounded-xl bg-[#060a14] border border-slate-800 space-y-1">
                      <span className="text-[10px] font-mono uppercase text-slate-400 font-semibold">
                        Captured Requirements
                      </span>
                      <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
                        {selectedLead.requirements || 'No detailed requirements captured yet.'}
                      </p>
                    </div>

                    {selectedLead.lastReplySummary && (
                      <div className="p-3 rounded-xl bg-cyan-950/20 border border-cyan-800/50 text-xs text-cyan-200">
                        <span className="font-mono text-[10px] uppercase block text-cyan-400 mb-1">
                          Latest Sellbird Reply Event
                        </span>
                        {selectedLead.lastReplySummary}
                      </div>
                    )}

                    {selectedLead.meetingStatus !== 'none' && (
                      <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-800/50 text-xs text-emerald-200 flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>
                          <strong>{selectedLead.meetingTitle || 'Meeting Booked'}</strong>
                          {selectedLead.meetingScheduledFor ? ` — ${selectedLead.meetingScheduledFor}` : ''} (
                          {selectedLead.meetingStatus})
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Opt-Out & Contact Preference Controls */}
                  <div className="p-4 rounded-xl bg-[#060a14] border border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-cyan-400" />
                        Consent, Contact Preferences &amp; Privacy Compliance
                      </span>
                      {!selectedLead.optedOut && (
                        <button
                          onClick={handleEnforceOptOut}
                          className="px-2.5 py-1 rounded-lg bg-red-950/60 border border-red-800/60 hover:bg-red-900/60 text-[11px] font-semibold text-red-200 flex items-center gap-1"
                        >
                          <Ban className="w-3 h-3" />
                          Enforce Opt-Out / DNC
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">Consent Status</label>
                        <select
                          value={selectedLead.consentStatus}
                          onChange={(e) =>
                            handleUpdatePreferences(
                              e.target.value as AcquisitionConsentStatus,
                              selectedLead.preferredChannel,
                              selectedLead.doNotEmail,
                              selectedLead.doNotCall
                            )
                          }
                          className="w-full px-3 py-2 rounded-xl bg-[#0a0f1f] border border-slate-800 text-slate-200"
                        >
                          <option value="granted">granted</option>
                          <option value="pending_verification">pending_verification</option>
                          <option value="opted_out">opted_out</option>
                          <option value="withdrawn">withdrawn</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">Preferred Outreach Channel</label>
                        <select
                          value={selectedLead.preferredChannel}
                          disabled={selectedLead.optedOut}
                          onChange={(e) => {
                            const ch = e.target.value as PreferredOutreachChannel;
                            handleUpdatePreferences(
                              selectedLead.consentStatus,
                              ch,
                              ch === 'call' || ch === 'none',
                              ch === 'email' || ch === 'none'
                            );
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-[#0a0f1f] border border-slate-800 text-slate-200 disabled:opacity-50"
                        >
                          <option value="email">Email Only</option>
                          <option value="call">Phone Call Only</option>
                          <option value="either">Email or Call</option>
                          <option value="none">None (Blocked)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Step 1: Admin Review + Step 2: Human Approval Gate */}
                  <div className="p-4 rounded-xl bg-[#060a14] border border-purple-900/40 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <ClipboardCheck className="w-4 h-4 text-purple-400" />
                        Pre-Outreach Admin Review &amp; Human Approval Gate
                      </span>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                          selectedLead.reviewStatus === 'approved_for_outreach'
                            ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                            : selectedLead.reviewStatus === 'rejected'
                            ? 'bg-red-950 text-red-300 border-red-800'
                            : 'bg-amber-950 text-amber-300 border-amber-800'
                        }`}
                      >
                        Review: {selectedLead.reviewStatus}
                      </span>
                    </div>

                    <textarea
                      rows={2}
                      value={reviewNotes}
                      onChange={(e) => setReviewNotes(e.target.value)}
                      placeholder="Admin review notes (ICP fit, verified requirements, compliance check)..."
                      className="w-full px-3 py-2 rounded-xl bg-[#0a0f1f] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
                    />

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => handleAdminReview('approved_for_outreach')}
                        disabled={selectedLead.optedOut}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600/20 border border-emerald-600/50 hover:bg-emerald-600/30 disabled:opacity-40 text-xs font-semibold text-emerald-200 flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approve Review (Advance to Reviewed)
                      </button>
                      <button
                        onClick={() => handleAdminReview('hold')}
                        className="px-3 py-1.5 rounded-xl bg-amber-600/20 border border-amber-600/50 hover:bg-amber-600/30 text-xs font-semibold text-amber-200"
                      >
                        Place on Hold
                      </button>
                      <button
                        onClick={() => handleAdminReview('rejected')}
                        className="px-3 py-1.5 rounded-xl bg-red-600/20 border border-red-600/50 hover:bg-red-600/30 text-xs font-semibold text-red-200 flex items-center gap-1.5"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Reject Prospect
                      </button>
                    </div>

                    {/* Explicit Human Approval Gate */}
                    <div className="pt-2 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-white">
                          Human Approval for Outbound Email / Call:{' '}
                          <span
                            className={
                              selectedLead.humanOutreachApproved ? 'text-emerald-400' : 'text-amber-300'
                            }
                          >
                            {selectedLead.humanOutreachApproved ? 'GRANTED' : 'NOT APPROVED'}
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Outbound actions remain locked until Consent = granted, Admin Review = approved, and Human Approval = granted.
                        </p>
                      </div>

                      {selectedLead.humanOutreachApproved ? (
                        <button
                          onClick={() => handleToggleHumanApproval(false)}
                          className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-red-500 text-xs font-semibold text-red-300 shrink-0"
                        >
                          Revoke Human Approval
                        </button>
                      ) : (
                        <button
                          onClick={() => handleToggleHumanApproval(true)}
                          disabled={
                            selectedLead.optedOut ||
                            selectedLead.consentStatus !== 'granted' ||
                            selectedLead.reviewStatus !== 'approved_for_outreach'
                          }
                          className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-xs font-semibold text-white shrink-0"
                        >
                          Grant Human Approval
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Step 3: Compliant Outreach Composer */}
                  <div className="p-4 rounded-xl bg-[#060a14] border border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">
                        Human-Approved Outreach Execution
                      </span>
                      <div className="inline-flex rounded-lg bg-[#0a0f1f] border border-slate-800 p-0.5">
                        <button
                          onClick={() => setOutreachChannel('email')}
                          className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1 ${
                            outreachChannel === 'email' ? 'bg-purple-600 text-white' : 'text-slate-400'
                          }`}
                        >
                          <Mail className="w-3 h-3" /> Email
                        </button>
                        <button
                          onClick={() => setOutreachChannel('call')}
                          className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1 ${
                            outreachChannel === 'call' ? 'bg-purple-600 text-white' : 'text-slate-400'
                          }`}
                        >
                          <Phone className="w-3 h-3" /> Call
                        </button>
                      </div>
                    </div>

                    {!isSelectedOutreachEligible && (
                      <div className="p-2.5 rounded-lg bg-amber-950/30 border border-amber-800/50 text-[11px] text-amber-200 flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>
                          {selectedLead.optedOut
                            ? 'Blocked: Prospect has opted out / DNC active.'
                            : selectedLead.consentStatus !== 'granted'
                            ? `Blocked: Consent status is "${selectedLead.consentStatus}".`
                            : selectedLead.reviewStatus !== 'approved_for_outreach'
                            ? 'Blocked: Complete Admin Review approval first.'
                            : !selectedLead.humanOutreachApproved
                            ? 'Blocked: Grant explicit Human Approval above before sending emails or initiating calls.'
                            : `Blocked: Prospect contact preference blocks ${outreachChannel}.`}
                        </span>
                      </div>
                    )}

                    {outreachChannel === 'email' && (
                      <input
                        type="text"
                        value={outreachSubject}
                        onChange={(e) => setOutreachSubject(e.target.value)}
                        placeholder="Email subject line..."
                        className="w-full px-3 py-2 rounded-xl bg-[#0a0f1f] border border-slate-800 text-xs text-slate-200"
                      />
                    )}

                    <textarea
                      rows={3}
                      value={outreachMessage}
                      onChange={(e) => setOutreachMessage(e.target.value)}
                      placeholder={
                        outreachChannel === 'email' ? 'Email outreach body...' : 'Call script & agenda...'
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[#0a0f1f] border border-slate-800 text-xs text-slate-200"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-400">
                        {selectedLead.isSimulated
                          ? 'Simulated Test Lead: Dispatches cleanly in Simulated Test Mode only.'
                          : sellbirdStatus?.hasApiKey
                          ? 'Live Mode: Dispatches via configured Sellbird backend API.'
                          : 'Integration Not Connected: Live outreach blocked until SELLBIRD_API_KEY is set.'}
                      </span>
                      <button
                        onClick={handleExecuteOutreach}
                        disabled={!isSelectedOutreachEligible || dispatchingOutreach}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 disabled:opacity-40 text-xs font-semibold text-white flex items-center gap-1.5"
                      >
                        <Send className="w-3.5 h-3.5" />
                        {dispatchingOutreach
                          ? 'Processing...'
                          : outreachChannel === 'email'
                          ? 'Send Approved Email'
                          : 'Initiate Approved Call'}
                      </button>
                    </div>
                  </div>

                  {/* Per-Lead Immutable Audit Trail */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5" />
                      Compliance &amp; Outreach Audit Trail ({auditLogs.length})
                    </h4>
                    {loadingLogs ? (
                      <p className="text-xs text-slate-500">Loading audit logs...</p>
                    ) : auditLogs.length === 0 ? (
                      <p className="text-xs text-slate-500">No audit logs recorded yet.</p>
                    ) : (
                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {auditLogs.map((log) => (
                          <div
                            key={log.id}
                            className="p-2.5 rounded-xl bg-[#060a14] border border-slate-800/80 text-[11px] flex flex-col gap-1"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-purple-300">{log.actionType}</span>
                                <span className="text-slate-500">• {log.actorEmail}</span>
                              </div>
                              <span className="text-slate-500 font-mono">
                                {new Date(log.createdAtIso).toLocaleString()}
                              </span>
                            </div>
                            <p className="text-slate-300">{log.summary}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}

      {/* Manual Prospect Intake Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0a0f1f] border border-purple-800/50 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white">Add Verified Prospect Lead to Firestore</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleCreateManualLead} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 block mb-1">Company Name *</label>
                  <input
                    required
                    value={newCompany}
                    onChange={(e) => setNewCompany(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#060a14] border border-slate-800 text-slate-200"
                  />
                </div>
                <div>
                  <label className="text-slate-300 block mb-1">Contact Name *</label>
                  <input
                    required
                    value={newContact}
                    onChange={(e) => setNewContact(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#060a14] border border-slate-800 text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 block mb-1">Business Email *</label>
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#060a14] border border-slate-800 text-slate-200"
                  />
                </div>
                <div>
                  <label className="text-slate-300 block mb-1">Phone (Optional)</label>
                  <input
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#060a14] border border-slate-800 text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 block mb-1">Lead Source</label>
                  <input
                    required
                    value={newSource}
                    onChange={(e) => setNewSource(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#060a14] border border-slate-800 text-slate-200"
                  />
                </div>
                <div>
                  <label className="text-slate-300 block mb-1">Consent Status</label>
                  <select
                    value={newConsent}
                    onChange={(e) => setNewConsent(e.target.value as AcquisitionConsentStatus)}
                    className="w-full px-3 py-2 rounded-xl bg-[#060a14] border border-slate-800 text-slate-200"
                  >
                    <option value="granted">granted</option>
                    <option value="pending_verification">pending_verification</option>
                    <option value="opted_out">opted_out</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 block mb-1">Preferred Channel</label>
                  <select
                    value={newPreferredChannel}
                    onChange={(e) => setNewPreferredChannel(e.target.value as PreferredOutreachChannel)}
                    className="w-full px-3 py-2 rounded-xl bg-[#060a14] border border-slate-800 text-slate-200"
                  >
                    <option value="email">Email</option>
                    <option value="call">Phone Call</option>
                    <option value="either">Either</option>
                    <option value="none">None</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-300 block mb-1">Privacy Rule Basis</label>
                  <input
                    required
                    value={newPrivacyBasis}
                    onChange={(e) => setNewPrivacyBasis(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#060a14] border border-slate-800 text-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-300 block mb-1">Software Requirements</label>
                <textarea
                  rows={3}
                  value={newRequirements}
                  onChange={(e) => setNewRequirements(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#060a14] border border-slate-800 text-slate-200"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-slate-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingNewLead}
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold"
                >
                  {savingNewLead ? 'Saving to Firestore...' : 'Save Lead (Pending Review)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
