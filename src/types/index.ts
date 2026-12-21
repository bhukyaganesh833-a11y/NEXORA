export type DivisionId = 'hub' | 'ai_agent' | 'internship' | 'ceo';

export type UserRole = 'executive' | 'sales_agent' | 'student_intern' | 'mentor' | 'visitor';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  division: DivisionId;
}

// -------------------------------------------------------------
// AI AGENT DIVISION & WEBSITE SERVICES INTERFACES
// -------------------------------------------------------------

export interface CustomerEnquiry {
  id: string;
  customerName: string;
  email: string;
  company: string;
  divisionInterest: 'enterprise_agents' | 'workflow_automation' | 'custom_llm' | 'security_audit' | 'website_service';
  message: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'new' | 'contacted' | 'qualified' | 'closed';
  createdAt: string;
  respondedAt?: string;
  internalNotes?: string;
}

export type LeadStage = 'lead' | 'discovery' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost';

export interface LeadActivity {
  id: string;
  date: string;
  note: string;
  author: string;
}

export interface LeadRecord {
  id: string;
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  stage: LeadStage;
  estimatedValue: number;
  requirements: string;
  assignedAgent: string;
  handoverStatus: 'pending' | 'in_progress' | 'completed';
  serviceType?: 'ai_agent' | 'website_service' | 'subscription';
  createdAt: string;
  updatedAt: string;
  activities: LeadActivity[];
}

export interface ProductItem {
  id: string;
  name: string;
  tag: string;
  category: 'Autonomous Agents' | 'Cognitive Engines' | 'API & Gateway' | 'Enterprise Infrastructure' | 'Website Services';
  description: string;
  capabilities: string[];
  techStack: string[];
  slaTier: string;
  tokenPricing: string;
  monthlyBasePrice: number;
  deploymentMode: 'Cloud VPC' | 'On-Premise Appliance' | 'Hybrid Edge' | 'Managed Web Hosting';
}

export interface ProjectHandover {
  id: string;
  leadId: string;
  clientCompany: string;
  projectName: string;
  leadArchitect: string;
  projectCategory?: 'ai_agent' | 'website_service';
  technicalSpecs: string;
  securityChecklist: {
    vpcPeering: boolean;
    soc2Compliance: boolean;
    kmsKeysProvisioned: boolean;
    latencyBenchmarkApproved: boolean;
  };
  status: 'draft' | 'under_review' | 'signed_off' | 'active_deployment';
  createdAt: string;
  handoverDate?: string;
  deploymentEngineers: string[];
}

// -------------------------------------------------------------
// 5 AI AGENTS & 7 WEBSITE SERVICES
// -------------------------------------------------------------

export type AIAgentType = 
  | 'ai_sales'
  | 'ai_customer_support'
  | 'ai_marketing'
  | 'ai_research'
  | 'ai_website_builder';

export interface AIAgentOffering {
  id: AIAgentType;
  name: string;
  roleTitle: string;
  description: string;
  coreCapabilities: string[];
  operationalSLA: string;
  monthlyBasePrice: number;
  tokenCost: string;
  primaryTech: string[];
  deploymentWindow: string;
}

export type WebsiteCategory = 
  | 'Business Websites'
  | 'E-commerce Websites'
  | 'Portfolio Websites'
  | 'Educational Websites'
  | 'Restaurant Websites'
  | 'AI-powered Websites'
  | 'Custom Websites';

export interface WebsiteServiceOffering {
  id: string;
  category: WebsiteCategory;
  name: string;
  description: string;
  idealFor: string;
  startingPrice: number;
  estimatedDeliveryDays: number;
  keyDeliverables: string[];
  techStack: string[];
  demoFeatures: string[];
  aiIntegrationTier: string;
}

// -------------------------------------------------------------
// SUBSCRIPTIONS (Free, Premium, Pro)
// -------------------------------------------------------------

export type SubscriptionTier = 'free' | 'premium' | 'pro';

export interface SubscriptionPlan {
  id: SubscriptionTier;
  name: string;
  tagline: string;
  monthlyPrice: number;
  annualPrice: number;
  tokenAllowanceMonthly: number;
  features: string[];
  maxAgents: number;
  customDomains: number;
  slaUptime: string;
  popular?: boolean;
}

export interface CustomerSubscription {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  companyName: string;
  planTier: SubscriptionTier;
  status: 'active' | 'trial' | 'past_due' | 'cancelled';
  billingCycle: 'monthly' | 'annual';
  amountPerMonth: number;
  startDate: string;
  renewalDate: string;
  tokensUsedThisMonth: number;
  activeAgentsCount: number;
}

// -------------------------------------------------------------
// CEO EXECUTIVE ANALYTICS
// -------------------------------------------------------------

export interface CEOAnalytics {
  totalRevenueMRR: number;
  totalRevenueARR: number;
  pipelineWeightedValue: number;
  activeCustomerAccounts: number;
  subscriptionBreakdown: {
    free: number;
    premium: number;
    pro: number;
  };
  totalEnquiries: number;
  activeCRMLeads: number;
  activeWebsiteProjects: number;
  activeAgentDeployments: number;
  internCohortSize: number;
  activeLearningPods: number;
  averageRubricScore: number;
}

// -------------------------------------------------------------
// STUDENT INTERNSHIP DIVISION INTERFACES
// -------------------------------------------------------------

export type InternshipTrack = 'agentic_systems' | 'fullstack_ai' | 'llm_eval' | 'data_engineering' | 'web_engineering';

export interface StudentApplication {
  id: string;
  fullName: string;
  email: string;
  university: string;
  graduationYear: number;
  track: InternshipTrack;
  githubUrl: string;
  portfolioUrl?: string;
  statement: string;
  skills: string[];
  status: 'submitted' | 'under_review' | 'interview_scheduled' | 'accepted' | 'rejected';
  appliedAt: string;
  reviewNotes?: string;
}

export interface LearningTeam {
  id: string;
  podName: string;
  track: InternshipTrack;
  mentorId: string;
  mentorName: string;
  memberNames: string[];
  capstoneProject: string;
  currentSprint: number;
  sprintGoal: string;
  progressPercentage: number;
  meetingCadence: string;
}

export interface Mentor {
  id: string;
  name: string;
  role: string;
  organization: string;
  expertise: string[];
  activePods: string[];
  officeHours: string;
  bio: string;
  rating: number;
}

export interface ProjectTask {
  id: string;
  title: string;
  podId?: string;
  track: InternshipTrack;
  description: string;
  priority: 'low' | 'medium' | 'high';
  status: 'todo' | 'in_progress' | 'in_review' | 'completed';
  dueDate: string;
  points: number;
  assignedTo?: string;
}

export interface Submission {
  id: string;
  taskId: string;
  taskTitle: string;
  studentName: string;
  studentEmail: string;
  podName: string;
  repositoryUrl: string;
  liveDemoUrl?: string;
  architectureDocUrl?: string;
  submissionNotes: string;
  submittedAt: string;
  status: 'pending_review' | 'reviewed' | 'revisions_requested';
  grade?: string;
  score?: number;
  mentorFeedback?: string;
  rubricRatings?: {
    architecture: number; // 1-5
    codeQuality: number; // 1-5
    documentation: number; // 1-5
    innovation: number; // 1-5
  };
}

// -------------------------------------------------------------
// AI COPILOT & SALES ASSIST
// -------------------------------------------------------------

export interface SalesCopilotResult {
  executiveSummary: string;
  recommendedAgents: string[];
  estimatedROI: string;
  proposedPhases: string[];
  pricingEstimate: string;
  talkingPoints?: string[];
}

export interface MentorFeedbackResult {
  overallGrade: string;
  score: number;
  architectureFeedback: string;
  codeQuality: string;
  nextSteps: string[];
  commendations?: string[];
}

// -------------------------------------------------------------
// NEXORA AI SOFTWARE COMPANY PLATFORM DOMAIN MODELS
// -------------------------------------------------------------

export type AppNavigationTab = 
  | 'dashboard' 
  | 'create_project'
  | 'orchestrator'
  | 'requirements'
  | 'agents_team'
  | 'agent_manager'
  | 'agent_frontend'
  | 'agent_backend'
  | 'agent_testing'
  | 'workflow_progress'
  | 'generated_files'
  | 'project_files'
  | 'testing_reports'
  | 'client_delivery'
  | 'client_acquisition'
  | 'sellbird_settings'
  | 'client_communication'
  | 'projects' 
  | 'agent_workspace' 
  | 'client_workspace' 
  | 'manager_agent'
  | 'agents'
  | 'divisions_hub';

export type AgentRole = 'manager' | 'frontend' | 'backend' | 'testing';

export type ProjectWorkflowStage = 
  | 'client_input' 
  | 'manager_analysis' 
  | 'development' 
  | 'testing' 
  | 'fix_issues' 
  | 'client_delivery';

export interface WorkflowStageInfo {
  id: ProjectWorkflowStage;
  label: string;
  description: string;
  status: 'completed' | 'in_progress' | 'pending' | 'blocked';
  agentOwner: AgentRole;
  completedAt?: string;
}

export interface GeneratedFile {
  id: string;
  projectId: string;
  fileName: string;
  filePath: string;
  fileType: 'component' | 'api_route' | 'schema' | 'test' | 'config' | 'documentation';
  language: 'typescript' | 'tsx' | 'sql' | 'json' | 'markdown' | 'css';
  content: string;
  agentId: AgentRole;
  description: string;
  linesOfCode: number;
  sizeBytes: number;
  createdAt: string;
  updatedAt?: string;
}

export interface TestCaseResult {
  id: string;
  name: string;
  suite: string;
  category: 'unit' | 'integration' | 'security' | 'regression';
  status: 'passed' | 'failed' | 'skipped';
  durationMs: number;
  error?: string;
  assertionNotes?: string;
}

export interface SecurityVulnerability {
  id: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  filePath?: string;
  remediation: string;
  status: 'open' | 'fixing' | 'resolved';
}

export interface TestExecutionReport {
  id: string;
  projectId: string;
  executedAt: string;
  triggeredBy: string;
  environment: string;
  totalTests: number;
  passedCount: number;
  failedCount: number;
  skippedCount: number;
  coveragePercentage: number;
  securityScore: number; // 0 - 100
  p95LatencyMs: number;
  testCases: TestCaseResult[];
  vulnerabilities: SecurityVulnerability[];
  summary: string;
  status: 'passed' | 'failed_needs_fix' | 'investigating';
  executionLogs?: string[];
  generatedTestFile?: {
    fileName: string;
    filePath: string;
    content: string;
  };
  aiWarning?: string;
}

export type ProjectStatus = 
  | 'pending_intake' 
  | 'planning' 
  | 'in_development' 
  | 'testing' 
  | 'completed' 
  | 'on_hold';

export type ProjectCategory = 
  | 'Web Application' 
  | 'Mobile Application' 
  | 'Enterprise SaaS' 
  | 'AI & ML Platform' 
  | 'E-Commerce' 
  | 'Cloud API & Backend' 
  | 'Custom Software';

export type TaskComplexity = 'low' | 'medium' | 'high' | 'very_high';

export interface SoftwareTask {
  id: string;
  projectId: string;
  title: string;
  description: string;
  assignedAgent: AgentRole;
  status: 'pending_approval' | 'todo' | 'in_progress' | 'review' | 'completed' | 'failed';
  priority: 'low' | 'medium' | 'high' | 'critical';
  dependencies?: string[];
  expectedOutput?: string;
  acceptanceCriteria?: string[];
  estimatedComplexity?: TaskComplexity;
  outputSummary?: string;
  codeSnippet?: string;
  createdAt: string;
  completedAt?: string;
}

export interface ClientFeedbackItem {
  id: string;
  projectId: string;
  author: string;
  company: string;
  role: string;
  rating: number; // 1-5
  category: 'Milestone Sign-Off' | 'Revision Request' | 'General Feedback' | 'Architecture Approval';
  comment: string;
  createdAt: string;
}

export type PlanApprovalStatus = 'draft' | 'under_review' | 'approved' | 'rejected';

export interface ManagerClarification {
  id: string;
  question: string;
  context?: string;
  answer?: string;
  answeredAt?: string;
}

export interface ManagerTechRecommendation {
  category: string;
  recommendation: string;
  rationale: string;
}

export interface ManagerProjectAnalysis {
  projectName: string;
  businessObjective: string;
  targetUsers: string;
  identifiedProjectType: string;
  requiredFeatures: string[];
  frontendRequirements: string;
  backendRequirements: string;
  databaseRequirements: string;
  authRequirements: string;
  thirdPartyIntegrations: string[];
  securityRequirements: string;
  deploymentRequirements: string;
  missingInformation: string[];
  clarificationQuestions: ManagerClarification[];
  techRecommendations: ManagerTechRecommendation[];
  riskAssessment: string[];
  estimatedDuration: string;
  recommendedTeamSize: string;
  generatedAt: string;
}

export interface ManagerDialogueMessage {
  id: string;
  sender: 'manager' | 'client' | 'admin';
  message: string;
  timestamp: string;
}

export interface SoftwareProject {
  id: string;
  title: string;
  clientName: string;
  clientCompany: string;
  clientEmail: string;
  category: ProjectCategory;
  description: string;
  requirements: string[];
  targetTimeline: string;
  budgetTier: string;
  status: ProjectStatus;
  progressPercentage: number;
  assignedAgents: AgentRole[];
  tasks: SoftwareTask[];
  feedbacks: ClientFeedbackItem[];
  planApprovalStatus?: PlanApprovalStatus;
  approvedBy?: string;
  approvedAt?: string;
  approvalNotes?: string;
  managerAnalysis?: ManagerProjectAnalysis;
  managerDialogue?: ManagerDialogueMessage[];
  workflowStage?: ProjectWorkflowStage;
  generatedFiles?: GeneratedFile[];
  testReports?: TestExecutionReport[];
  architecturePlan?: {
    overview: string;
    techStack: string[];
    frontendSpecs: string;
    backendSpecs: string;
    testingStrategy: string;
    milestones: string[];
  };
  costEstimate?: ProjectCostEstimate;
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean; // Clearly marks demonstrative sample projects
}

export interface ProjectCostEstimate {
  id?: string;
  projectId?: string;
  complexityLevel: 'Low' | 'Medium' | 'High' | 'Enterprise';
  complexityScore: number; // 1 - 100
  estimatedMinBudget: number;
  estimatedTargetBudget: number;
  estimatedMaxBudget: number;
  currency: string;
  estimatedDurationWeeks: number;
  breakdown: {
    frontendDevelopment: number;
    backendDevelopment: number;
    aiAndModelTokens: number;
    qaAndTesting: number;
    cloudInfraAndDevops: number;
  };
  complexityFactors: {
    factor: string;
    impact: 'Low' | 'Medium' | 'High';
    explanation: string;
  }[];
  recommendedTechStack: string[];
  confidenceScore: number; // 0 - 100
  calculatedAt: string;
  summary: string;
}

export interface AgentProfile {
  id: AgentRole;
  name: string;
  roleTitle: string;
  description: string;
  model: string;
  status: 'idle' | 'ready' | 'active' | 'evaluating';
  specialties: string[];
  primaryTechStack: string[];
  tasksCompletedCount: number;
  activeTasksCount: number;
  systemPromptSummary: string;
  avatarColor: string;
}

export interface AgentExecutionLog {
  id: string;
  timestamp: string;
  agentId: AgentRole;
  projectId?: string;
  projectTitle?: string;
  level: 'info' | 'success' | 'warn' | 'error';
  message: string;
  details?: string;
  tokensUsed?: number;
  executionDurationMs?: number;
}

// -------------------------------------------------------------
// MULTI-AGENT ORCHESTRATION PIPELINE MODELS (STEPS 1 - 9)
// -------------------------------------------------------------

export type OrchestrationStepNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type OrchestrationRunStatus =
  | 'idle'
  | 'running'
  | 'awaiting_approval'
  | 'paused_error'
  | 'halted_loop_limit'
  | 'completed'
  | 'cancelled';

export type OrchestrationApprovalGate =
  | 'after_manager_plan'
  | 'before_fix_dispatch'
  | 'before_final_delivery';

export interface ManagerReviewIssue {
  agent: 'frontend' | 'backend';
  issue: string;
  severity: 'low' | 'medium' | 'high';
}

export interface ManagerReviewOutput {
  approved: boolean;
  qualityScore: number;
  summary: string;
  frontendReviewNotes: string;
  backendReviewNotes: string;
  integrationIssues: ManagerReviewIssue[];
  reviewedAt: string;
}

export interface OrchestrationTestIssue {
  id: string;
  title: string;
  description: string;
  responsibleAgent: 'frontend' | 'backend';
  targetFile: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  suggestedFix: string;
  resolved: boolean;
}

export interface OrchestrationDeliveryReport {
  executiveSummary: string;
  projectTitle: string;
  clientCompany: string;
  deliveredArtifactsSummary: string;
  qaCertificationSummary: string;
  knownLimitations: string[];
  deploymentChecklist: string[];
  markdownReport: string;
  generatedAt: string;
}

export interface OrchestrationLogEntry {
  id: string;
  timestamp: string;
  step: OrchestrationStepNumber;
  agent: AgentRole | 'orchestrator' | 'user';
  level: 'info' | 'success' | 'warn' | 'error';
  message: string;
  durationMs?: number;
  attempt?: number;
}

export interface OrchestrationProjectContext {
  projectId: string;
  title: string;
  clientName: string;
  clientCompany: string;
  category: ProjectCategory;
  description: string;
  requirements: string[];
  targetTimeline: string;
  budgetTier: string;
}

export interface OrchestrationRun {
  id: string;
  projectId: string;
  projectTitle: string;
  status: OrchestrationRunStatus;
  currentStep: OrchestrationStepNumber;
  completedSteps: OrchestrationStepNumber[];
  supervisedMode: boolean;
  pendingApprovalGate: OrchestrationApprovalGate | null;
  retryCount: number;
  maxRetries: number;
  fixCycleCount: number;
  maxFixCycles: number;
  lastError: string | null;
  activeStepLabel: string;
  projectContext: OrchestrationProjectContext;
  managerAnalysis: ManagerProjectAnalysis | null;
  tasks: SoftwareTask[];
  frontendOutputs: GeneratedFile[];
  backendOutputs: GeneratedFile[];
  managerReview: ManagerReviewOutput | null;
  latestTestReport: TestExecutionReport | null;
  flaggedIssues: OrchestrationTestIssue[];
  deliveryReport: OrchestrationDeliveryReport | null;
  logs: OrchestrationLogEntry[];
  startedAt: string;
  updatedAt: string;
  completedAt?: string;
}

// -------------------------------------------------------------
// PROJECT FILE MANAGEMENT SYSTEM MODELS
// -------------------------------------------------------------

export type WorkspaceSectionTab =
  | 'source_code'
  | 'frontend'
  | 'backend'
  | 'database'
  | 'tests'
  | 'documentation'
  | 'build_reports';

export type ManagedFileSection = 'frontend' | 'backend' | 'database' | 'tests' | 'documentation' | 'root';

export interface ManagedProjectFile {
  id: string;
  projectId: string;
  sourceArtifactId?: string;
  normalizedPath: string;
  fileName: string;
  section: ManagedFileSection;
  language: 'typescript' | 'tsx' | 'sql' | 'json' | 'markdown' | 'env' | 'css';
  content: string;
  contentHash: string;
  agentId: AgentRole | 'file_manager';
  description: string;
  linesOfCode: number;
  sizeBytes: number;
  origin: 'agent_generated' | 'config_generated';
  versionNumber: number;
  createdAt: string;
  updatedAt: string;
}

export interface FileConflictRecord {
  id: string;
  type: 'content_overwrite' | 'duplicate_filename';
  incomingFile: Omit<ManagedProjectFile, 'id' | 'versionNumber' | 'createdAt' | 'updatedAt'>;
  existingFileId: string;
  existingPath: string;
  existingFileName: string;
  existingHash: string;
  existingContent: string;
  reason: string;
  detectedAt: string;
}

export interface FileAuditEvent {
  id: string;
  timestamp: string;
  action: 'collected' | 'config_generated' | 'conflict_detected' | 'overwritten' | 'kept_existing' | 'renamed' | 'snapshot_created' | 'snapshot_restored' | 'zip_exported' | 'deleted';
  targetPath: string;
  details: string;
}

export interface ProjectVersionSnapshot {
  id: string;
  projectId: string;
  versionTag: string;
  summary: string;
  createdBy: string;
  createdAt: string;
  fileCount: number;
  totalLinesOfCode: number;
  totalSizeBytes: number;
  files: ManagedProjectFile[];
}

export interface ProjectWorkspaceState {
  projectId: string;
  files: ManagedProjectFile[];
  pendingConflicts: FileConflictRecord[];
  versions: ProjectVersionSnapshot[];
  auditTrail: FileAuditEvent[];
  lastCollectedAt?: string;
}

// -------------------------------------------------------------
// CLIENT DELIVERY & HANDOVER MODELS
// -------------------------------------------------------------

export interface UnresolvedDeliveryIssue {
  id: string;
  source: 'test_failure' | 'vulnerability' | 'orchestration_qa' | 'failed_task' | 'file_conflict';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  targetFile?: string;
  remediation?: string;
}

export interface DeliveryReadinessCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface DeliveryReadinessResult {
  projectId: string;
  readyForDelivery: boolean;
  completionPercentage: number;
  completedTasksCount: number;
  totalTasksCount: number;
  hasFrontend?: boolean;
  hasBackendRoutes?: boolean;
  hasDatabaseSchemas?: boolean;
  hasConfigFiles?: boolean;
  frontendDeliverables: GeneratedFile[];
  backendDeliverables: GeneratedFile[];
  testDeliverables: GeneratedFile[];
  latestTestReport: TestExecutionReport | null;
  allTestReports: TestExecutionReport[];
  unresolvedIssues: UnresolvedDeliveryIssue[];
  checks: DeliveryReadinessCheck[];
  blockingReasons: string[];
}

export interface DeliveryDocumentBundle {
  projectId: string;
  documentationMarkdown: string;
  deliverySummaryMarkdown: string;
  handoverDocumentMarkdown: string;
  generatedAt: string;
  source: 'compiled-project-data' | 'gemini-ai';
}

export interface DeliveryRecord {
  id: string;
  projectId: string;
  projectTitle: string;
  clientName: string;
  clientCompany: string;
  approvedBy: string;
  approvalNotes: string;
  versionTag: string;
  deliverablesCount: number;
  frontendCount: number;
  backendCount: number;
  testReportId: string;
  testPassSummary: string;
  securityScore: number;
  zipFileName?: string;
  documentationMarkdown: string;
  deliverySummaryMarkdown: string;
  handoverDocumentMarkdown: string;
  deliveredAt: string;
  status: 'approved_delivered';
}

// -------------------------------------------------------------
// CLIENT ACQUISITION & SELLBIRD LEAD MANAGEMENT MODELS
// -------------------------------------------------------------

export const ACQUISITION_LEAD_STAGES = [
  'New',
  'Reviewed',
  'Contacted',
  'Interested',
  'Meeting Booked',
  'Proposal Sent',
  'Won',
  'Lost',
] as const;

export type AcquisitionLeadStage = (typeof ACQUISITION_LEAD_STAGES)[number];

export type AcquisitionConsentStatus =
  | 'granted'
  | 'pending_verification'
  | 'opted_out'
  | 'withdrawn';

export type AcquisitionReviewStatus =
  | 'pending_review'
  | 'approved_for_outreach'
  | 'rejected'
  | 'hold';

export type PreferredOutreachChannel = 'email' | 'call' | 'either' | 'none';

export interface AcquisitionLead {
  id: string;
  ownerUid: string;
  companyName: string;
  contactName: string;
  businessEmail: string;
  phone?: string;
  requirements: string;
  leadSource: string;
  consentStatus: AcquisitionConsentStatus;
  leadStage: AcquisitionLeadStage;
  reviewStatus: AcquisitionReviewStatus;
  reviewedBy?: string;
  reviewedAtIso?: string;
  humanOutreachApproved: boolean;
  outreachApprovalNotes?: string;
  optedOut: boolean;
  preferredChannel: PreferredOutreachChannel;
  doNotCall: boolean;
  doNotEmail: boolean;
  privacyRuleBasis: string;
  externalEventId?: string;
  lastReplySummary?: string;
  meetingTitle?: string;
  meetingScheduledFor?: string;
  meetingStatus: 'none' | 'scheduled' | 'completed' | 'cancelled';
  lastOutreachAtIso?: string;
  lastOutreachChannel?: 'email' | 'call' | 'none';
  isSimulated: boolean;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface OutreachAuditLog {
  id: string;
  leadId: string;
  actorUid: string;
  actorEmail: string;
  actionType:
    | 'lead_ingested'
    | 'admin_reviewed'
    | 'human_approval_granted'
    | 'human_approval_revoked'
    | 'email_dispatched'
    | 'call_initiated'
    | 'reply_received'
    | 'meeting_booked'
    | 'opt_out_enforced'
    | 'stage_changed'
    | 'simulated_event';
  channel: 'system' | 'email' | 'call' | 'webhook' | 'meeting';
  summary: string;
  humanApproved: boolean;
  isSimulated: boolean;
  createdAtIso: string;
}

export interface SellbirdWebhookEventRecord {
  id: string;
  ownerUid: string;
  eventType: 'lead' | 'reply' | 'meeting' | 'opt_out';
  signatureVerified: boolean;
  signatureMethod: string;
  isSimulated: boolean;
  relatedLeadId?: string;
  payloadSummary: string;
  receivedAtIso: string;
}

export interface AcquisitionPolicySettings {
  requireAdminReviewBeforeOutreach: boolean;
  requireHumanApprovalForEmail: boolean;
  requireHumanApprovalForCall: boolean;
  autoRespectOptOuts: boolean;
  privacyJurisdiction: string;
  updatedByUid?: string;
  updatedByEmail?: string;
  updatedAtIso?: string;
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

export interface PendingWebhookEvent {
  id: string;
  eventType: 'lead' | 'reply' | 'meeting' | 'opt_out';
  externalEventId: string;
  companyName: string;
  contactName: string;
  businessEmail: string;
  phone: string;
  requirements: string;
  leadSource: string;
  consentStatus: AcquisitionConsentStatus;
  preferredChannel: PreferredOutreachChannel;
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

// -------------------------------------------------------------
// CLIENT COMMUNICATION CENTER MODELS
// -------------------------------------------------------------

export type CommunicationChannel = 'whatsapp' | 'call' | 'sms' | 'email';
export type CommunicationDeliveryStatus = 'simulated_pending' | 'delivered' | 'failed' | 'admin_approval_required' | 'unconfigured';

export interface ClientCommunicationRecord {
  id: string;
  clientId: string;
  clientName: string;
  companyName: string;
  email: string;
  phone: string;
  whatsappNumber: string;
  projectName: string;
  consentStatus: 'granted' | 'pending_verification' | 'opted_out' | 'withdrawn';
  channel: CommunicationChannel;
  direction: 'outbound' | 'inbound';
  messageSubject?: string;
  messageBody: string;
  deliveryStatus: CommunicationDeliveryStatus;
  isFailedAlert: boolean;
  adminApproved: boolean;
  approvedBy?: string;
  createdAtIso: string;
}

export interface CommunicationTemplateItem {
  id: string;
  title: string;
  category: CommunicationChannel | 'call_script';
  subject?: string;
  body: string;
}

export interface CommunicationProviderSettings {
  whatsappProvider: 'Twilio' | 'Meta Cloud' | 'Unconfigured';
  whatsappApiKeyConfigured: boolean;
  twilioAccountSid?: string;
  sendgridApiKeyConfigured: boolean;
  emailSenderAddress: string;
  callProvider: 'Twilio Voice' | 'Exotel' | 'Unconfigured';
  requireAdminApprovalForExternal: boolean;
  autoRespectConsent: boolean;
}







