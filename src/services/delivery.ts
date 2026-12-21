import JSZip from 'jszip';
import {
  DeliveryDocumentBundle,
  DeliveryReadinessCheck,
  DeliveryReadinessResult,
  DeliveryRecord,
  GeneratedFile,
  SoftwareProject,
  UnresolvedDeliveryIssue,
} from '../types';
import { OrchestrationService } from './orchestrator';
import { ProjectFileManagerService } from './projectFileManager';
import { StorageService } from './storage';

const DELIVERY_HISTORY_KEY = 'nexora_delivery_history';
const DELIVERY_BUNDLES_KEY = 'nexora_delivery_bundles';

function nowIso(): string {
  return new Date().toISOString();
}

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/\[demo\]/gi, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'nexora-project'
  );
}

function loadHistory(): DeliveryRecord[] {
  try {
    const raw = localStorage.getItem(DELIVERY_HISTORY_KEY);
    return raw ? (JSON.parse(raw) as DeliveryRecord[]) : [];
  } catch {
    return [];
  }
}

function saveHistory(records: DeliveryRecord[]): void {
  localStorage.setItem(DELIVERY_HISTORY_KEY, JSON.stringify(records));
  window.dispatchEvent(new Event('nexora-delivery-updated'));
}

function loadBundles(): Record<string, DeliveryDocumentBundle> {
  try {
    const raw = localStorage.getItem(DELIVERY_BUNDLES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, DeliveryDocumentBundle>) : {};
  } catch {
    return {};
  }
}

function saveBundle(bundle: DeliveryDocumentBundle): void {
  const all = loadBundles();
  all[bundle.projectId] = bundle;
  localStorage.setItem(DELIVERY_BUNDLES_KEY, JSON.stringify(all));
  window.dispatchEvent(new Event('nexora-delivery-updated'));
}

export const DeliveryService = {
  /**
   * Evaluates strict project delivery readiness:
   * Ready ONLY when frontend + backend deliverables exist, tests have actually
   * been executed and passed, and zero unresolved issues/conflicts remain.
   */
  evaluateReadiness(project: SoftwareProject): DeliveryReadinessResult {
    const rawFiles = StorageService.getGeneratedFiles(project.id);
    const workspace = ProjectFileManagerService.getWorkspace(project.id);
    const allTestReports = StorageService.getTestReports(project.id);
    const latestTestReport = allTestReports[0] || null;
    const latestRun = OrchestrationService.getLatestRunForProject(project.id);

    // Merge any restored/managed agent_generated workspace files not already present in rawFiles
    const seenIds = new Set(rawFiles.map((f) => f.id));
    const seenPaths = new Set(rawFiles.map((f) => f.filePath.replace(/^\/+/, '')));
    const combinedFiles: GeneratedFile[] = [...rawFiles];

    workspace.files
      .filter((wf) => wf.origin === 'agent_generated')
      .forEach((wf) => {
        const cleanPath = wf.normalizedPath.replace(/^\/+/, '');
        const alreadyIncluded =
          (wf.sourceArtifactId && seenIds.has(wf.sourceArtifactId)) ||
          seenPaths.has(cleanPath);
        if (!alreadyIncluded) {
          const mappedAgentId: GeneratedFile['agentId'] =
            wf.agentId === 'file_manager' ? 'backend' : wf.agentId;
          const mappedLanguage: GeneratedFile['language'] =
            wf.language === 'env' ? 'json' : wf.language;
          combinedFiles.push({
            id: wf.sourceArtifactId || wf.id,
            projectId: wf.projectId,
            agentId: mappedAgentId,
            fileName: wf.fileName,
            filePath: wf.normalizedPath,
            language: mappedLanguage,
            fileType:
              wf.section === 'database'
                ? 'schema'
                : wf.section === 'tests'
                ? 'test'
                : wf.section === 'frontend'
                ? 'component'
                : wf.section === 'documentation'
                ? 'documentation'
                : 'api_route',
            content: wf.content,
            description: wf.description,
            createdAt: wf.createdAt,
            linesOfCode: wf.linesOfCode,
            sizeBytes: wf.sizeBytes,
          });
        }
      });

    const frontendDeliverables: GeneratedFile[] = combinedFiles.filter(
      (f) => f.agentId === 'frontend' || f.fileType === 'component'
    );
    const backendDeliverables: GeneratedFile[] = combinedFiles.filter(
      (f) => f.agentId === 'backend' || f.fileType === 'api_route' || f.fileType === 'schema'
    );
    const testDeliverables: GeneratedFile[] = combinedFiles.filter(
      (f) => f.agentId === 'testing' || f.fileType === 'test'
    );

    const unresolvedIssues: UnresolvedDeliveryIssue[] = [];

    // 1. Failed test cases from latest test execution report
    if (latestTestReport) {
      latestTestReport.testCases
        .filter((tc) => tc.status === 'failed')
        .forEach((tc) => {
          unresolvedIssues.push({
            id: `tc-${tc.id}`,
            source: 'test_failure',
            severity: 'high',
            title: `Failed Test: ${tc.name}`,
            description: tc.error || tc.assertionNotes || 'Test assertion did not pass.',
            remediation: tc.assertionNotes,
          });
        });

      // 2. Open vulnerabilities
      latestTestReport.vulnerabilities
        .filter((v) => v.status !== 'resolved')
        .forEach((v) => {
          unresolvedIssues.push({
            id: `vuln-${v.id}`,
            source: 'vulnerability',
            severity: v.severity,
            title: v.title,
            description: v.description,
            targetFile: v.filePath,
            remediation: v.remediation,
          });
        });
    }

    // 3. Open QA issues from latest orchestration run
    if (latestRun?.flaggedIssues) {
      latestRun.flaggedIssues
        .filter((iss) => !iss.resolved)
        .forEach((iss) => {
          if (!unresolvedIssues.some((u) => u.title === iss.title && u.targetFile === iss.targetFile)) {
            unresolvedIssues.push({
              id: `orch-${iss.id}`,
              source: 'orchestration_qa',
              severity: iss.severity,
              title: iss.title,
              description: iss.description,
              targetFile: iss.targetFile,
              remediation: iss.suggestedFix,
            });
          }
        });
    }

    // 4. Failed project tasks
    (project.tasks || [])
      .filter((t) => t.status === 'failed')
      .forEach((t) => {
        unresolvedIssues.push({
          id: `task-${t.id}`,
          source: 'failed_task',
          severity: 'high',
          title: `Failed Task: ${t.title}`,
          description: t.outputSummary || t.description,
        });
      });

    // 5. Pending unresolved file conflicts
    workspace.pendingConflicts.forEach((c) => {
      unresolvedIssues.push({
        id: `conf-${c.id}`,
        source: 'file_conflict',
        severity: 'medium',
        title: `Unresolved File Conflict: ${c.existingPath}`,
        description: c.reason,
        targetFile: c.existingPath,
        remediation: 'Resolve pending overwrite or duplicate filename conflict in Project File System.',
      });
    });

    const hasFrontend = frontendDeliverables.length > 0;
    const hasBackendRoutes = backendDeliverables.some(
      (f) => f.fileType !== 'schema' && f.language !== 'sql' && !f.fileName.toLowerCase().endsWith('.sql')
    );
    const hasDatabaseSchemas =
      backendDeliverables.some(
        (f) => f.fileType === 'schema' || f.language === 'sql' || f.fileName.toLowerCase().endsWith('.sql')
      ) || workspace.files.some((wf) => wf.section === 'database' || wf.language === 'sql');
    const hasConfigFiles = workspace.files.some((wf) => wf.fileName === 'package.json' || wf.normalizedPath === '.env.example');
    const hasBackend = hasBackendRoutes && hasDatabaseSchemas;

    const testsActuallyPassed =
      latestTestReport !== null &&
      latestTestReport.status === 'passed' &&
      latestTestReport.failedCount === 0 &&
      latestTestReport.totalTests > 0;
    const noUnresolved = unresolvedIssues.length === 0;

    const tasks = project.tasks || [];
    const completedTasksCount = tasks.filter((t) => t.status === 'completed').length;
    const totalTasksCount = tasks.length;
    const completionPercentage =
      totalTasksCount > 0
        ? Math.round((completedTasksCount / totalTasksCount) * 100)
        : hasFrontend && hasBackend && testsActuallyPassed
        ? 100
        : hasFrontend || hasBackendRoutes || hasDatabaseSchemas
        ? 50
        : 0;

    const checks: DeliveryReadinessCheck[] = [
      {
        id: 'check_fe',
        label: 'Frontend Deliverables Present',
        passed: hasFrontend,
        detail: hasFrontend
          ? `${frontendDeliverables.length} frontend UI artifact(s) verified.`
          : 'Missing: No Frontend Agent components or UI files generated yet.',
      },
      {
        id: 'check_be_routes',
        label: 'Backend API Routes Present',
        passed: hasBackendRoutes,
        detail: hasBackendRoutes
          ? `${backendDeliverables.filter((f) => f.fileType !== 'schema' && f.language !== 'sql').length} backend API/service module(s) verified.`
          : 'Missing: No Backend Agent API routes or service handlers generated yet.',
      },
      {
        id: 'check_be_schema',
        label: 'Database Schemas Present',
        passed: hasDatabaseSchemas,
        detail: hasDatabaseSchemas
          ? `${backendDeliverables.filter((f) => f.fileType === 'schema' || f.language === 'sql').length} database migration schema(s) verified.`
          : 'Missing: No PostgreSQL database schema (.sql) generated yet.',
      },
      {
        id: 'check_qa',
        label: 'Required QA Tests Executed & Passed',
        passed: testsActuallyPassed,
        detail: latestTestReport
          ? testsActuallyPassed
            ? `${latestTestReport.passedCount}/${latestTestReport.totalTests} tests passed (${latestTestReport.securityScore}/100 security score).`
            : `Latest QA run status is "${latestTestReport.status}" with ${latestTestReport.failedCount} failure(s).`
          : 'Blocked: No QA test execution report exists yet.',
      },
      {
        id: 'check_issues',
        label: 'Zero Unresolved Issues & Conflicts',
        passed: noUnresolved,
        detail: noUnresolved
          ? 'No open vulnerabilities, failed tests, failed tasks, or file conflicts.'
          : `${unresolvedIssues.length} unresolved issue(s) must be resolved before delivery.`,
      },
    ];

    const blockingReasons = checks.filter((c) => !c.passed).map((c) => c.detail);
    const readyForDelivery = checks.every((c) => c.passed);

    return {
      projectId: project.id,
      readyForDelivery,
      completionPercentage,
      completedTasksCount,
      totalTasksCount,
      hasFrontend,
      hasBackendRoutes,
      hasDatabaseSchemas,
      hasConfigFiles,
      frontendDeliverables,
      backendDeliverables,
      testDeliverables,
      latestTestReport,
      allTestReports,
      unresolvedIssues,
      checks,
      blockingReasons,
    };
  },

  getSavedBundle(projectId: string): DeliveryDocumentBundle | null {
    return loadBundles()[projectId] || null;
  },

  /**
   * Generates grounded Documentation, Client Delivery Summary, and Handover Document
   * directly from verified deliverables, tasks, and test execution reports.
   */
  compileDocumentBundle(
    project: SoftwareProject,
    readiness: DeliveryReadinessResult
  ): DeliveryDocumentBundle {
    const workspace = ProjectFileManagerService.getWorkspace(project.id);
    const versionTag = workspace.versions[0]?.versionTag || 'Working Tree';
    const generatedAt = nowIso();

    const feList =
      readiness.frontendDeliverables.length > 0
        ? readiness.frontendDeliverables
            .map((f) => `- \`${f.filePath}\` (${f.linesOfCode} LOC) — ${f.description}`)
            .join('\n')
        : '_None generated yet._';

    const beList =
      readiness.backendDeliverables.length > 0
        ? readiness.backendDeliverables
            .map((f) => `- \`${f.filePath}\` (${f.linesOfCode} LOC) — ${f.description}`)
            .join('\n')
        : '_None generated yet._';

    const testList =
      readiness.testDeliverables.length > 0
        ? readiness.testDeliverables
            .map((f) => `- \`${f.filePath}\` (${f.linesOfCode} LOC) — ${f.description}`)
            .join('\n')
        : '_No standalone test files saved._';

    const qaBlock = readiness.latestTestReport
      ? `- **Executed At**: ${new Date(readiness.latestTestReport.executedAt).toLocaleString()}
- **Triggered By**: ${readiness.latestTestReport.triggeredBy}
- **Status**: ${readiness.latestTestReport.status.toUpperCase()}
- **Results**: ${readiness.latestTestReport.passedCount} passed / ${readiness.latestTestReport.totalTests} total (${readiness.latestTestReport.failedCount} failed)
- **Code Coverage**: ${readiness.latestTestReport.coveragePercentage}%
- **Security Score**: ${readiness.latestTestReport.securityScore}/100`
      : '- **Status**: NOT RUN — Automated QA tests have not been executed yet.';

    const issuesBlock =
      readiness.unresolvedIssues.length > 0
        ? readiness.unresolvedIssues
            .map(
              (iss) =>
                `- **[${iss.severity.toUpperCase()}]** ${iss.title}${iss.targetFile ? ` (\`${iss.targetFile}\`)` : ''}: ${iss.description}`
            )
            .join('\n')
        : '_Zero unresolved issues or open security findings._';

    const documentationMarkdown = `# ${project.title} — Technical Project Documentation

**Client**: ${project.clientName} (${project.clientCompany})  
**Category**: ${project.category}  
**Version**: ${versionTag}  
**Generated**: ${new Date(generatedAt).toLocaleString()}

## 1. System Overview
${project.description}

## 2. Functional Requirements
${project.requirements.map((r) => `- ${r}`).join('\n')}

## 3. Architecture & Stack
${
  project.managerAnalysis?.techRecommendations?.length
    ? project.managerAnalysis.techRecommendations
        .map((t) => `- **${t.category}**: ${t.recommendation} — ${t.rationale}`)
        .join('\n')
    : (project.architecturePlan?.techStack || ['React 19', 'TypeScript', 'Node.js', 'PostgreSQL']).map((s) => `- ${s}`).join('\n')
}

## 4. Frontend Modules (${readiness.frontendDeliverables.length})
${feList}

## 5. Backend & Database Modules (${readiness.backendDeliverables.length})
${beList}

## 6. Test Suites (${readiness.testDeliverables.length})
${testList}
`;

    const deliverySummaryMarkdown = `# Client Delivery Summary — ${project.title}

**Prepared For**: ${project.clientName} (${project.clientCompany})  
**Delivery Readiness**: ${readiness.readyForDelivery ? 'READY FOR DELIVERY' : 'BLOCKED — PREREQUISITES INCOMPLETE'}  
**Task Completion**: ${readiness.completedTasksCount} / ${readiness.totalTasksCount} tasks (${readiness.completionPercentage}%)  
**Snapshot Version**: ${versionTag}

## Executive Summary
NEXORA AI engineered ${readiness.frontendDeliverables.length} frontend module(s) and ${readiness.backendDeliverables.length} backend/database module(s) addressing "${project.title}".

## Deliverables Breakdown
### Frontend (${readiness.frontendDeliverables.length})
${feList}

### Backend & Database (${readiness.backendDeliverables.length})
${beList}

## QA Verification Summary
${qaBlock}

## Open / Unresolved Issues (${readiness.unresolvedIssues.length})
${issuesBlock}
`;

    const handoverDocumentMarkdown = `# Formal Project Handover Document

**Project**: ${project.title}  
**Client Organization**: ${project.clientCompany}  
**Primary Client Contact**: ${project.clientName} (${project.clientEmail || 'On file'})  
**Release Tag**: ${versionTag}  
**Document Timestamp**: ${new Date(generatedAt).toLocaleString()}  
**Delivery Gate Status**: ${readiness.readyForDelivery ? 'PASSED — ELIGIBLE FOR CLIENT APPROVAL' : 'HOLD — BLOCKING ITEMS DETECTED'}

## 1. Handover Inventory
- Frontend Deliverables: ${readiness.frontendDeliverables.length} file(s)
- Backend & Database Deliverables: ${readiness.backendDeliverables.length} file(s)
- Automated Test Files: ${readiness.testDeliverables.length} file(s)
- Managed Repository Files: ${workspace.files.length} file(s)

## 2. Quality Assurance & Security Sign-Off
${qaBlock}

## 3. Environment & Operational Runbook
1. Copy \`.env.example\` to \`.env\` and configure server-side credentials (\`DATABASE_URL\`, \`JWT_SECRET\`, API keys).
2. Install dependencies via \`npm install\` in root/frontend/backend packages.
3. Run database schema migrations under \`database/migrations/\` prior to starting the backend gateway.
4. Execute QA suite to verify zero regressions in target staging environment.

## 4. Unresolved Issues & Known Limitations
${issuesBlock}

## 5. Manual Client Acceptance
This handover document is valid for delivery only upon explicit manual client approval after all readiness gates pass.
`;

    const bundle: DeliveryDocumentBundle = {
      projectId: project.id,
      documentationMarkdown,
      deliverySummaryMarkdown,
      handoverDocumentMarkdown,
      generatedAt,
      source: 'compiled-project-data',
    };

    saveBundle(bundle);
    StorageService.addAgentLog({
      agentId: 'manager',
      projectId: project.id,
      projectTitle: project.title,
      level: 'info',
      message: `Compiled project documentation, client delivery summary, and handover document for "${project.title}".`,
    });
    return bundle;
  },

  /**
   * Optional AI-enhanced synthesis via Gemini Interactions API.
   * Propagates explicit error if GEMINI_API_KEY is missing or API fails.
   */
  async generateWithGeminiAI(
    project: SoftwareProject,
    readiness: DeliveryReadinessResult
  ): Promise<DeliveryDocumentBundle> {
    const res = await fetch('/api/delivery/generate-docs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        project,
        readiness: {
          readyForDelivery: readiness.readyForDelivery,
          completionPercentage: readiness.completionPercentage,
          completedTasksCount: readiness.completedTasksCount,
          totalTasksCount: readiness.totalTasksCount,
          frontendDeliverables: readiness.frontendDeliverables.map((f) => ({
            filePath: f.filePath,
            linesOfCode: f.linesOfCode,
            description: f.description,
          })),
          backendDeliverables: readiness.backendDeliverables.map((f) => ({
            filePath: f.filePath,
            linesOfCode: f.linesOfCode,
            description: f.description,
          })),
          latestTestReport: readiness.latestTestReport,
          unresolvedIssues: readiness.unresolvedIssues,
        },
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      throw new Error(data.error || `Gemini documentation request failed (${res.status}).`);
    }

    const bundle: DeliveryDocumentBundle = {
      projectId: project.id,
      documentationMarkdown: data.documentationMarkdown,
      deliverySummaryMarkdown: data.deliverySummaryMarkdown,
      handoverDocumentMarkdown: data.handoverDocumentMarkdown,
      generatedAt: nowIso(),
      source: 'gemini-ai',
    };

    saveBundle(bundle);
    StorageService.addAgentLog({
      agentId: 'manager',
      projectId: project.id,
      projectTitle: project.title,
      level: 'success',
      message: `Generated AI-authored project documentation, delivery summary, and handover document.`,
      executionDurationMs: data.durationMs,
    });
    return bundle;
  },

  /**
   * Packages actual deliverables + reports + generated documentation/handover docs into a real ZIP.
   */
  async exportCompletedProjectZip(
    project: SoftwareProject,
    readiness: DeliveryReadinessResult,
    bundle: DeliveryDocumentBundle | null
  ): Promise<{ fileName: string; fileCount: number; zipSizeBytes: number }> {
    const zip = new JSZip();
    const rootName = slugify(project.title);
    const root = zip.folder(rootName);
    if (!root) throw new Error('Could not initialize ZIP folder.');

    const workspace = ProjectFileManagerService.getWorkspace(project.id);
    const addedPaths = new Set<string>();
    let fileCount = 0;

    // 1. Include managed workspace files if collected, plus raw generated deliverables not yet in workspace
    workspace.files.forEach((mf) => {
      root.file(mf.normalizedPath, mf.content);
      addedPaths.add(mf.normalizedPath);
      fileCount++;
    });

    [...readiness.frontendDeliverables, ...readiness.backendDeliverables, ...readiness.testDeliverables].forEach(
      (gf) => {
        const clean = gf.filePath.replace(/^\/+/, '');
        if (!Array.from(addedPaths).some((p) => p.endsWith(clean) || p === clean)) {
          const prefix =
            gf.agentId === 'frontend'
              ? `frontend/${clean}`
              : gf.language === 'sql' || gf.fileType === 'schema'
              ? `database/${gf.fileName}`
              : gf.agentId === 'testing'
              ? `tests/${gf.fileName}`
              : `backend/${clean}`;
          root.file(prefix, gf.content);
          addedPaths.add(prefix);
          fileCount++;
        }
      }
    );

    if (fileCount === 0) {
      throw new Error('No generated deliverables exist to export as ZIP.');
    }

    // 2. Include delivery documentation bundle if generated
    if (bundle) {
      if (!addedPaths.has('README.md')) {
        root.file('README.md', bundle.documentationMarkdown);
        fileCount++;
      } else {
        root.file('docs/PROJECT_DOCUMENTATION.md', bundle.documentationMarkdown);
        fileCount++;
      }
      root.file('docs/CLIENT_DELIVERY_SUMMARY.md', bundle.deliverySummaryMarkdown);
      root.file('docs/PROJECT_HANDOVER.md', bundle.handoverDocumentMarkdown);
      fileCount += 2;
    }

    // 3. Include actual QA test reports if present
    if (readiness.allTestReports.length > 0) {
      root.file('build-reports/qa-test-reports.json', JSON.stringify(readiness.allTestReports, null, 2));
      fileCount++;
    }

    const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
    const versionTag = workspace.versions[0]?.versionTag || 'release';
    const zipSuffix = readiness.readyForDelivery ? 'delivery' : 'unverified-draft';
    const zipFileName = `${rootName}-${versionTag}-${zipSuffix}.zip`;

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = zipFileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    StorageService.addAgentLog({
      agentId: 'manager',
      projectId: project.id,
      projectTitle: project.title,
      level: readiness.readyForDelivery ? 'success' : 'info',
      message: `Exported ${readiness.readyForDelivery ? 'verified delivery' : 'unverified draft'} ZIP "${zipFileName}" (${fileCount} files, ${(blob.size / 1024).toFixed(1)} KB).`,
    });

    return {
      fileName: zipFileName,
      fileCount,
      zipSizeBytes: blob.size,
    };
  },

  /**
   * Records explicit manual client delivery approval.
   * Refuses approval unless deliverables exist and required tests actually passed.
   */
  approveAndRecordDelivery(
    project: SoftwareProject,
    params: {
      approvedBy: string;
      approvalNotes: string;
      readiness: DeliveryReadinessResult;
      bundle: DeliveryDocumentBundle;
      zipFileName?: string;
    }
  ): DeliveryRecord {
    if (!params.readiness.readyForDelivery) {
      throw new Error(
        `Cannot approve delivery: ${params.readiness.blockingReasons.join(' ')}`
      );
    }
    if (!params.approvedBy.trim()) {
      throw new Error('Client approver name is required for manual sign-off.');
    }

    const workspace = ProjectFileManagerService.getWorkspace(project.id);
    const versionTag = workspace.versions[0]?.versionTag || 'v1.0.0';
    const latestReport = params.readiness.latestTestReport!;

    const record: DeliveryRecord = {
      id: `dlv-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      projectId: project.id,
      projectTitle: project.title,
      clientName: project.clientName,
      clientCompany: project.clientCompany,
      approvedBy: params.approvedBy.trim(),
      approvalNotes: params.approvalNotes.trim() || 'Client accepted verified deliverables and handover documentation.',
      versionTag,
      deliverablesCount:
        params.readiness.frontendDeliverables.length +
        params.readiness.backendDeliverables.length +
        params.readiness.testDeliverables.length,
      frontendCount: params.readiness.frontendDeliverables.length,
      backendCount: params.readiness.backendDeliverables.length,
      testReportId: latestReport.id,
      testPassSummary: `${latestReport.passedCount}/${latestReport.totalTests} tests passed`,
      securityScore: latestReport.securityScore,
      zipFileName: params.zipFileName,
      documentationMarkdown: params.bundle.documentationMarkdown,
      deliverySummaryMarkdown: params.bundle.deliverySummaryMarkdown,
      handoverDocumentMarkdown: params.bundle.handoverDocumentMarkdown,
      deliveredAt: nowIso(),
      status: 'approved_delivered',
    };

    const all = loadHistory();
    saveHistory([record, ...all]);

    StorageService.updateWorkflowStage(project.id, 'client_delivery');
    StorageService.addAgentLog({
      agentId: 'manager',
      projectId: project.id,
      projectTitle: project.title,
      level: 'success',
      message: `Manual client delivery APPROVED by ${record.approvedBy} (${versionTag}, ${record.testPassSummary}). Recorded in delivery history.`,
    });

    return record;
  },

  getDeliveryHistory(projectId?: string): DeliveryRecord[] {
    const all = loadHistory();
    if (!projectId) return all;
    return all.filter((r) => r.projectId === projectId);
  },
};
