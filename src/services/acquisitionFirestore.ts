import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import {
  db,
  ADMIN_BOOTSTRAP_EMAIL,
  OperationType,
  handleFirestoreError,
} from '../firebase';
import {
  AcquisitionLead,
  AcquisitionLeadStage,
  AcquisitionConsentStatus,
  AcquisitionReviewStatus,
  PreferredOutreachChannel,
  OutreachAuditLog,
  SellbirdWebhookEventRecord,
  AcquisitionPolicySettings,
  PendingWebhookEvent,
  SellbirdIntegrationStatus,
} from '../types';

const LEADS_COLLECTION = 'acquisition_leads';
const WEBHOOK_EVENTS_COLLECTION = 'sellbird_webhook_events';
const SETTINGS_COLLECTION = 'acquisition_settings';
const POLICY_DOC_ID = 'sellbird_policy';

function clamp(val: string | undefined, maxLen: number): string {
  return (val || '').trim().slice(0, maxLen);
}

function timestampToIso(ts: unknown): string {
  if (ts instanceof Timestamp) return ts.toDate().toISOString();
  if (typeof ts === 'string') return ts;
  return new Date().toISOString();
}

function makeDocId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function isAdminUser(user: User | null): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase()
  );
}

function mapDocToLead(id: string, d: Record<string, any>): AcquisitionLead {
  return {
    id,
    ownerUid: String(d.ownerUid || ''),
    companyName: String(d.companyName || ''),
    contactName: String(d.contactName || ''),
    businessEmail: String(d.businessEmail || ''),
    phone: typeof d.phone === 'string' ? d.phone : '',
    requirements: String(d.requirements || ''),
    leadSource: String(d.leadSource || ''),
    consentStatus: d.consentStatus || 'pending_verification',
    leadStage: d.leadStage || 'New',
    reviewStatus: d.reviewStatus || 'pending_review',
    reviewedBy: typeof d.reviewedBy === 'string' ? d.reviewedBy : undefined,
    reviewedAtIso: typeof d.reviewedAtIso === 'string' ? d.reviewedAtIso : undefined,
    humanOutreachApproved: Boolean(d.humanOutreachApproved),
    outreachApprovalNotes: typeof d.outreachApprovalNotes === 'string' ? d.outreachApprovalNotes : undefined,
    optedOut: Boolean(d.optedOut),
    preferredChannel: d.preferredChannel || 'email',
    doNotCall: Boolean(d.doNotCall),
    doNotEmail: Boolean(d.doNotEmail),
    privacyRuleBasis: String(d.privacyRuleBasis || 'Pending Compliance Review'),
    externalEventId: typeof d.externalEventId === 'string' ? d.externalEventId : undefined,
    lastReplySummary: typeof d.lastReplySummary === 'string' ? d.lastReplySummary : undefined,
    meetingTitle: typeof d.meetingTitle === 'string' ? d.meetingTitle : undefined,
    meetingScheduledFor: typeof d.meetingScheduledFor === 'string' ? d.meetingScheduledFor : undefined,
    meetingStatus: d.meetingStatus || 'none',
    lastOutreachAtIso: typeof d.lastOutreachAtIso === 'string' ? d.lastOutreachAtIso : undefined,
    lastOutreachChannel: d.lastOutreachChannel || 'none',
    isSimulated: Boolean(d.isSimulated),
    createdAtIso: timestampToIso(d.createdAt),
    updatedAtIso: timestampToIso(d.updatedAt),
  };
}

export function subscribeAcquisitionLeads(
  user: User,
  onData: (leads: AcquisitionLead[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const admin = isAdminUser(user);
  const colRef = collection(db, LEADS_COLLECTION);
  const q = admin
    ? query(colRef, orderBy('updatedAt', 'desc'), limit(100))
    : query(colRef, where('ownerUid', '==', user.uid), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((docSnap) => mapDocToLead(docSnap.id, docSnap.data()));
      rows.sort((a, b) => b.updatedAtIso.localeCompare(a.updatedAtIso));
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, LEADS_COLLECTION);
      } catch (wrapped: any) {
        if (onError) onError(wrapped);
      }
    }
  );
}

export function subscribeWebhookEvents(
  user: User,
  onData: (events: SellbirdWebhookEventRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const admin = isAdminUser(user);
  const colRef = collection(db, WEBHOOK_EVENTS_COLLECTION);
  const q = admin
    ? query(colRef, orderBy('createdAt', 'desc'), limit(50))
    : query(colRef, where('ownerUid', '==', user.uid), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: SellbirdWebhookEventRecord[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ownerUid: String(d.ownerUid || ''),
          eventType: d.eventType || 'lead',
          signatureVerified: Boolean(d.signatureVerified),
          signatureMethod: String(d.signatureMethod || ''),
          isSimulated: Boolean(d.isSimulated),
          relatedLeadId: typeof d.relatedLeadId === 'string' ? d.relatedLeadId : undefined,
          payloadSummary: String(d.payloadSummary || ''),
          receivedAtIso: String(d.receivedAtIso || timestampToIso(d.createdAt)),
        };
      });
      items.sort((a, b) => b.receivedAtIso.localeCompare(a.receivedAtIso));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, WEBHOOK_EVENTS_COLLECTION);
      } catch (wrapped: any) {
        if (onError) onError(wrapped);
      }
    }
  );
}

export async function fetchOutreachLogs(leadId: string): Promise<OutreachAuditLog[]> {
  const path = `${LEADS_COLLECTION}/${leadId}/outreach_logs`;
  try {
    const q = query(collection(db, LEADS_COLLECTION, leadId, 'outreach_logs'), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        leadId: String(d.leadId || leadId),
        actorUid: String(d.actorUid || ''),
        actorEmail: String(d.actorEmail || ''),
        actionType: d.actionType || 'admin_reviewed',
        channel: d.channel || 'system',
        summary: String(d.summary || ''),
        humanApproved: Boolean(d.humanApproved),
        isSimulated: Boolean(d.isSimulated),
        createdAtIso: timestampToIso(d.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

async function appendOutreachLog(
  leadId: string,
  user: User,
  payload: {
    actionType: OutreachAuditLog['actionType'];
    channel: OutreachAuditLog['channel'];
    summary: string;
    humanApproved: boolean;
    isSimulated: boolean;
  }
): Promise<void> {
  const logId = makeDocId('log');
  const path = `${LEADS_COLLECTION}/${leadId}/outreach_logs/${logId}`;
  try {
    await setDoc(doc(db, LEADS_COLLECTION, leadId, 'outreach_logs', logId), {
      leadId,
      actorUid: user.uid,
      actorEmail: clamp(user.email || 'admin@nexora.ai', 254),
      actionType: payload.actionType,
      channel: payload.channel,
      summary: clamp(payload.summary, 1000) || 'Audit action recorded.',
      humanApproved: payload.humanApproved,
      isSimulated: payload.isSimulated,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createAcquisitionLead(
  user: User,
  input: {
    companyName: string;
    contactName: string;
    businessEmail: string;
    phone?: string;
    requirements: string;
    leadSource: string;
    consentStatus: AcquisitionConsentStatus;
    preferredChannel: PreferredOutreachChannel;
    privacyRuleBasis: string;
    isSimulated?: boolean;
  }
): Promise<string> {
  const leadId = makeDocId(input.isSimulated ? 'sim_lead' : 'lead');
  const path = `${LEADS_COLLECTION}/${leadId}`;
  const optedOut = input.consentStatus === 'opted_out' || input.consentStatus === 'withdrawn';

  try {
    await setDoc(doc(db, LEADS_COLLECTION, leadId), {
      ownerUid: user.uid,
      companyName: clamp(input.companyName, 200),
      contactName: clamp(input.contactName, 200),
      businessEmail: clamp(input.businessEmail.toLowerCase(), 254),
      ...(input.phone ? { phone: clamp(input.phone, 40) } : {}),
      requirements: clamp(input.requirements, 4000),
      leadSource: clamp(input.leadSource, 120),
      consentStatus: input.consentStatus,
      leadStage: 'New',
      reviewStatus: optedOut ? 'rejected' : 'pending_review',
      humanOutreachApproved: false,
      optedOut,
      preferredChannel: optedOut ? 'none' : input.preferredChannel,
      doNotCall: optedOut,
      doNotEmail: optedOut,
      privacyRuleBasis: clamp(input.privacyRuleBasis, 200) || 'Pending Admin Verification',
      meetingStatus: 'none',
      isSimulated: Boolean(input.isSimulated),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await appendOutreachLog(leadId, user, {
      actionType: input.isSimulated ? 'simulated_event' : 'lead_ingested',
      channel: 'system',
      summary: `${input.isSimulated ? '[SIMULATED] ' : ''}Lead created from ${input.leadSource} for ${input.companyName}. Requires admin review before outreach.`,
      humanApproved: false,
      isSimulated: Boolean(input.isSimulated),
    });

    return leadId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function reviewAcquisitionLead(
  user: User,
  lead: AcquisitionLead,
  decision: {
    reviewStatus: AcquisitionReviewStatus;
    notes: string;
    consentStatus?: AcquisitionConsentStatus;
    privacyRuleBasis?: string;
    advanceToReviewed?: boolean;
  }
): Promise<void> {
  const path = `${LEADS_COLLECTION}/${lead.id}`;
  const nextConsent = decision.consentStatus || lead.consentStatus;
  const isOptedOut = lead.optedOut || nextConsent === 'opted_out' || nextConsent === 'withdrawn';

  try {
    await updateDoc(doc(db, LEADS_COLLECTION, lead.id), {
      reviewStatus: isOptedOut ? 'rejected' : decision.reviewStatus,
      reviewedBy: clamp(user.email || user.uid, 200),
      reviewedAtIso: new Date().toISOString(),
      outreachApprovalNotes: clamp(decision.notes, 1000),
      consentStatus: nextConsent,
      privacyRuleBasis: clamp(decision.privacyRuleBasis || lead.privacyRuleBasis, 200),
      humanOutreachApproved: isOptedOut || decision.reviewStatus !== 'approved_for_outreach' ? false : lead.humanOutreachApproved,
      ...(decision.advanceToReviewed && lead.leadStage === 'New' && !isOptedOut
        ? { leadStage: 'Reviewed' }
        : {}),
      updatedAt: serverTimestamp(),
    });

    await appendOutreachLog(lead.id, user, {
      actionType: 'admin_reviewed',
      channel: 'system',
      summary: `Admin review recorded (${decision.reviewStatus}): ${clamp(decision.notes, 500) || 'Reviewed prospect compliance & fit.'}`,
      humanApproved: false,
      isSimulated: lead.isSimulated,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function setHumanOutreachApproval(
  user: User,
  lead: AcquisitionLead,
  approved: boolean,
  notes: string
): Promise<void> {
  if (approved) {
    if (lead.optedOut || lead.consentStatus === 'opted_out' || lead.consentStatus === 'withdrawn') {
      throw new Error('Cannot grant outreach approval for a prospect who has opted out or withdrawn consent.');
    }
    if (lead.consentStatus !== 'granted') {
      throw new Error('Consent status must be set to "granted" before approving outreach.');
    }
    if (lead.reviewStatus !== 'approved_for_outreach') {
      throw new Error('Admin review must be marked "Approved for Outreach" before granting human approval.');
    }
  }

  const path = `${LEADS_COLLECTION}/${lead.id}`;
  try {
    await updateDoc(doc(db, LEADS_COLLECTION, lead.id), {
      humanOutreachApproved: approved,
      outreachApprovalNotes: clamp(notes || lead.outreachApprovalNotes || '', 1000),
      reviewedBy: clamp(user.email || user.uid, 200),
      reviewedAtIso: new Date().toISOString(),
      updatedAt: serverTimestamp(),
    });

    await appendOutreachLog(lead.id, user, {
      actionType: approved ? 'human_approval_granted' : 'human_approval_revoked',
      channel: 'system',
      summary: approved
        ? `Human outreach approval GRANTED by ${user.email || user.uid}. Notes: ${notes || 'Approved for outreach'}`
        : `Human outreach approval REVOKED by ${user.email || user.uid}.`,
      humanApproved: approved,
      isSimulated: lead.isSimulated,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateLeadStage(
  user: User,
  lead: AcquisitionLead,
  nextStage: AcquisitionLeadStage
): Promise<void> {
  const path = `${LEADS_COLLECTION}/${lead.id}`;
  try {
    await updateDoc(doc(db, LEADS_COLLECTION, lead.id), {
      leadStage: nextStage,
      updatedAt: serverTimestamp(),
    });

    await appendOutreachLog(lead.id, user, {
      actionType: 'stage_changed',
      channel: 'system',
      summary: `Pipeline stage updated from "${lead.leadStage}" to "${nextStage}".`,
      humanApproved: lead.humanOutreachApproved,
      isSimulated: lead.isSimulated,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateLeadCompliancePreferences(
  user: User,
  lead: AcquisitionLead,
  prefs: {
    optedOut: boolean;
    consentStatus: AcquisitionConsentStatus;
    preferredChannel: PreferredOutreachChannel;
    doNotCall: boolean;
    doNotEmail: boolean;
    privacyRuleBasis: string;
  }
): Promise<void> {
  const path = `${LEADS_COLLECTION}/${lead.id}`;
  const forceBlocked = prefs.optedOut || prefs.consentStatus === 'opted_out' || prefs.consentStatus === 'withdrawn';

  try {
    await updateDoc(doc(db, LEADS_COLLECTION, lead.id), {
      optedOut: forceBlocked,
      consentStatus: forceBlocked && prefs.consentStatus === 'granted' ? 'opted_out' : prefs.consentStatus,
      preferredChannel: forceBlocked ? 'none' : prefs.preferredChannel,
      doNotCall: forceBlocked ? true : prefs.doNotCall,
      doNotEmail: forceBlocked ? true : prefs.doNotEmail,
      privacyRuleBasis: clamp(prefs.privacyRuleBasis, 200) || lead.privacyRuleBasis,
      ...(forceBlocked ? { humanOutreachApproved: false, reviewStatus: 'rejected' } : {}),
      updatedAt: serverTimestamp(),
    });

    await appendOutreachLog(lead.id, user, {
      actionType: forceBlocked ? 'opt_out_enforced' : 'admin_reviewed',
      channel: 'system',
      summary: forceBlocked
        ? `Opt-out & Do Not Contact enforced (${prefs.privacyRuleBasis}). Human outreach approval automatically revoked.`
        : `Contact preferences updated: preferred=${prefs.preferredChannel}, doNotEmail=${prefs.doNotEmail}, doNotCall=${prefs.doNotCall}, consent=${prefs.consentStatus}.`,
      humanApproved: false,
      isSimulated: lead.isSimulated,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAcquisitionLead(leadId: string): Promise<void> {
  const path = `${LEADS_COLLECTION}/${leadId}`;
  try {
    await deleteDoc(doc(db, LEADS_COLLECTION, leadId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadAcquisitionPolicySettings(): Promise<AcquisitionPolicySettings> {
  const path = `${SETTINGS_COLLECTION}/${POLICY_DOC_ID}`;
  try {
    const snap = await getDoc(doc(db, SETTINGS_COLLECTION, POLICY_DOC_ID));
    if (!snap.exists()) {
      return {
        requireAdminReviewBeforeOutreach: true,
        requireHumanApprovalForEmail: true,
        requireHumanApprovalForCall: true,
        autoRespectOptOuts: true,
        privacyJurisdiction: 'GDPR + CCPA + CAN-SPAM Compliant',
      };
    }
    const d = snap.data();
    return {
      requireAdminReviewBeforeOutreach: Boolean(d.requireAdminReviewBeforeOutreach),
      requireHumanApprovalForEmail: Boolean(d.requireHumanApprovalForEmail),
      requireHumanApprovalForCall: Boolean(d.requireHumanApprovalForCall),
      autoRespectOptOuts: Boolean(d.autoRespectOptOuts),
      privacyJurisdiction: String(d.privacyJurisdiction || 'GDPR + CCPA + CAN-SPAM Compliant'),
      updatedByUid: d.updatedByUid,
      updatedByEmail: d.updatedByEmail,
      updatedAtIso: timestampToIso(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveAcquisitionPolicySettings(
  user: User,
  settings: AcquisitionPolicySettings
): Promise<void> {
  const path = `${SETTINGS_COLLECTION}/${POLICY_DOC_ID}`;
  try {
    const existing = await getDoc(doc(db, SETTINGS_COLLECTION, POLICY_DOC_ID));
    if (!existing.exists()) {
      await setDoc(doc(db, SETTINGS_COLLECTION, POLICY_DOC_ID), {
        requireAdminReviewBeforeOutreach: settings.requireAdminReviewBeforeOutreach,
        requireHumanApprovalForEmail: settings.requireHumanApprovalForEmail,
        requireHumanApprovalForCall: settings.requireHumanApprovalForCall,
        autoRespectOptOuts: settings.autoRespectOptOuts,
        privacyJurisdiction: clamp(settings.privacyJurisdiction, 120) || 'GDPR + CCPA + CAN-SPAM Compliant',
        updatedByUid: user.uid,
        updatedByEmail: clamp(user.email || '', 254),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, SETTINGS_COLLECTION, POLICY_DOC_ID), {
        requireAdminReviewBeforeOutreach: settings.requireAdminReviewBeforeOutreach,
        requireHumanApprovalForEmail: settings.requireHumanApprovalForEmail,
        requireHumanApprovalForCall: settings.requireHumanApprovalForCall,
        autoRespectOptOuts: settings.autoRespectOptOuts,
        privacyJurisdiction: clamp(settings.privacyJurisdiction, 120) || 'GDPR + CCPA + CAN-SPAM Compliant',
        updatedByUid: user.uid,
        updatedByEmail: clamp(user.email || '', 254),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchSellbirdStatus(): Promise<SellbirdIntegrationStatus> {
  const res = await fetch('/api/acquisition/sellbird/status');
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Failed to retrieve Sellbird integration status.');
  }
  return data as SellbirdIntegrationStatus;
}

export async function syncPendingWebhookEventsToFirestore(
  user: User,
  existingLeads: AcquisitionLead[]
): Promise<{ syncedCount: number; simulatedCount: number }> {
  const res = await fetch('/api/acquisition/webhook-inbox');
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Failed to read pending webhook inbox.');
  }

  const events: PendingWebhookEvent[] = Array.isArray(data.events) ? data.events : [];
  if (events.length === 0) return { syncedCount: 0, simulatedCount: 0 };

  const ackIds: string[] = [];
  let simulatedCount = 0;

  // Track newly created leads inside the same sync batch so reply/meeting updates match them cleanly
  const workingLeads = [...existingLeads];

  for (const evt of events) {
    if (evt.isSimulated) simulatedCount += 1;

    const match = workingLeads.find(
      (l) =>
        l.businessEmail.toLowerCase() === evt.businessEmail.toLowerCase() &&
        l.isSimulated === evt.isSimulated
    );

    let relatedLeadId = match?.id;

    if (match) {
      const updates: Record<string, any> = {
        updatedAt: serverTimestamp(),
      };

      if (evt.optedOut || evt.eventType === 'opt_out') {
        updates.optedOut = true;
        updates.consentStatus = 'opted_out';
        updates.doNotCall = true;
        updates.doNotEmail = true;
        updates.preferredChannel = 'none';
        updates.humanOutreachApproved = false;
        updates.reviewStatus = 'rejected';
        updates.privacyRuleBasis = clamp(evt.privacyRuleBasis, 200);
      } else {
        if (evt.eventType === 'reply') {
          updates.lastReplySummary = clamp(evt.replySummary || evt.payloadSummary, 2000);
          if (['New', 'Reviewed', 'Contacted'].includes(match.leadStage)) {
            updates.leadStage = 'Interested';
          }
        }
        if (evt.eventType === 'meeting') {
          updates.meetingTitle = clamp(evt.meetingTitle || `Meeting with ${match.companyName}`, 200);
          updates.meetingScheduledFor = clamp(evt.meetingScheduledFor || 'Pending confirmation', 100);
          updates.meetingStatus = 'scheduled';
          updates.leadStage = 'Meeting Booked';
        }
      }

      await updateDoc(doc(db, LEADS_COLLECTION, match.id), updates);

      await appendOutreachLog(match.id, user, {
        actionType:
          evt.eventType === 'opt_out' || evt.optedOut
            ? 'opt_out_enforced'
            : evt.eventType === 'meeting'
            ? 'meeting_booked'
            : evt.eventType === 'reply'
            ? 'reply_received'
            : evt.isSimulated
            ? 'simulated_event'
            : 'lead_ingested',
        channel: evt.eventType === 'meeting' ? 'meeting' : 'webhook',
        summary: evt.payloadSummary,
        humanApproved: false,
        isSimulated: evt.isSimulated,
      });
    } else {
      const newLeadId = makeDocId(evt.isSimulated ? 'sim_wh' : 'wh_lead');
      relatedLeadId = newLeadId;
      const initialStage: AcquisitionLeadStage =
        evt.eventType === 'meeting' && !evt.optedOut ? 'Meeting Booked' : 'New';

      const docPayload: Record<string, any> = {
        ownerUid: user.uid,
        companyName: clamp(evt.companyName, 200),
        contactName: clamp(evt.contactName, 200),
        businessEmail: clamp(evt.businessEmail.toLowerCase(), 254),
        ...(evt.phone ? { phone: clamp(evt.phone, 40) } : {}),
        requirements: clamp(evt.requirements, 4000),
        leadSource: clamp(evt.leadSource, 120),
        consentStatus: evt.consentStatus,
        leadStage: initialStage,
        reviewStatus: evt.optedOut ? 'rejected' : 'pending_review',
        humanOutreachApproved: false,
        optedOut: evt.optedOut,
        preferredChannel: evt.optedOut ? 'none' : evt.preferredChannel,
        doNotCall: evt.doNotCall,
        doNotEmail: evt.doNotEmail,
        privacyRuleBasis: clamp(evt.privacyRuleBasis, 200),
        externalEventId: clamp(evt.externalEventId, 160),
        ...(evt.replySummary ? { lastReplySummary: clamp(evt.replySummary, 2000) } : {}),
        ...(evt.meetingTitle ? { meetingTitle: clamp(evt.meetingTitle, 200) } : {}),
        ...(evt.meetingScheduledFor ? { meetingScheduledFor: clamp(evt.meetingScheduledFor, 100) } : {}),
        meetingStatus: evt.eventType === 'meeting' && !evt.optedOut ? 'scheduled' : 'none',
        isSimulated: evt.isSimulated,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await setDoc(doc(db, LEADS_COLLECTION, newLeadId), docPayload);

      await appendOutreachLog(newLeadId, user, {
        actionType: evt.isSimulated ? 'simulated_event' : 'lead_ingested',
        channel: 'webhook',
        summary: `${evt.payloadSummary} (Signature: ${evt.signatureVerified ? 'verified' : evt.signatureMethod})`,
        humanApproved: false,
        isSimulated: evt.isSimulated,
      });

      workingLeads.unshift({
        id: newLeadId,
        ownerUid: user.uid,
        companyName: evt.companyName,
        contactName: evt.contactName,
        businessEmail: evt.businessEmail,
        phone: evt.phone,
        requirements: evt.requirements,
        leadSource: evt.leadSource,
        consentStatus: evt.consentStatus,
        leadStage: initialStage,
        reviewStatus: evt.optedOut ? 'rejected' : 'pending_review',
        humanOutreachApproved: false,
        optedOut: evt.optedOut,
        preferredChannel: evt.optedOut ? 'none' : evt.preferredChannel,
        doNotCall: evt.doNotCall,
        doNotEmail: evt.doNotEmail,
        privacyRuleBasis: evt.privacyRuleBasis,
        meetingStatus: evt.eventType === 'meeting' && !evt.optedOut ? 'scheduled' : 'none',
        isSimulated: evt.isSimulated,
        createdAtIso: evt.receivedAtIso,
        updatedAtIso: evt.receivedAtIso,
      });
    }

    const webhookDocId = makeDocId('evt');
    await setDoc(doc(db, WEBHOOK_EVENTS_COLLECTION, webhookDocId), {
      ownerUid: user.uid,
      eventType: evt.eventType,
      signatureVerified: evt.signatureVerified,
      signatureMethod: clamp(evt.signatureMethod, 100),
      isSimulated: evt.isSimulated,
      ...(relatedLeadId ? { relatedLeadId: clamp(relatedLeadId, 128) } : {}),
      payloadSummary: clamp(evt.payloadSummary, 1000),
      receivedAtIso: clamp(evt.receivedAtIso, 64),
      createdAt: serverTimestamp(),
    });

    ackIds.push(evt.id);
  }

  if (ackIds.length > 0) {
    await fetch('/api/acquisition/webhook-inbox/ack', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventIds: ackIds }),
    });
  }

  return { syncedCount: ackIds.length, simulatedCount };
}

export async function emitSimulatedTestEvent(payload: {
  eventType: 'lead' | 'reply' | 'meeting' | 'opt_out';
  companyName: string;
  contactName: string;
  businessEmail: string;
  requirements: string;
  consentStatus: AcquisitionConsentStatus;
  preferredChannel: PreferredOutreachChannel;
  replySummary?: string;
  meetingTitle?: string;
  meetingScheduledFor?: string;
}): Promise<PendingWebhookEvent> {
  const res = await fetch('/api/acquisition/test-event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Failed to emit simulated test event.');
  }
  return data.event as PendingWebhookEvent;
}

export async function executeCompliantOutreach(
  user: User,
  lead: AcquisitionLead,
  payload: {
    channel: 'email' | 'call';
    subject: string;
    message: string;
  }
): Promise<{ simulated: boolean; delivered: boolean; summary: string }> {
  const res = await fetch('/api/acquisition/outreach', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      lead,
      channel: payload.channel,
      subject: payload.subject,
      message: payload.message,
    }),
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Outreach dispatch rejected.');
  }

  const nextStage: AcquisitionLeadStage =
    lead.leadStage === 'New' || lead.leadStage === 'Reviewed' ? 'Contacted' : lead.leadStage;

  await updateDoc(doc(db, LEADS_COLLECTION, lead.id), {
    lastOutreachAtIso: data.dispatchedAtIso || new Date().toISOString(),
    lastOutreachChannel: payload.channel,
    leadStage: nextStage,
    updatedAt: serverTimestamp(),
  });

  await appendOutreachLog(lead.id, user, {
    actionType: payload.channel === 'email' ? 'email_dispatched' : 'call_initiated',
    channel: payload.channel,
    summary: data.summary || `${payload.channel.toUpperCase()} outreach executed after human approval.`,
    humanApproved: true,
    isSimulated: Boolean(data.simulated || lead.isSimulated),
  });

  return {
    simulated: Boolean(data.simulated),
    delivered: Boolean(data.delivered),
    summary: String(data.summary || ''),
  };
}
