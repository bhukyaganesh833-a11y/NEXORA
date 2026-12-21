import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export type AcquisitionLeadStage =
  | 'New'
  | 'Reviewed'
  | 'Contacted'
  | 'Interested'
  | 'Meeting Booked'
  | 'Proposal Sent'
  | 'Won'
  | 'Lost';

export type SellbirdEventType = 'lead' | 'reply' | 'meeting' | 'opt_out';

export interface NormalizedWebhookEvent {
  id: string;
  eventType: SellbirdEventType;
  externalEventId: string;
  companyName: string;
  contactName: string;
  businessEmail: string;
  phone: string;
  requirements: string;
  leadSource: string;
  consentStatus: 'granted' | 'pending_verification' | 'opted_out' | 'withdrawn';
  preferredChannel: 'email' | 'call' | 'either' | 'none';
  optedOut: boolean;
  doNotCall: boolean;
  doNotEmail: boolean;
  privacyRuleBasis: string;
  replySummary: string;
  meetingTitle: string;
  meetingScheduledFor: string;
  signatureVerified: boolean;
  signatureMethod: string;
  isSimulated: boolean;
  receivedAtIso: string;
  payloadSummary: string;
}

export interface SellbirdIntegrationStatus {
  connected: boolean;
  statusLabel: string;
  hasApiKey: boolean;
  hasWebhookSecret: boolean;
  hasWorkspaceId: boolean;
  apiBaseUrl: string;
  webhookEndpointPath: string;
  webhookFullUrl: string;
  signatureHeadersAccepted: string[];
  pendingInboxCount: number;
  simulatedModeAvailable: boolean;
  firebaseConfigured: boolean;
}

const MAX_INBOX_SIZE = 200;
const webhookInbox: NormalizedWebhookEvent[] = [];

function isConfiguredSecret(val: string | undefined, placeholderPrefixes: string[]): boolean {
  if (!val) return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  return !placeholderPrefixes.some((p) => trimmed.toUpperCase().startsWith(p));
}

function clampString(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

export function isFirebaseProvisionedOnDisk(): boolean {
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(cfgPath)) return false;
    const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    return Boolean(
      raw?.projectId &&
        raw.projectId !== 'remixed-project-id' &&
        raw?.firestoreDatabaseId &&
        raw.firestoreDatabaseId !== 'remixed-firestore-database-id'
    );
  } catch {
    return false;
  }
}

export function getSellbirdIntegrationStatus(): SellbirdIntegrationStatus {
  const hasApiKey = isConfiguredSecret(process.env.SELLBIRD_API_KEY, ['MY_SELLBIRD', 'REPLACE_', 'YOUR_']);
  const hasWebhookSecret = isConfiguredSecret(process.env.SELLBIRD_WEBHOOK_SECRET, ['MY_SELLBIRD', 'REPLACE_', 'YOUR_']);
  const hasWorkspaceId = isConfiguredSecret(process.env.SELLBIRD_WORKSPACE_ID, ['MY_SELLBIRD', 'REPLACE_', 'YOUR_']);
  const apiBaseUrl = (process.env.SELLBIRD_API_BASE_URL || 'https://api.sellbird.io').trim();
  const appUrl = (process.env.APP_URL || '').trim().replace(/\/$/, '');
  const webhookEndpointPath = '/api/webhooks/sellbird';
  const webhookFullUrl = appUrl ? `${appUrl}${webhookEndpointPath}` : webhookEndpointPath;

  const connected = hasApiKey && hasWebhookSecret;

  return {
    connected,
    statusLabel: connected ? 'Connected (Live Sellbird Integration)' : 'Integration Not Connected',
    hasApiKey,
    hasWebhookSecret,
    hasWorkspaceId,
    apiBaseUrl,
    webhookEndpointPath,
    webhookFullUrl,
    signatureHeadersAccepted: ['x-sellbird-signature', 'x-webhook-signature', 'x-hub-signature-256'],
    pendingInboxCount: webhookInbox.length,
    simulatedModeAvailable: true,
    firebaseConfigured: isFirebaseProvisionedOnDisk(),
  };
}

export function verifySellbirdSignature(
  rawBody: Buffer | undefined,
  headers: Record<string, string | string[] | undefined>,
  secret: string
): { valid: boolean; method: string; reason?: string } {
  const rawSigHeader =
    headers['x-sellbird-signature'] ||
    headers['x-webhook-signature'] ||
    headers['x-hub-signature-256'];

  const sigValue = Array.isArray(rawSigHeader) ? rawSigHeader[0] : rawSigHeader;
  if (!sigValue || typeof sigValue !== 'string' || !sigValue.trim()) {
    return {
      valid: false,
      method: 'hmac-sha256',
      reason: 'Missing webhook signature header (x-sellbird-signature / x-webhook-signature / x-hub-signature-256).',
    };
  }

  if (!rawBody || rawBody.length === 0) {
    return {
      valid: false,
      method: 'hmac-sha256',
      reason: 'Empty request body cannot be signature-verified.',
    };
  }

  const normalizedIncoming = sigValue.trim().replace(/^sha256=/i, '').toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(normalizedIncoming)) {
    return {
      valid: false,
      method: 'hmac-sha256',
      reason: 'Signature format is invalid; expected 64-char SHA-256 hex digest (optional sha256= prefix).',
    };
  }

  const expectedHex = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const incomingBuf = Buffer.from(normalizedIncoming, 'hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');

  if (incomingBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(incomingBuf, expectedBuf)) {
    return {
      valid: false,
      method: 'hmac-sha256',
      reason: 'Webhook HMAC-SHA256 signature verification failed.',
    };
  }

  return {
    valid: true,
    method: 'hmac-sha256-timing-safe',
  };
}

export function normalizeSellbirdPayload(
  body: Record<string, any>,
  options: { signatureVerified: boolean; signatureMethod: string; isSimulated: boolean }
): { ok: true; event: NormalizedWebhookEvent } | { ok: false; error: string } {
  const rawType = clampString(body?.event || body?.eventType || body?.type, 40, 'lead').toLowerCase();

  let eventType: SellbirdEventType = 'lead';
  if (rawType.includes('reply') || rawType === 'message_received') eventType = 'reply';
  else if (rawType.includes('meeting') || rawType.includes('booking')) eventType = 'meeting';
  else if (rawType.includes('opt_out') || rawType.includes('unsubscribe') || rawType.includes('stop')) eventType = 'opt_out';

  const data = (typeof body?.data === 'object' && body.data !== null ? body.data : body) as Record<string, any>;

  const businessEmail = clampString(
    data.businessEmail || data.email || data.contactEmail || data.prospectEmail,
    254
  ).toLowerCase();

  if (!businessEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(businessEmail)) {
    return { ok: false, error: 'A valid businessEmail is required in webhook payload.' };
  }

  const companyName = clampString(
    data.companyName || data.company || data.organization,
    200,
    businessEmail.split('@')[1] || 'Prospect Company'
  );
  const contactName = clampString(
    data.contactName || data.name || data.fullName || `${clampString(data.firstName, 80)} ${clampString(data.lastName, 80)}`.trim(),
    200,
    businessEmail.split('@')[0]
  );
  const phone = clampString(data.phone || data.phoneNumber, 40);
  const requirements = clampString(
    data.requirements || data.projectBrief || data.notes || data.message || '',
    4000
  );

  const explicitOptOut =
    eventType === 'opt_out' ||
    Boolean(data.optedOut) ||
    Boolean(data.unsubscribed) ||
    clampString(data.consentStatus, 40).toLowerCase() === 'opted_out';

  const rawConsent = clampString(data.consentStatus, 40).toLowerCase();
  const consentStatus: NormalizedWebhookEvent['consentStatus'] = explicitOptOut
    ? 'opted_out'
    : rawConsent === 'granted' || data.consentGranted === true
    ? 'granted'
    : rawConsent === 'withdrawn'
    ? 'withdrawn'
    : 'pending_verification';

  const rawPref = clampString(data.preferredChannel, 20).toLowerCase();
  const preferredChannel: NormalizedWebhookEvent['preferredChannel'] = explicitOptOut
    ? 'none'
    : rawPref === 'email' || rawPref === 'call' || rawPref === 'either' || rawPref === 'none'
    ? rawPref
    : 'email';

  const doNotCall = explicitOptOut || Boolean(data.doNotCall);
  const doNotEmail = explicitOptOut || Boolean(data.doNotEmail);

  const leadSource = options.isSimulated
    ? 'Simulated Test Mode'
    : clampString(
        data.leadSource ||
          (eventType === 'reply'
            ? 'Sellbird Reply Webhook'
            : eventType === 'meeting'
            ? 'Sellbird Meeting Webhook'
            : eventType === 'opt_out'
            ? 'Sellbird Opt-Out Webhook'
            : 'Sellbird Lead Webhook'),
        120
      );

  const replySummary = clampString(data.replySummary || data.replyText || data.message, 2000);
  const meetingTitle = clampString(data.meetingTitle || data.title || (eventType === 'meeting' ? `Discovery Call — ${companyName}` : ''), 200);
  const meetingScheduledFor = clampString(data.meetingScheduledFor || data.scheduledAt || data.meetingTime, 100);
  const externalEventId = clampString(body.eventId || data.eventId || data.id || `evt-${Date.now()}`, 160);
  const receivedAtIso = new Date().toISOString();

  const privacyRuleBasis = explicitOptOut
    ? 'Opt-Out Honored (GDPR Art. 21 / CAN-SPAM / DNC)'
    : clampString(
        data.privacyRuleBasis,
        200,
        consentStatus === 'granted'
          ? 'Explicit Inbound Consent Captured'
          : 'Pending Admin Compliance Verification'
      );

  const payloadSummary = clampString(
    `${options.isSimulated ? '[SIMULATED] ' : ''}${eventType.toUpperCase()} for ${companyName} (${contactName} <${businessEmail}>)${
      meetingScheduledFor ? ` • Meeting: ${meetingScheduledFor}` : ''
    }${replySummary ? ` • Reply: ${replySummary.slice(0, 120)}` : ''}`,
    1000
  );

  return {
    ok: true,
    event: {
      id: `wh_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      eventType,
      externalEventId,
      companyName,
      contactName,
      businessEmail,
      phone,
      requirements,
      leadSource,
      consentStatus,
      preferredChannel,
      optedOut: explicitOptOut,
      doNotCall,
      doNotEmail,
      privacyRuleBasis,
      replySummary,
      meetingTitle,
      meetingScheduledFor,
      signatureVerified: options.signatureVerified,
      signatureMethod: options.signatureMethod,
      isSimulated: options.isSimulated,
      receivedAtIso,
      payloadSummary,
    },
  };
}

export function enqueueWebhookEvent(event: NormalizedWebhookEvent): void {
  webhookInbox.unshift(event);
  if (webhookInbox.length > MAX_INBOX_SIZE) {
    webhookInbox.length = MAX_INBOX_SIZE;
  }
}

export function getPendingWebhookEvents(): NormalizedWebhookEvent[] {
  return [...webhookInbox];
}

export function acknowledgeWebhookEvents(ids: string[]): number {
  if (!Array.isArray(ids) || ids.length === 0) return 0;
  const idSet = new Set(ids);
  const before = webhookInbox.length;
  for (let i = webhookInbox.length - 1; i >= 0; i--) {
    if (idSet.has(webhookInbox[i].id)) {
      webhookInbox.splice(i, 1);
    }
  }
  return before - webhookInbox.length;
}
