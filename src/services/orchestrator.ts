import {
  GeneratedFile,
  OrchestrationApprovalGate,
  OrchestrationLogEntry,
  OrchestrationRun,
  OrchestrationStepNumber,
  OrchestrationTestIssue,
  SoftwareProject,
  SoftwareTask,
  TestExecutionReport,
} from '../types';
import { StorageService } from './storage';

const ORCHESTRATION_STORAGE_KEY = 'nexora_orchestration_runs';

export const ORCHESTRATION_STEPS: Array<{
  step: OrchestrationStepNumber;
  title: string;
  shortTitle: string;
  agent: 'client' | 'manager' | 'frontend' | 'backend' | 'testing';
  description: string;
}> = [
  {
    step: 1,
    title: 'Receive Client Project',
    shortTitle: 'Intake',
    agent: 'client',
    description: 'Snapshot client requirements, constraints, timeline, and budget scope.',
  },
  {
    step: 2,
    title: 'Manager Analysis & Task Plan',
    shortTitle: 'Analyze & Plan',
    agent: 'manager',
    description: 'Analyze requirements across architecture layers and build dependency-tracked tasks.',
  },
  {
    step: 3,
    title: 'Assign Tasks to Dev Agents',
    shortTitle: 'Dispatch',
    agent: 'manager',
    description: 'Dispatch approved tasks to Frontend Agent and Backend Agent queues.',
  },
  {
    step: 4,
    title: 'Execute Independent Dev Tasks',
    shortTitle: 'FE + BE Build',
    agent: 'frontend',
    description: 'Run unblocked Frontend and Backend waves concurrently and collect code artifacts.',
  },
  {
    step: 5,
    title: 'Manager Output Review',
    shortTitle: 'Review',
    agent: 'manager',
    description: 'Review Frontend and Backend outputs together for contract & spec alignment.',
  },
  {
    step: 6,
    title: 'Testing Agent QA Suite',
    shortTitle: 'QA Test',
    agent: 'testing',
    description: 'Run static code verification and Gemini QA assertions across all artifacts.',
  },
  {
    step: 7,
    title: 'Route Failures to Responsible Agent',
    shortTitle: 'Targeted Fixes',
    agent: 'backend',
    description: 'Send failed checks back to Frontend or Backend Agent (bounded by loop cap).',
  },
  {
    step: 8,
    title: 'Re-Run QA Verification',
    shortTitle: 'Retest',
    agent: 'testing',
    description: 'Re-execute Testing Agent checks after remediation patches.',
  },
  {
    step: 9,
    title: 'Prepare Final Delivery Report',
    shortTitle: 'Delivery Report',
    agent: 'manager',
    description: 'Compile executive summary, QA certification, and deployment checklist.',
  },
];

function nowIso(): string {
  return new Date().toISOString();
}

function makeLog(
  step: OrchestrationStepNumber,
  agent: OrchestrationLogEntry['agent'],
  level: OrchestrationLogEntry['level'],
  message: string,
  extra?: { durationMs?: number; attempt?: number }
): OrchestrationLogEntry {
  return {
    id: `olog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: nowIso(),
    step,
    agent,
    level,
    message,
    durationMs: extra?.durationMs,
    attempt: extra?.attempt,
  };
}

function saveRuns(runs: OrchestrationRun[]): void {
  localStorage.setItem(ORCHESTRATION_STORAGE_KEY, JSON.stringify(runs));
  window.dispatchEvent(new Event('nexora-orchestration-updated'));
}

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) {
    throw new Error(data.error || `Request failed with HTTP ${response.status}`);
  }
  return data as T;
}

function areDependenciesMet(task: SoftwareTask, allTasks: SoftwareTask[]): boolean {
  const deps = task.dependencies || [];
  if (deps.length === 0) return true;
  return deps.every((depId) => {
    const depTask = allTasks.find((t) => t.id === depId);
    // If referenced dependency ID isn't in this list, treat as satisfied rather than deadlocking
    return !depTask || depTask.status === 'completed';
  });
}

async function syncProjectWorkspace(projectId: string, generateMissingConfigs = true): Promise<void> {
  try {
    const { ProjectFileManagerService } = await import('./projectFileManager');
    ProjectFileManagerService.syncAfterAgentExecution(projectId, generateMissingConfigs);
  } catch (err) {
    console.warn('[Orchestrator] Workspace sync warning:', err);
  }
}

export const OrchestrationService = {
  getRuns(): OrchestrationRun[] {
    try {
      const raw = localStorage.getItem(ORCHESTRATION_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as OrchestrationRun[]) : [];
    } catch {
      return [];
    }
  },

  getLatestRunForProject(projectId: string): OrchestrationRun | null {
    const runs = this.getRuns().filter((r) => r.projectId === projectId);
    if (runs.length === 0) return null;
    return runs.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  },

  getRunById(runId: string): OrchestrationRun | null {
    return this.getRuns().find((r) => r.id === runId) || null;
  },

  upsertRun(run: OrchestrationRun): OrchestrationRun {
    const updated = { ...run, updatedAt: nowIso() };
    const all = this.getRuns().filter((r) => r.id !== run.id);
    saveRuns([updated, ...all.slice(0, 24)]);
    return updated;
  },

  deleteRun(runId: string): void {
    const remaining = this.getRuns().filter((r) => r.id !== runId);
    saveRuns(remaining);
  },

  createRun(
    project: SoftwareProject,
    options?: {
      supervisedMode?: boolean;
      maxRetries?: number;
      maxFixCycles?: number;
    }
  ): OrchestrationRun {
    const run: OrchestrationRun = {
      id: `run-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      projectId: project.id,
      projectTitle: project.title,
      status: 'idle',
      currentStep: 1,
      completedSteps: [],
      supervisedMode: options?.supervisedMode ?? true,
      pendingApprovalGate: null,
      retryCount: 0,
      maxRetries: options?.maxRetries ?? 3,
      fixCycleCount: 0,
      maxFixCycles: options?.maxFixCycles ?? 2,
      lastError: null,
      activeStepLabel: 'Ready to begin Step 1: Receive Client Project',
      projectContext: {
        projectId: project.id,
        title: project.title,
        clientName: project.clientName,
        clientCompany: project.clientCompany,
        category: project.category,
        description: project.description,
        requirements: project.requirements || [],
        targetTimeline: project.targetTimeline,
        budgetTier: project.budgetTier,
      },
      managerAnalysis: null,
      tasks: [],
      frontendOutputs: [],
      backendOutputs: [],
      managerReview: null,
      latestTestReport: null,
      flaggedIssues: [],
      deliveryReport: null,
      logs: [
        makeLog(
          1,
          'orchestrator',
          'info',
          `Initialized orchestration pipeline for "${project.title}" (Supervised Mode: ${options?.supervisedMode ?? true ? 'ON' : 'OFF'}, Max Fix Cycles: ${options?.maxFixCycles ?? 2}).`
        ),
      ],
      startedAt: nowIso(),
      updatedAt: nowIso(),
    };

    return this.upsertRun(run);
  },

  updateSettings(
    runId: string,
    patch: { supervisedMode?: boolean; maxRetries?: number; maxFixCycles?: number }
  ): OrchestrationRun | null {
    const run = this.getRunById(runId);
    if (!run) return null;
    return this.upsertRun({
      ...run,
      supervisedMode: patch.supervisedMode ?? run.supervisedMode,
      maxRetries: patch.maxRetries ?? run.maxRetries,
      maxFixCycles: patch.maxFixCycles ?? run.maxFixCycles,
    });
  },

  cancelRun(runId: string): OrchestrationRun | null {
    const run = this.getRunById(runId);
    if (!run) return null;
    return this.upsertRun({
      ...run,
      status: 'cancelled',
      pendingApprovalGate: null,
      activeStepLabel: 'Run cancelled by operator.',
      logs: [
        ...run.logs,
        makeLog(run.currentStep, 'user', 'warn', 'Orchestration run cancelled by operator.'),
      ],
    });
  },

  async executeSingleStep(
    runId: string,
    options?: {
      bypassGate?: OrchestrationApprovalGate;
      revisionNotes?: string;
      onUpdate?: (run: OrchestrationRun) => void;
    }
  ): Promise<OrchestrationRun> {
    let run = this.getRunById(runId);
    if (!run) throw new Error('Orchestration run not found.');

    const emit = (next: OrchestrationRun) => {
      run = this.upsertRun(next);
      options?.onUpdate?.(run);
      return run;
    };

    if (run.status === 'completed' || run.status === 'cancelled' || run.status === 'halted_loop_limit') {
      return run;
    }

    if (run.status === 'awaiting_approval' && run.pendingApprovalGate && options?.bypassGate !== run.pendingApprovalGate) {
      return run;
    }

    run = emit({
      ...run,
      status: 'running',
      lastError: null,
      pendingApprovalGate: null,
    });

    try {
      switch (run.currentStep) {
        // -------------------------------------------------------------
        // STEP 1: Receive Client Project
        // -------------------------------------------------------------
        case 1: {
          const started = Date.now();
          StorageService.updateWorkflowStage(run.projectId, 'client_input');
          StorageService.addAgentLog({
            agentId: 'manager',
            projectId: run.projectId,
            projectTitle: run.projectTitle,
            level: 'info',
            message: `Orchestrator received client project "${run.projectTitle}" (${run.projectContext.requirements.length} requirements).`,
          });

          run = emit({
            ...run,
            completedSteps: Array.from(new Set([...run.completedSteps, 1 as const])),
            currentStep: 2,
            activeStepLabel: 'Step 2: Manager Agent analyzing requirements and planning tasks...',
            logs: [
              ...run.logs,
              makeLog(
                1,
                'manager',
                'success',
                `Received client brief for "${run.projectTitle}" (${run.projectContext.requirements.length} core requirements).`,
                { durationMs: Date.now() - started }
              ),
            ],
          });
          return run;
        }

        // -------------------------------------------------------------
        // STEP 2: Manager Agent Analyzes Requirements & Creates Tasks
        // -------------------------------------------------------------
        case 2: {
          run = emit({
            ...run,
            activeStepLabel: 'Step 2: Calling Manager Agent for requirement analysis & task graph...',
          });

          StorageService.updateWorkflowStage(run.projectId, 'manager_analysis');

          const res = await postJson<{
            analysis: NonNullable<OrchestrationRun['managerAnalysis']>;
            tasks: SoftwareTask[];
            attempts: number;
            durationMs: number;
          }>('/api/orchestration/step2-analyze', {
            projectContext: run.projectContext,
            revisionNotes: options?.revisionNotes,
          });

          StorageService.saveManagerAnalysis(run.projectId, res.analysis);
          StorageService.setProjectTasks(run.projectId, res.tasks);
          StorageService.updateSoftwareProject(run.projectId, {
            architecturePlan: {
              overview: res.analysis.businessObjective || run.projectContext.description,
              techStack: (res.analysis.techRecommendations || []).map(
                (r) => `${r.category}: ${r.recommendation}`
              ),
              frontendSpecs: res.analysis.frontendRequirements || '',
              backendSpecs: `${res.analysis.backendRequirements || ''} ${res.analysis.databaseRequirements || ''}`.trim(),
              testingStrategy: res.analysis.securityRequirements || 'Automated static verification & QA evaluation',
              milestones: [
                'Manager Requirements & Architecture Analysis',
                'Database Schema & Backend API Development',
                'Frontend UI Component Integration',
                'Automated Testing & Delivery Verification',
              ],
            },
          });

          const needsApproval = run.supervisedMode;
          run = emit({
            ...run,
            managerAnalysis: res.analysis,
            tasks: res.tasks,
            completedSteps: Array.from(new Set([...run.completedSteps, 2 as const])),
            currentStep: 3,
            status: needsApproval ? 'awaiting_approval' : 'running',
            pendingApprovalGate: needsApproval ? 'after_manager_plan' : null,
            activeStepLabel: needsApproval
              ? 'Approval Required: Review Manager PRD & task dependencies before dispatching'
              : 'Step 3: Dispatching tasks to Frontend & Backend Agents...',
            logs: [
              ...run.logs,
              makeLog(
                2,
                'manager',
                'success',
                `Manager Agent analyzed "${run.projectTitle}" and decomposed ${res.tasks.length} dependency-tracked tasks.`,
                { durationMs: res.durationMs, attempt: res.attempts }
              ),
              ...(needsApproval
                ? [
                    makeLog(
                      2,
                      'orchestrator',
                      'warn',
                      'Paused at approval gate: waiting for user sign-off on Manager PRD & task assignments.'
                    ),
                  ]
                : []),
            ],
          });
          return run;
        }

        // -------------------------------------------------------------
        // STEP 3: Frontend Agent & Backend Agent Receive Their Tasks
        // -------------------------------------------------------------
        case 3: {
          StorageService.updateProjectPlanApproval(
            run.projectId,
            'approved',
            'NEXORA Orchestrator Operator',
            'Approved via Multi-Agent Orchestration pipeline'
          );
          StorageService.updateWorkflowStage(run.projectId, 'development');

          const assignedTasks = run.tasks.map((t) => ({
            ...t,
            status: areDependenciesMet(t, run!.tasks) ? ('todo' as const) : ('pending_approval' as const),
          }));

          const feCount = assignedTasks.filter((t) => t.assignedAgent === 'frontend').length;
          const beCount = assignedTasks.filter((t) => t.assignedAgent === 'backend').length;
          const qaCount = assignedTasks.filter((t) => t.assignedAgent === 'testing').length;

          run = emit({
            ...run,
            tasks: assignedTasks,
            completedSteps: Array.from(new Set([...run.completedSteps, 3 as const])),
            currentStep: 4,
            activeStepLabel: 'Step 4: Executing independent Frontend & Backend development waves...',
            logs: [
              ...run.logs,
              makeLog(
                3,
                'manager',
                'info',
                `Dispatched ${feCount} Frontend task(s), ${beCount} Backend task(s), and queued ${qaCount} QA task(s).`
              ),
            ],
          });
          return run;
        }

        // -------------------------------------------------------------
        // STEP 4: Execute Independent Development Tasks & Collect Outputs
        // -------------------------------------------------------------
        case 4: {
          let workingTasks = [...run.tasks];
          let feOutputs = [...run.frontendOutputs];
          let beOutputs = [...run.backendOutputs];
          let wave = 0;

          while (true) {
            const devTasksRemaining = workingTasks.filter(
              (t) =>
                (t.assignedAgent === 'frontend' || t.assignedAgent === 'backend') &&
                t.status !== 'completed'
            );
            if (devTasksRemaining.length === 0) break;

            const readyWave = devTasksRemaining.filter((t) => areDependenciesMet(t, workingTasks));
            if (readyWave.length === 0) {
              throw new Error(
                'Task dependency deadlock detected: remaining development tasks have unsatisfied or cyclic dependencies.'
              );
            }

            wave++;
            workingTasks = workingTasks.map((t) =>
              readyWave.some((r) => r.id === t.id) ? { ...t, status: 'in_progress' as const } : t
            );
            readyWave.forEach((rt) => {
              StorageService.updateSoftwareTask(rt.id, { status: 'in_progress' });
            });

            run = emit({
              ...run,
              tasks: workingTasks,
              activeStepLabel: `Step 4 (Wave ${wave}): Executing ${readyWave.length} independent task(s)...`,
              logs: [
                ...run.logs,
                makeLog(
                  4,
                  'orchestrator',
                  'info',
                  `Wave ${wave}: Executing ${readyWave.map((r) => `${r.id} (${r.assignedAgent})`).join(', ')}`
                ),
              ],
            });

            const waveResults = await Promise.all(
              readyWave.map(async (task) => {
                const endpoint =
                  task.assignedAgent === 'frontend'
                    ? '/api/orchestration/step4-frontend'
                    : '/api/orchestration/step4-backend';

                try {
                  const res = await postJson<{
                    artifact: Omit<GeneratedFile, 'id' | 'projectId' | 'agentId' | 'createdAt'>;
                    summary: string;
                    attempts: number;
                    durationMs: number;
                  }>(endpoint, {
                    projectContext: run!.projectContext,
                    managerAnalysis: run!.managerAnalysis,
                    task,
                    existingFiles: [...feOutputs, ...beOutputs],
                  });

                  const savedFile = StorageService.addGeneratedFile({
                    ...res.artifact,
                    projectId: run!.projectId,
                    agentId: task.assignedAgent,
                  });

                  StorageService.updateSoftwareTask(task.id, {
                    status: 'completed',
                    outputSummary: res.summary,
                    codeSnippet: res.artifact.content.slice(0, 600),
                  });

                  return { task, savedFile, summary: res.summary, durationMs: res.durationMs, attempts: res.attempts };
                } catch (taskErr: any) {
                  StorageService.updateSoftwareTask(task.id, {
                    status: 'failed',
                    outputSummary: taskErr?.message || 'Task execution failed',
                  });
                  throw taskErr;
                }
              })
            );

            const waveLogs: OrchestrationLogEntry[] = [];
            waveResults.forEach(({ task, savedFile, summary, durationMs, attempts }) => {
              if (task.assignedAgent === 'frontend') {
                feOutputs = [savedFile, ...feOutputs.filter((f) => f.filePath !== savedFile.filePath)];
              } else {
                beOutputs = [savedFile, ...beOutputs.filter((f) => f.filePath !== savedFile.filePath)];
              }
              workingTasks = workingTasks.map((t) =>
                t.id === task.id
                  ? { ...t, status: 'completed' as const, outputSummary: summary, completedAt: nowIso() }
                  : t
              );
              waveLogs.push(
                makeLog(
                  4,
                  task.assignedAgent,
                  'success',
                  `Completed ${task.id} → ${savedFile.filePath} (${savedFile.linesOfCode} LOC).`,
                  { durationMs, attempt: attempts }
                )
              );
            });

            run = emit({
              ...run,
              tasks: workingTasks,
              frontendOutputs: feOutputs,
              backendOutputs: beOutputs,
              logs: [...run.logs, ...waveLogs],
            });
          }

          await syncProjectWorkspace(run.projectId, true);

          run = emit({
            ...run,
            completedSteps: Array.from(new Set([...run.completedSteps, 4 as const])),
            currentStep: 5,
            activeStepLabel: 'Step 5: Manager Agent reviewing collected Frontend & Backend outputs...',
          });
          return run;
        }

        // -------------------------------------------------------------
        // STEP 5: Manager Agent Reviews Both Outputs
        // -------------------------------------------------------------
        case 5: {
          run = emit({
            ...run,
            activeStepLabel: 'Step 5: Manager Agent verifying FE + BE integration contracts...',
          });

          const res = await postJson<{
            review: NonNullable<OrchestrationRun['managerReview']>;
            attempts: number;
            durationMs: number;
          }>('/api/orchestration/step5-review', {
            projectContext: run.projectContext,
            managerAnalysis: run.managerAnalysis,
            frontendOutputs: run.frontendOutputs,
            backendOutputs: run.backendOutputs,
          });

          StorageService.addAgentLog({
            agentId: 'manager',
            projectId: run.projectId,
            projectTitle: run.projectTitle,
            level: res.review.approved ? 'success' : 'warn',
            message: `Manager Review Score: ${res.review.qualityScore}/100. ${res.review.integrationIssues.length} integration note(s) flagged.`,
            executionDurationMs: res.durationMs,
          });

          run = emit({
            ...run,
            managerReview: res.review,
            completedSteps: Array.from(new Set([...run.completedSteps, 5 as const])),
            currentStep: 6,
            activeStepLabel: 'Step 6: Testing Agent executing QA & security checks...',
            logs: [
              ...run.logs,
              makeLog(
                5,
                'manager',
                res.review.approved ? 'success' : 'warn',
                `Manager reviewed ${run.frontendOutputs.length} FE + ${run.backendOutputs.length} BE artifact(s) (Score: ${res.review.qualityScore}/100, Integration notes: ${res.review.integrationIssues.length}).`,
                { durationMs: res.durationMs, attempt: res.attempts }
              ),
            ],
          });
          return run;
        }

        // -------------------------------------------------------------
        // STEP 6: Testing Agent Receives Code and Runs Available Tests
        // -------------------------------------------------------------
        case 6: {
          StorageService.updateWorkflowStage(run.projectId, 'testing');
          const startedQaTasks = run.tasks.map((t) => {
            if (t.assignedAgent === 'testing') {
              StorageService.updateSoftwareTask(t.id, { status: 'in_progress' });
              return { ...t, status: 'in_progress' as const };
            }
            return t;
          });

          run = emit({
            ...run,
            tasks: startedQaTasks,
            activeStepLabel: 'Step 6: Running static verification & Testing Agent QA assertions...',
          });

          const res = await postJson<{
            report: TestExecutionReport;
            flaggedIssues: OrchestrationTestIssue[];
            attempts: number;
            durationMs: number;
          }>('/api/orchestration/step6-test', {
            projectContext: run.projectContext,
            frontendOutputs: run.frontendOutputs,
            backendOutputs: run.backendOutputs,
            fixCycleCount: run.fixCycleCount,
            previousIssues: run.flaggedIssues,
          });

          const savedReport = StorageService.addTestReport({
            ...res.report,
          });

          if (res.report.generatedTestFile?.content) {
            StorageService.addGeneratedFile({
              projectId: run.projectId,
              agentId: 'testing',
              fileName: res.report.generatedTestFile.fileName,
              filePath: res.report.generatedTestFile.filePath,
              fileType: 'test',
              language: 'typescript',
              content: res.report.generatedTestFile.content,
              description: `Automated Vitest verification suite (${savedReport.passedCount}/${savedReport.totalTests} passed).`,
              linesOfCode: res.report.generatedTestFile.content.split('\n').length,
              sizeBytes: new Blob([res.report.generatedTestFile.content]).size,
            });
          }

          await syncProjectWorkspace(run.projectId, true);

          const passed = savedReport.status === 'passed' && res.flaggedIssues.length === 0;
          const updatedQaTasks = run.tasks.map((t) => {
            if (t.assignedAgent === 'testing') {
              const nextStatus = passed ? ('completed' as const) : ('failed' as const);
              StorageService.updateSoftwareTask(t.id, {
                status: nextStatus,
                outputSummary: savedReport.summary,
              });
              return {
                ...t,
                status: nextStatus,
                outputSummary: savedReport.summary,
                completedAt: passed ? nowIso() : undefined,
              };
            }
            return t;
          });

          if (passed) {
            const needsFinalGate = run.supervisedMode;
            run = emit({
              ...run,
              tasks: updatedQaTasks,
              latestTestReport: savedReport,
              flaggedIssues: [],
              completedSteps: Array.from(new Set([...run.completedSteps, 6 as const])),
              currentStep: 9,
              status: needsFinalGate ? 'awaiting_approval' : 'running',
              pendingApprovalGate: needsFinalGate ? 'before_final_delivery' : null,
              activeStepLabel: needsFinalGate
                ? 'Approval Required: QA passed cleanly. Approve Final Delivery Report generation.'
                : 'Step 9: Preparing Manager Final Delivery Report...',
              logs: [
                ...run.logs,
                makeLog(
                  6,
                  'testing',
                  'success',
                  `QA Passed: ${savedReport.passedCount}/${savedReport.totalTests} tests passed (Security: ${savedReport.securityScore}/100). Advancing to Step 9.`,
                  { durationMs: res.durationMs, attempt: res.attempts }
                ),
              ],
            });
          } else {
            const needsFixGate = run.supervisedMode;
            run = emit({
              ...run,
              tasks: updatedQaTasks,
              latestTestReport: savedReport,
              flaggedIssues: res.flaggedIssues,
              completedSteps: Array.from(new Set([...run.completedSteps, 6 as const])),
              currentStep: 7,
              status: needsFixGate ? 'awaiting_approval' : 'running',
              pendingApprovalGate: needsFixGate ? 'before_fix_dispatch' : null,
              activeStepLabel: needsFixGate
                ? `Approval Required: ${res.flaggedIssues.length} QA issue(s) found. Approve routing fixes back to dev agents.`
                : `Step 7: Routing ${res.flaggedIssues.length} issue(s) back to responsible dev agents...`,
              logs: [
                ...run.logs,
                makeLog(
                  6,
                  'testing',
                  'warn',
                  `QA Failed (${savedReport.failedCount} failed check(s), ${res.flaggedIssues.length} issue(s) assigned). Routing to Step 7.`,
                  { durationMs: res.durationMs, attempt: res.attempts }
                ),
              ],
            });
          }
          return run;
        }

        // -------------------------------------------------------------
        // STEP 7: Send Relevant Issues Back to Responsible Dev Agent
        // (Enforces strict maxFixCycles cap to prevent infinite loops)
        // -------------------------------------------------------------
        case 7: {
          if (run.fixCycleCount >= run.maxFixCycles) {
            run = emit({
              ...run,
              status: 'halted_loop_limit',
              activeStepLabel: `Loop Guard Halted: Reached max fix cycle cap (${run.fixCycleCount}/${run.maxFixCycles}).`,
              logs: [
                ...run.logs,
                makeLog(
                  7,
                  'orchestrator',
                  'error',
                  `Infinite loop guard triggered: ${run.fixCycleCount} remediation cycles reached cap (${run.maxFixCycles}). Escalated for manual review.`
                ),
              ],
            });
            return run;
          }

          StorageService.updateWorkflowStage(run.projectId, 'fix_issues');
          const nextCycle = run.fixCycleCount + 1;

          const openIssues = run.flaggedIssues.filter((i) => !i.resolved);
          const feIssues = openIssues.filter((i) => i.responsibleAgent === 'frontend');
          const beIssues = openIssues.filter((i) => i.responsibleAgent === 'backend');

          run = emit({
            ...run,
            fixCycleCount: nextCycle,
            activeStepLabel: `Step 7 (Fix Cycle ${nextCycle}/${run.maxFixCycles}): Repairing ${feIssues.length} FE + ${beIssues.length} BE issue(s)...`,
            logs: [
              ...run.logs,
              makeLog(
                7,
                'orchestrator',
                'info',
                `Fix Cycle ${nextCycle}/${run.maxFixCycles}: Routing ${feIssues.length} issue(s) to Frontend Agent and ${beIssues.length} issue(s) to Backend Agent.`
              ),
            ],
          });

          let feOutputs = [...run.frontendOutputs];
          let beOutputs = [...run.backendOutputs];
          const fixLogs: OrchestrationLogEntry[] = [];

          const fixJobs: Array<Promise<void>> = [];

          if (feIssues.length > 0) {
            fixJobs.push(
              (async () => {
                const res = await postJson<{
                  artifact: Omit<GeneratedFile, 'id' | 'projectId' | 'agentId' | 'createdAt'>;
                  summary: string;
                  attempts: number;
                  durationMs: number;
                }>('/api/orchestration/step4-frontend', {
                  projectContext: run!.projectContext,
                  managerAnalysis: run!.managerAnalysis,
                  task: {
                    id: `FIX-FE-C${nextCycle}`,
                    title: `QA Remediation Cycle ${nextCycle}`,
                    description: feIssues.map((i) => `${i.targetFile}: ${i.description} (${i.suggestedFix})`).join(' | '),
                  },
                  existingFiles: [...feOutputs, ...beOutputs],
                  fixIssues: feIssues,
                });

                const saved = StorageService.addGeneratedFile({
                  ...res.artifact,
                  projectId: run!.projectId,
                  agentId: 'frontend',
                });
                feOutputs = [saved, ...feOutputs.filter((f) => f.filePath !== saved.filePath)];
                fixLogs.push(
                  makeLog(
                    7,
                    'frontend',
                    'success',
                    `Frontend Agent patched ${saved.filePath} for ${feIssues.length} issue(s).`,
                    { durationMs: res.durationMs, attempt: res.attempts }
                  )
                );
              })()
            );
          }

          if (beIssues.length > 0) {
            fixJobs.push(
              (async () => {
                const res = await postJson<{
                  artifact: Omit<GeneratedFile, 'id' | 'projectId' | 'agentId' | 'createdAt'>;
                  summary: string;
                  attempts: number;
                  durationMs: number;
                }>('/api/orchestration/step4-backend', {
                  projectContext: run!.projectContext,
                  managerAnalysis: run!.managerAnalysis,
                  task: {
                    id: `FIX-BE-C${nextCycle}`,
                    title: `QA Remediation Cycle ${nextCycle}`,
                    description: beIssues.map((i) => `${i.targetFile}: ${i.description} (${i.suggestedFix})`).join(' | '),
                  },
                  existingFiles: [...feOutputs, ...beOutputs],
                  fixIssues: beIssues,
                });

                const saved = StorageService.addGeneratedFile({
                  ...res.artifact,
                  projectId: run!.projectId,
                  agentId: 'backend',
                });
                beOutputs = [saved, ...beOutputs.filter((f) => f.filePath !== saved.filePath)];
                fixLogs.push(
                  makeLog(
                    7,
                    'backend',
                    'success',
                    `Backend Agent patched ${saved.filePath} for ${beIssues.length} issue(s).`,
                    { durationMs: res.durationMs, attempt: res.attempts }
                  )
                );
              })()
            );
          }

          await Promise.all(fixJobs);
          await syncProjectWorkspace(run.projectId, true);

          run = emit({
            ...run,
            frontendOutputs: feOutputs,
            backendOutputs: beOutputs,
            flaggedIssues: run.flaggedIssues.map((i) => ({ ...i, resolved: true })),
            completedSteps: Array.from(new Set([...run.completedSteps, 7 as const])),
            currentStep: 8,
            activeStepLabel: 'Step 8: Re-running Testing Agent verification suite after fixes...',
            logs: [...run.logs, ...fixLogs],
          });
          return run;
        }

        // -------------------------------------------------------------
        // STEP 8: Run Tests Again After Corrections
        // -------------------------------------------------------------
        case 8: {
          StorageService.updateWorkflowStage(run.projectId, 'testing');
          run = emit({
            ...run,
            activeStepLabel: 'Step 8: Testing Agent re-evaluating repaired codebase...',
          });

          const res = await postJson<{
            report: TestExecutionReport;
            flaggedIssues: OrchestrationTestIssue[];
            attempts: number;
            durationMs: number;
          }>('/api/orchestration/step6-test', {
            projectContext: run.projectContext,
            frontendOutputs: run.frontendOutputs,
            backendOutputs: run.backendOutputs,
            fixCycleCount: run.fixCycleCount,
            previousIssues: run.flaggedIssues,
          });

          const savedReport = StorageService.addTestReport({
            ...res.report,
          });

          if (res.report.generatedTestFile?.content) {
            StorageService.addGeneratedFile({
              projectId: run.projectId,
              agentId: 'testing',
              fileName: res.report.generatedTestFile.fileName,
              filePath: res.report.generatedTestFile.filePath,
              fileType: 'test',
              language: 'typescript',
              content: res.report.generatedTestFile.content,
              description: `Automated Vitest verification suite (Retest #${run.fixCycleCount}: ${savedReport.passedCount}/${savedReport.totalTests} passed).`,
              linesOfCode: res.report.generatedTestFile.content.split('\n').length,
              sizeBytes: new Blob([res.report.generatedTestFile.content]).size,
            });
          }

          await syncProjectWorkspace(run.projectId, true);

          const passed = savedReport.status === 'passed' && res.flaggedIssues.length === 0;
          const updatedQaTasks = run.tasks.map((t) => {
            if (t.assignedAgent === 'testing') {
              const nextStatus = passed ? ('completed' as const) : ('failed' as const);
              StorageService.updateSoftwareTask(t.id, {
                status: nextStatus,
                outputSummary: savedReport.summary,
              });
              return {
                ...t,
                status: nextStatus,
                outputSummary: savedReport.summary,
                completedAt: passed ? nowIso() : undefined,
              };
            }
            return t;
          });

          if (passed) {
            const needsFinalGate = run.supervisedMode;
            run = emit({
              ...run,
              tasks: updatedQaTasks,
              latestTestReport: savedReport,
              flaggedIssues: [],
              completedSteps: Array.from(new Set([...run.completedSteps, 8 as const])),
              currentStep: 9,
              status: needsFinalGate ? 'awaiting_approval' : 'running',
              pendingApprovalGate: needsFinalGate ? 'before_final_delivery' : null,
              activeStepLabel: needsFinalGate
                ? 'Approval Required: Retest passed! Approve Final Delivery Report generation.'
                : 'Step 9: Preparing Manager Final Delivery Report...',
              logs: [
                ...run.logs,
                makeLog(
                  8,
                  'testing',
                  'success',
                  `Retest Passed: ${savedReport.passedCount}/${savedReport.totalTests} tests passed after ${run.fixCycleCount} fix cycle(s).`,
                  { durationMs: res.durationMs, attempt: res.attempts }
                ),
              ],
            });
          } else if (run.fixCycleCount >= run.maxFixCycles) {
            run = emit({
              ...run,
              tasks: updatedQaTasks,
              latestTestReport: savedReport,
              flaggedIssues: res.flaggedIssues,
              completedSteps: Array.from(new Set([...run.completedSteps, 8 as const])),
              status: 'halted_loop_limit',
              activeStepLabel: `Loop Guard Halted: Issues remain after max ${run.maxFixCycles} fix cycle(s).`,
              logs: [
                ...run.logs,
                makeLog(
                  8,
                  'testing',
                  'error',
                  `Retest detected ${res.flaggedIssues.length} remaining issue(s) and max fix cycle cap (${run.maxFixCycles}) was reached. Halting safely for human review.`,
                  { durationMs: res.durationMs, attempt: res.attempts }
                ),
              ],
            });
          } else {
            const needsFixGate = run.supervisedMode;
            run = emit({
              ...run,
              tasks: updatedQaTasks,
              latestTestReport: savedReport,
              flaggedIssues: res.flaggedIssues,
              currentStep: 7,
              status: needsFixGate ? 'awaiting_approval' : 'running',
              pendingApprovalGate: needsFixGate ? 'before_fix_dispatch' : null,
              activeStepLabel: `Step 7: Remaining ${res.flaggedIssues.length} issue(s) queued for next fix cycle...`,
              logs: [
                ...run.logs,
                makeLog(
                  8,
                  'testing',
                  'warn',
                  `Retest found ${res.flaggedIssues.length} remaining issue(s). Returning to Step 7 (Cycle ${run.fixCycleCount + 1}/${run.maxFixCycles}).`,
                  { durationMs: res.durationMs, attempt: res.attempts }
                ),
              ],
            });
          }
          return run;
        }

        // -------------------------------------------------------------
        // STEP 9: Manager Agent Prepares Final Delivery Report
        // -------------------------------------------------------------
        case 9: {
          run = emit({
            ...run,
            activeStepLabel: 'Step 9: Manager Agent compiling Final Delivery Report...',
          });

          const qaPassed = run.latestTestReport?.status === 'passed';
          const finalTasks = run.tasks.map((t) => {
            if (t.assignedAgent === 'testing' && qaPassed && t.status !== 'completed') {
              StorageService.updateSoftwareTask(t.id, {
                status: 'completed',
                outputSummary: run!.latestTestReport?.summary || 'Verified in orchestration QA pass.',
              });
              return { ...t, status: 'completed' as const, completedAt: nowIso() };
            }
            return t;
          });

          const res = await postJson<{
            deliveryReport: NonNullable<OrchestrationRun['deliveryReport']>;
            attempts: number;
            durationMs: number;
          }>('/api/orchestration/step9-delivery', {
            projectContext: run.projectContext,
            managerAnalysis: run.managerAnalysis,
            tasks: finalTasks,
            frontendOutputs: run.frontendOutputs,
            backendOutputs: run.backendOutputs,
            managerReview: run.managerReview,
            latestTestReport: run.latestTestReport,
            fixCycleCount: run.fixCycleCount,
          });

          StorageService.updateWorkflowStage(run.projectId, 'testing');
          StorageService.addAgentLog({
            agentId: 'manager',
            projectId: run.projectId,
            projectTitle: run.projectTitle,
            level: 'success',
            message: `Manager Agent prepared final delivery report for "${run.projectTitle}". Awaiting manual client approval in Client Delivery.`,
            executionDurationMs: res.durationMs,
          });

          run = emit({
            ...run,
            tasks: finalTasks,
            deliveryReport: res.deliveryReport,
            completedSteps: Array.from(new Set([...run.completedSteps, 9 as const])),
            status: 'completed',
            completedAt: nowIso(),
            activeStepLabel: 'Pipeline Complete — Final Delivery Report ready.',
            logs: [
              ...run.logs,
              makeLog(
                9,
                'manager',
                'success',
                `Prepared final client delivery report (${res.deliveryReport.deploymentChecklist.length} deployment checks).`,
                { durationMs: res.durationMs, attempt: res.attempts }
              ),
            ],
          });

          await syncProjectWorkspace(run.projectId, true);
          return run;
        }
      }
    } catch (error: any) {
      const nextRetryCount = run.retryCount + 1;
      const errMessage = error?.message || 'Unexpected error during orchestration step.';
      run = emit({
        ...run,
        status: 'paused_error',
        retryCount: nextRetryCount,
        lastError: errMessage,
        activeStepLabel: `Step ${run.currentStep} paused on error (Retry ${nextRetryCount}/${run.maxRetries})`,
        logs: [
          ...run.logs,
          makeLog(
            run.currentStep,
            'orchestrator',
            'error',
            `Step ${run.currentStep} failed (${nextRetryCount}/${run.maxRetries} retries used): ${errMessage}`
          ),
        ],
      });
      return run;
    }
  },

  async runUntilGateOrCompletion(
    runId: string,
    options?: {
      bypassGate?: OrchestrationApprovalGate;
      revisionNotes?: string;
      onUpdate?: (run: OrchestrationRun) => void;
    }
  ): Promise<OrchestrationRun> {
    let run = this.getRunById(runId);
    if (!run) throw new Error('Orchestration run not found.');

    let activeBypass = options?.bypassGate;
    let activeRevision = options?.revisionNotes;
    let safetyTick = 0;

    while (safetyTick < 20) {
      safetyTick++;
      run = await this.executeSingleStep(run.id, {
        bypassGate: activeBypass,
        revisionNotes: activeRevision,
        onUpdate: options?.onUpdate,
      });
      activeBypass = undefined;
      activeRevision = undefined;

      if (
        run.status === 'awaiting_approval' ||
        run.status === 'paused_error' ||
        run.status === 'halted_loop_limit' ||
        run.status === 'completed' ||
        run.status === 'cancelled'
      ) {
        break;
      }
    }

    return run;
  },

  async approveAndContinue(
    runId: string,
    onUpdate?: (run: OrchestrationRun) => void
  ): Promise<OrchestrationRun> {
    const run = this.getRunById(runId);
    if (!run || !run.pendingApprovalGate) {
      throw new Error('No pending approval gate on this orchestration run.');
    }
    const gate = run.pendingApprovalGate;
    const withLog = this.upsertRun({
      ...run,
      logs: [
        ...run.logs,
        makeLog(run.currentStep, 'user', 'success', `Operator approved gate "${gate.replace(/_/g, ' ')}".`),
      ],
    });
    onUpdate?.(withLog);
    return this.runUntilGateOrCompletion(run.id, { bypassGate: gate, onUpdate });
  },

  async requestRevisionFromPlanGate(
    runId: string,
    revisionNotes: string,
    onUpdate?: (run: OrchestrationRun) => void
  ): Promise<OrchestrationRun> {
    const run = this.getRunById(runId);
    if (!run) throw new Error('Orchestration run not found.');

    const updated = this.upsertRun({
      ...run,
      currentStep: 2,
      status: 'running',
      pendingApprovalGate: null,
      completedSteps: run.completedSteps.filter((s) => s < 2),
      activeStepLabel: 'Step 2: Re-analyzing Manager PRD with operator revision notes...',
      logs: [
        ...run.logs,
        makeLog(2, 'user', 'warn', `Operator requested Manager plan revision: "${revisionNotes}"`),
      ],
    });
    onUpdate?.(updated);
    return this.runUntilGateOrCompletion(updated.id, { revisionNotes, onUpdate });
  },

  async retryFailedStep(
    runId: string,
    onUpdate?: (run: OrchestrationRun) => void
  ): Promise<OrchestrationRun> {
    const run = this.getRunById(runId);
    if (!run) throw new Error('Orchestration run not found.');
    if (run.retryCount > run.maxRetries) {
      throw new Error(`Retry limit (${run.maxRetries}) exceeded. Reset the run or fix configuration first.`);
    }
    const updated = this.upsertRun({
      ...run,
      status: 'running',
      lastError: null,
      logs: [
        ...run.logs,
        makeLog(run.currentStep, 'user', 'info', `Operator triggered manual retry on Step ${run.currentStep}.`),
      ],
    });
    onUpdate?.(updated);
    return this.runUntilGateOrCompletion(updated.id, { onUpdate });
  },
};
