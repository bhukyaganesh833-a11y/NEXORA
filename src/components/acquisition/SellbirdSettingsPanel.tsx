import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import {
  ShieldCheck,
  ShieldAlert,
  Webhook,
  Copy,
  Check,
  RefreshCw,
  FlaskConical,
  Lock,
  Database,
  Cpu,
  AlertTriangle,
  Save,
  CheckCircle2,
  XCircle,
  Send,
} from 'lucide-react';
import {
  AcquisitionPolicySettings,
  SellbirdIntegrationStatus,
  SellbirdWebhookEventRecord,
  AcquisitionConsentStatus,
  PreferredOutreachChannel,
} from '../../types';
import {
  fetchSellbirdStatus,
  loadAcquisitionPolicySettings,
  saveAcquisitionPolicySettings,
  emitSimulatedTestEvent,
  isAdminUser,
} from '../../services/acquisitionFirestore';

interface SellbirdSettingsPanelProps {
  user: User | null;
  webhookEvents: SellbirdWebhookEventRecord[];
  onSyncInbox: () => Promise<void>;
  onNavigateToPipeline?: () => void;
}

export const SellbirdSettingsPanel: React.FC<SellbirdSettingsPanelProps> = ({
  user,
  webhookEvents,
  onSyncInbox,
  onNavigateToPipeline,
}) => {
  const [status, setStatus] = useState<SellbirdIntegrationStatus | null>(null);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [noticeBanner, setNoticeBanner] = useState<string | null>(null);

  const [policy, setPolicy] = useState<AcquisitionPolicySettings>({
    requireAdminReviewBeforeOutreach: true,
    requireHumanApprovalForEmail: true,
    requireHumanApprovalForCall: true,
    autoRespectOptOuts: true,
    privacyJurisdiction: 'GDPR + CCPA + CAN-SPAM Compliant',
  });
  const [savingPolicy, setSavingPolicy] = useState(false);

  // Simulated Test Mode Form
  const [simEventType, setSimEventType] = useState<'lead' | 'reply' | 'meeting' | 'opt_out'>('lead');
  const [simCompany, setSimCompany] = useState('Apex Logistics Test Corp');
  const [simContact, setSimContact] = useState('Jordan Rivera');
  const [simEmail, setSimEmail] = useState('jordan.rivera@apex-test.example');
  const [simRequirements, setSimRequirements] = useState(
    'Custom SaaS logistics analytics dashboard with role-based access and automated invoice workflows.'
  );
  const [simConsent, setSimConsent] = useState<AcquisitionConsentStatus>('granted');
  const [simChannel, setSimChannel] = useState<PreferredOutreachChannel>('email');
  const [simReplyText, setSimReplyText] = useState('Interested in reviewing an architecture scope next Tuesday.');
  const [simMeetingTitle, setSimMeetingTitle] = useState('NEXORA Discovery & Scope Review');
  const [simMeetingTime, setSimMeetingTime] = useState('2026-12-22T15:00:00Z');
  const [emittingSim, setEmittingSim] = useState(false);

  const loadStatusAndHealth = async () => {
    setLoadingStatus(true);
    setErrorBanner(null);
    try {
      const [sb, healthRes] = await Promise.all([
        fetchSellbirdStatus(),
        fetch('/api/health').then((r) => r.json()).catch(() => ({})),
      ]);
      setStatus(sb);
      setGeminiConfigured(Boolean(healthRes?.geminiConfigured));
    } catch (err: any) {
      setErrorBanner(err?.message || 'Unable to query Sellbird integration status.');
    } finally {
      setLoadingStatus(false);
    }
  };

  useEffect(() => {
    loadStatusAndHealth();
  }, []);

  useEffect(() => {
    if (!user || !isAdminUser(user)) return;
    loadAcquisitionPolicySettings()
      .then((loaded) => setPolicy(loaded))
      .catch((err) => {
        console.warn('Policy settings read note:', err?.message);
      });
  }, [user]);

  const handleCopyWebhook = async () => {
    if (!status?.webhookFullUrl) return;
    try {
      await navigator.clipboard.writeText(status.webhookFullUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      setErrorBanner('Clipboard copy not permitted in this browser context.');
    }
  };

  const handleSavePolicy = async () => {
    if (!user) {
      setErrorBanner('Sign in with Google Admin credentials to update governance settings in Firestore.');
      return;
    }
    setSavingPolicy(true);
    setErrorBanner(null);
    setNoticeBanner(null);
    try {
      await saveAcquisitionPolicySettings(user, policy);
      setNoticeBanner('Compliance & Human-Approval governance rules saved to Firestore.');
    } catch (err: any) {
      setErrorBanner(err?.message || 'Failed to save governance policy.');
    } finally {
      setSavingPolicy(false);
    }
  };

  const handleTriggerSimulatedEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmittingSim(true);
    setErrorBanner(null);
    setNoticeBanner(null);
    try {
      const evt = await emitSimulatedTestEvent({
        eventType: simEventType,
        companyName: simCompany,
        contactName: simContact,
        businessEmail: simEmail,
        requirements: simRequirements,
        consentStatus: simEventType === 'opt_out' ? 'opted_out' : simConsent,
        preferredChannel: simEventType === 'opt_out' ? 'none' : simChannel,
        replySummary: simEventType === 'reply' ? simReplyText : undefined,
        meetingTitle: simEventType === 'meeting' ? simMeetingTitle : undefined,
        meetingScheduledFor: simEventType === 'meeting' ? simMeetingTime : undefined,
      });

      if (user && user.emailVerified) {
        await onSyncInbox();
        setNoticeBanner(
          `Simulated Test Mode (${evt.eventType}) event emitted and saved to Firebase Firestore with isSimulated=true.`
        );
      } else {
        setNoticeBanner(
          `Simulated Test Mode (${evt.eventType}) queued on server. Sign in with Google on the Lead Pipeline tab to sync it into Firestore.`
        );
      }
      await loadStatusAndHealth();
    } catch (err: any) {
      setErrorBanner(err?.message || 'Simulated event emission failed.');
    } finally {
      setEmittingSim(false);
    }
  };

  const isConnected = Boolean(status?.connected);

  return (
    <div className="space-y-6">
      {/* Honest Integration Status Banner */}
      <div
        className={`rounded-2xl border p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 ${
          isConnected
            ? 'bg-emerald-950/20 border-emerald-700/50'
            : 'bg-amber-950/20 border-amber-700/50'
        }`}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`p-2.5 rounded-xl border ${
              isConnected
                ? 'bg-emerald-900/40 border-emerald-600/50 text-emerald-300'
                : 'bg-amber-900/40 border-amber-600/50 text-amber-300'
            }`}
          >
            {isConnected ? <ShieldCheck className="w-6 h-6" /> : <ShieldAlert className="w-6 h-6" />}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-white">
                Sellbird Integration Status: {status?.statusLabel || 'Checking...'}
              </h2>
              <span
                className={`text-[11px] font-mono px-2.5 py-0.5 rounded-full border ${
                  isConnected
                    ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                    : 'bg-amber-950 text-amber-300 border-amber-700'
                }`}
              >
                {isConnected ? 'Live Credentials Active' : 'Integration Not Connected'}
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1 max-w-3xl leading-relaxed">
              {isConnected
                ? 'Backend Sellbird API key and webhook signing secret are configured. Incoming webhooks verify HMAC-SHA256 signatures and approved outreach transmits via Sellbird.'
                : 'Sellbird API credentials and webhook signing secret are not configured on the server. No fake leads or fake outbound dispatches will ever be generated. Use Simulated Test Mode below to validate the full Firestore + human-approval workflow safely.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={loadStatusAndHealth}
            disabled={loadingStatus}
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-purple-500 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingStatus ? 'animate-spin' : ''}`} />
            Refresh Status
          </button>
          {onNavigateToPipeline && (
            <button
              onClick={onNavigateToPipeline}
              className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-semibold text-white transition-colors"
            >
              Open Lead Pipeline
            </button>
          )}
        </div>
      </div>

      {errorBanner && (
        <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-800/60 text-xs text-red-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      {noticeBanner && (
        <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-800/60 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{noticeBanner}</span>
        </div>
      )}

      {/* Honest Platform Integration Verification Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#0a0f1f] border border-slate-800 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-300 flex items-center gap-2">
              <Database className="w-4 h-4 text-cyan-400" />
              Firebase Firestore &amp; Auth
            </span>
            <span
              className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                status?.firebaseConfigured
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                  : 'bg-amber-950 text-amber-300 border-amber-800'
              }`}
            >
              {status?.firebaseConfigured ? 'CONNECTED' : 'PENDING'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            Persists reviewed leads, consent state, outreach audit trails, and compliance settings with hardened Firestore rules.
          </p>
        </div>

        <div className="bg-[#0a0f1f] border border-slate-800 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-300 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-purple-400" />
              Gemini Server API
            </span>
            <span
              className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                geminiConfigured
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                  : 'bg-amber-950 text-amber-300 border-amber-800'
              }`}
            >
              {geminiConfigured === null ? 'CHECKING' : geminiConfigured ? 'CONNECTED' : 'NOT CONFIGURED'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            Server-side GEMINI_API_KEY stays exclusively on Express backend routes for NEXORA orchestration agents.
          </p>
        </div>

        <div className="bg-[#0a0f1f] border border-slate-800 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-300 flex items-center gap-2">
              <Webhook className="w-4 h-4 text-amber-400" />
              Sellbird Live API &amp; Webhooks
            </span>
            <span
              className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                isConnected
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                  : 'bg-amber-950 text-amber-300 border-amber-800'
              }`}
            >
              {isConnected ? 'CONNECTED' : 'NOT CONNECTED'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            Requires backend env vars SELLBIRD_API_KEY and SELLBIRD_WEBHOOK_SECRET. Never entered or stored in browser UI.
          </p>
        </div>
      </div>

      {/* Main 2-Column Grid: Backend Secrets & Webhook Receiver + Governance Policy */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Webhook Endpoint & Server Environment Checklist */}
        <div className="lg:col-span-7 bg-[#0a0f1f] border border-slate-800 rounded-2xl p-5 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Lock className="w-4 h-4 text-purple-400" />
                Backend Credentials &amp; Webhook Receiver
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                All Sellbird secrets are server-only environment variables; frontend only reads boolean readiness.
              </p>
            </div>
          </div>

          {/* Webhook URL Box */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300 block">
              Sellbird Webhook Endpoint URL (POST)
            </label>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-xs font-mono bg-[#060a14] border border-slate-800 rounded-xl px-3 py-2.5 text-cyan-300 overflow-x-auto">
                {status?.webhookFullUrl || '/api/webhooks/sellbird'}
              </code>
              <button
                onClick={handleCopyWebhook}
                className="px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-cyan-500 text-xs text-slate-200 flex items-center gap-1.5 shrink-0"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedUrl ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="text-[11px] text-slate-400">
              Accepts <span className="text-slate-200 font-mono">lead</span>,{' '}
              <span className="text-slate-200 font-mono">reply</span>,{' '}
              <span className="text-slate-200 font-mono">meeting</span>, and{' '}
              <span className="text-slate-200 font-mono">opt_out</span> events. Validates HMAC-SHA256 signatures via{' '}
              <span className="text-slate-200 font-mono">x-sellbird-signature</span>,{' '}
              <span className="text-slate-200 font-mono">x-webhook-signature</span>, or{' '}
              <span className="text-slate-200 font-mono">x-hub-signature-256</span> using constant-time comparison.
            </p>
          </div>

          {/* Environment Variables Readiness Checklist */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider font-mono">
              Server Environment Variables Checklist
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                { name: 'SELLBIRD_API_KEY', present: status?.hasApiKey, required: true },
                { name: 'SELLBIRD_WEBHOOK_SECRET', present: status?.hasWebhookSecret, required: true },
                { name: 'SELLBIRD_WORKSPACE_ID', present: status?.hasWorkspaceId, required: false },
                { name: 'SELLBIRD_API_BASE_URL', present: Boolean(status?.apiBaseUrl), required: false },
              ].map((env) => (
                <div
                  key={env.name}
                  className="p-3 rounded-xl bg-[#060a14] border border-slate-800/90 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-mono text-slate-200 truncate">{env.name}</p>
                    <p className="text-[10px] text-slate-500">
                      {env.required ? 'Required for Live Mode' : 'Optional / Defaulted'}
                    </p>
                  </div>
                  {env.present ? (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="w-3 h-3" /> Configured
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-amber-300 border border-amber-800/60 flex items-center gap-1 shrink-0">
                      <XCircle className="w-3 h-3" /> Missing
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Compliance & Human Approval Policy Settings */}
        <div className="lg:col-span-5 bg-[#0a0f1f] border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Outreach Governance &amp; Privacy Controls
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Enforced before any outbound email or call is authorized.
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                key: 'requireAdminReviewBeforeOutreach' as const,
                label: 'Require Admin Review Before Outreach',
                desc: 'Every ingested prospect remains quarantined in New until reviewed.',
              },
              {
                key: 'requireHumanApprovalForEmail' as const,
                label: 'Require Human Approval for Emails',
                desc: 'Explicit human approval gate required before email transmission.',
              },
              {
                key: 'requireHumanApprovalForCall' as const,
                label: 'Require Human Approval for Calls',
                desc: 'Explicit human sign-off required before initiating phone calls.',
              },
              {
                key: 'autoRespectOptOuts' as const,
                label: 'Auto-Enforce Opt-Outs & Contact Preferences',
                desc: 'Immediately blocks all outreach when opt-out or DNC is flagged.',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-start justify-between gap-3 p-3 rounded-xl bg-[#060a14] border border-slate-800 cursor-pointer hover:border-purple-700/50 transition-colors"
              >
                <div>
                  <span className="text-xs font-semibold text-slate-200 block">{item.label}</span>
                  <span className="text-[11px] text-slate-400">{item.desc}</span>
                </div>
                <input
                  type="checkbox"
                  checked={policy[item.key]}
                  onChange={(e) => setPolicy({ ...policy, [item.key]: e.target.checked })}
                  className="mt-1 accent-purple-500 w-4 h-4 rounded"
                />
              </label>
            ))}

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Privacy &amp; Compliance Rule Set
              </label>
              <input
                type="text"
                value={policy.privacyJurisdiction}
                onChange={(e) => setPolicy({ ...policy, privacyJurisdiction: e.target.value })}
                maxLength={120}
                className="w-full px-3 py-2 rounded-xl bg-[#060a14] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
              />
            </div>

            <button
              onClick={handleSavePolicy}
              disabled={savingPolicy || !user}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:opacity-50 text-xs font-semibold text-white flex items-center justify-center gap-2 transition-all"
            >
              <Save className="w-3.5 h-3.5" />
              {savingPolicy ? 'Saving Policy to Firestore...' : 'Save Governance Rules'}
            </button>
          </div>
        </div>
      </div>

      {/* Clearly Labelled Simulated Test Mode Section */}
      <div className="bg-[#0a0f1f] border border-purple-800/50 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-purple-400" />
              Simulated Test Mode (Explicitly Labelled Test Harness)
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Use this sandbox when Sellbird credentials are not yet connected. All generated test records are permanently tagged{' '}
              <span className="font-mono text-purple-300">isSimulated: true</span> and{' '}
              <span className="font-mono text-purple-300">Simulated Test Mode</span>.
            </p>
          </div>
          <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-purple-950 text-purple-300 border border-purple-700 self-start">
            SIMULATED SANDBOX
          </span>
        </div>

        <form onSubmit={handleTriggerSimulatedEvent} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Webhook Event Type</label>
            <select
              value={simEventType}
              onChange={(e) => setSimEventType(e.target.value as any)}
              className="w-full px-3 py-2 rounded-xl bg-[#060a14] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
            >
              <option value="lead">lead (New Inbound Prospect)</option>
              <option value="reply">reply (Prospect Reply Received)</option>
              <option value="meeting">meeting (Meeting Booked Event)</option>
              <option value="opt_out">opt_out (Unsubscribe / DNC Event)</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Company Name</label>
            <input
              type="text"
              required
              value={simCompany}
              onChange={(e) => setSimCompany(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#060a14] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Contact Name</label>
            <input
              type="text"
              required
              value={simContact}
              onChange={(e) => setSimContact(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#060a14] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Business Email</label>
            <input
              type="email"
              required
              value={simEmail}
              onChange={(e) => setSimEmail(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#060a14] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Consent Status</label>
            <select
              value={simEventType === 'opt_out' ? 'opted_out' : simConsent}
              disabled={simEventType === 'opt_out'}
              onChange={(e) => setSimConsent(e.target.value as AcquisitionConsentStatus)}
              className="w-full px-3 py-2 rounded-xl bg-[#060a14] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-purple-500 disabled:opacity-60"
            >
              <option value="granted">granted</option>
              <option value="pending_verification">pending_verification</option>
              <option value="opted_out">opted_out</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Preferred Contact Channel</label>
            <select
              value={simEventType === 'opt_out' ? 'none' : simChannel}
              disabled={simEventType === 'opt_out'}
              onChange={(e) => setSimChannel(e.target.value as PreferredOutreachChannel)}
              className="w-full px-3 py-2 rounded-xl bg-[#060a14] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-purple-500 disabled:opacity-60"
            >
              <option value="email">Email Only</option>
              <option value="call">Phone Call Only</option>
              <option value="either">Email or Call</option>
              <option value="none">None (Blocked)</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="text-xs font-semibold text-slate-300 block mb-1">Project Requirements</label>
            <input
              type="text"
              value={simRequirements}
              onChange={(e) => setSimRequirements(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#060a14] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
            />
          </div>

          {simEventType === 'reply' && (
            <div className="md:col-span-3">
              <label className="text-xs font-semibold text-slate-300 block mb-1">Simulated Reply Text</label>
              <input
                type="text"
                value={simReplyText}
                onChange={(e) => setSimReplyText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#060a14] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
              />
            </div>
          )}

          {simEventType === 'meeting' && (
            <>
              <div className="md:col-span-2">
                <label className="text-xs font-semibold text-slate-300 block mb-1">Simulated Meeting Title</label>
                <input
                  type="text"
                  value={simMeetingTitle}
                  onChange={(e) => setSimMeetingTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#060a14] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Scheduled Time (ISO)</label>
                <input
                  type="text"
                  value={simMeetingTime}
                  onChange={(e) => setSimMeetingTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#060a14] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
                />
              </div>
            </>
          )}

          <div className="md:col-span-3 flex items-center justify-end">
            <button
              type="submit"
              disabled={emittingSim}
              className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-xs font-semibold text-white flex items-center gap-2 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              {emittingSim ? 'Dispatching Simulated Event...' : 'Emit Simulated Webhook Event'}
            </button>
          </div>
        </form>
      </div>

      {/* Recorded Webhook & Simulated Events Log from Firestore */}
      <div className="bg-[#0a0f1f] border border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">Recent Webhook &amp; Test Mode Audit Feed (Firestore)</h3>
          <span className="text-[11px] font-mono text-slate-400">{webhookEvents.length} recorded</span>
        </div>

        {webhookEvents.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">
            No webhook or simulated events synced into Firestore yet.
          </p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {webhookEvents.map((ev) => (
              <div
                key={ev.id}
                className="p-3 rounded-xl bg-[#060a14] border border-slate-800/90 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono uppercase text-[10px] px-2 py-0.5 rounded bg-slate-900 text-cyan-300 border border-slate-700">
                      {ev.eventType}
                    </span>
                    {ev.isSimulated ? (
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800">
                        SIMULATED TEST MODE
                      </span>
                    ) : (
                      <span
                        className={`font-mono text-[10px] px-2 py-0.5 rounded border ${
                          ev.signatureVerified
                            ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                            : 'bg-amber-950 text-amber-300 border-amber-800'
                        }`}
                      >
                        {ev.signatureVerified ? `SIG VERIFIED (${ev.signatureMethod})` : 'UNVERIFIED'}
                      </span>
                    )}
                    <span className="text-[11px] text-slate-500 font-mono">
                      {new Date(ev.receivedAtIso).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-slate-300 truncate">{ev.payloadSummary}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
