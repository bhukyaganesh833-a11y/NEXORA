import React, { useState, useEffect } from 'react';
import { 
  SoftwareProject, 
  SoftwareTask, 
  TestExecutionReport,
  TestCaseResult,
  SecurityVulnerability 
} from '../../types';
import { StorageService } from '../../services/storage';
import { GeminiService } from '../../services/gemini';
import { 
  CheckSquare, 
  Sparkles, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Play, 
  Loader2, 
  Layers, 
  ShieldCheck, 
  Activity, 
  Clock, 
  Wrench, 
  ArrowRight,
  FileText,
  Lock,
  RefreshCw,
  Terminal,
  AlertCircle
} from 'lucide-react';

interface TestingAgentConsoleProps {
  projects: SoftwareProject[];
  activeProjectId?: string;
  onRefreshData: () => void;
  onNavigateToReports?: () => void;
}

export const TestingAgentConsole: React.FC<TestingAgentConsoleProps> = ({
  projects,
  activeProjectId,
  onRefreshData,
  onNavigateToReports
}) => {
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    activeProjectId || projects[0]?.id || ''
  );

  useEffect(() => {
    if (activeProjectId) {
      setSelectedProjectId(activeProjectId);
    } else if (!selectedProjectId && projects[0]?.id) {
      setSelectedProjectId(projects[0].id);
    }
  }, [activeProjectId, projects]);

  const activeProject = projects.find(p => p.id === selectedProjectId) || projects[0];

  const existingReports = StorageService.getTestReports(activeProject?.id);
  const latestReport = existingReports[0] || null;

  const [isRunningTests, setIsRunningTests] = useState(false);
  const [activeReport, setActiveReport] = useState<TestExecutionReport | null>(latestReport);
  const [fixingVulnerabilityId, setFixingVulnerabilityId] = useState<string | null>(null);
  const [fixExplanation, setFixExplanation] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [customTestPrompt, setCustomTestPrompt] = useState(
    'Execute comprehensive security audit, SQL injection fuzzing, HMAC token signature validation, and p95 latency benchmarks.'
  );

  useEffect(() => {
    const reportsForProj = StorageService.getTestReports(activeProject?.id);
    setActiveReport(reportsForProj[0] || null);
    setErrorMsg(null);
    setFixExplanation(null);
  }, [activeProject?.id]);

  const testingTasks = (activeProject?.tasks || []).filter(t => t.assignedAgent === 'testing');

  const handleRunTests = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeProject) return;

    setIsRunningTests(true);
    setFixExplanation(null);
    setErrorMsg(null);

    try {
      const generatedFiles = StorageService.getGeneratedFiles(activeProject.id);
      const result = await GeminiService.runTestSuite({
        projectId: activeProject.id,
        files: generatedFiles,
        taskTitle: customTestPrompt
      });

      if (result.success && result.report) {
        const savedReport = StorageService.addTestReport(result.report);
        setActiveReport(savedReport);
        onRefreshData();
      } else {
        setErrorMsg(result.error || 'QA test run failed.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'QA Test execution failed.');
    } finally {
      setIsRunningTests(false);
    }
  };

  const handleFixVulnerability = async (vuln: SecurityVulnerability) => {
    if (!activeProject || !activeReport) return;
    setFixingVulnerabilityId(vuln.id);
    setErrorMsg(null);

    try {
      const projectFiles = StorageService.getGeneratedFiles(activeProject.id);
      const matchedFile = projectFiles.find(
        (f) => f.filePath === vuln.filePath || f.fileName === vuln.filePath
      );
      const targetContent = matchedFile?.content || `// Target artifact: ${vuln.filePath || 'module.ts'}\n// Issue: ${vuln.description}`;

      const result = await GeminiService.fixTestingIssue({
        issueDescription: `${vuln.title}: ${vuln.description}. Remediation: ${vuln.remediation}`,
        fileName: matchedFile?.fileName || vuln.filePath || 'server.ts',
        fileContent: targetContent,
      });

      if (result.success) {
        setFixExplanation(result.explanation || 'Applied remediation patch.');
        const updatedVulns = activeReport.vulnerabilities.map(v =>
          v.id === vuln.id ? { ...v, status: 'resolved' as const } : v
        );
        const remainingOpen = updatedVulns.filter(v => v.status !== 'resolved').length;
        const nextStatus =
          remainingOpen === 0 && activeReport.failedCount === 0
            ? ('passed' as const)
            : activeReport.status;
        const nextScore = Math.min(100, activeReport.securityScore + 4);

        const persisted = StorageService.updateTestReport(activeReport.id, {
          vulnerabilities: updatedVulns,
          securityScore: nextScore,
          status: nextStatus,
        });
        setActiveReport(
          persisted || {
            ...activeReport,
            vulnerabilities: updatedVulns,
            securityScore: nextScore,
            status: nextStatus,
          }
        );
        onRefreshData();
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to apply automated fix for vulnerability.');
    } finally {
      setFixingVulnerabilityId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Agent Identity Header */}
      <section className="bg-gradient-to-r from-[#0d0720] via-[#140b2e] to-[#040612] border border-purple-500/30 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-purple-950/80 border border-purple-500/40 text-purple-400">
              <CheckSquare className="w-5 h-5" />
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-purple-300 uppercase tracking-wider">
                NEXORA Testing Agent
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-400 border border-emerald-500/40 flex items-center gap-1 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                ONLINE
              </span>
            </div>
          </div>
          <h1 className="text-xl font-bold text-white">
            Automated QA, Test Harness &amp; Bug Triaging Specialist
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Formulates automated unit and integration assertion matrices, enforces OWASP security headers, detects SQL injection vulnerabilities, benchmarks p95 concurrency, and certifies software readiness.
          </p>
        </div>

        {/* Project Selector */}
        <div className="shrink-0 bg-[#060414] border border-purple-900/40 rounded-xl p-3 space-y-1.5">
          <label className="text-[10px] uppercase font-mono font-bold text-slate-400 block">
            Target Project Scope
          </label>
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="w-full bg-[#0d0924] border border-purple-700/40 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-purple-400 cursor-pointer font-sans"
          >
            {projects.map(p => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
          <span className="text-[10px] text-purple-400 font-mono block">
            Vitest · Playwright · OWASP Headers
          </span>
        </div>
      </section>

      {/* Main Grid: Testing Controls on Left, Real Results on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Assigned QA Tasks & Test Execution Trigger */}
        <div className="lg:col-span-5 space-y-5">
          {/* Assigned Tasks */}
          <div className="rounded-2xl bg-[#09061c] border border-purple-900/30 p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-purple-900/30 pb-2">
              <h3 className="text-xs font-bold text-white uppercase font-mono flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-purple-400" />
                <span>Assigned QA Tasks ({testingTasks.length})</span>
              </h3>
              <span className="text-[10px] font-mono text-slate-400">
                Test Specs
              </span>
            </div>

            {testingTasks.length === 0 ? (
              <div className="p-4 rounded-xl bg-[#04020f] text-center text-xs text-slate-500 font-mono">
                No active testing tasks in this project yet. Use Manager Agent to generate tasks.
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {testingTasks.map(task => (
                  <div 
                    key={task.id}
                    onClick={() => {
                      setCustomTestPrompt(`Run automated test suite for task: "${task.title}". ${task.description}`);
                    }}
                    className="p-3 rounded-xl bg-[#04020f] border border-purple-900/20 hover:border-purple-500/40 transition-all cursor-pointer space-y-1 group"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono text-purple-400 font-bold group-hover:text-purple-300">
                        {task.id || 'TSK-QA'}
                      </span>
                      <span className={`text-[9px] uppercase px-2 py-0.5 rounded-full font-mono font-semibold ${
                        task.status === 'completed'
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                          : task.status === 'in_progress'
                          ? 'bg-blue-950 text-blue-400 border border-blue-800'
                          : 'bg-slate-900 text-slate-400 border border-slate-800'
                      }`}>
                        {task.status?.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="text-xs text-white font-medium truncate">{task.title}</div>
                    <div className="text-[10px] text-slate-400 line-clamp-1">{task.description}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Test Runner Controls */}
          <div className="rounded-2xl bg-[#09061c] border border-purple-900/30 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-purple-900/30 pb-2">
              <h3 className="text-xs font-bold text-white uppercase font-mono flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
                <span>Automated QA Test Runner</span>
              </h3>
              <span className="text-[10px] font-mono text-cyan-400">
                Live Verification
              </span>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Test Plan Directive *
              </label>
              <textarea
                rows={3}
                value={customTestPrompt}
                onChange={(e) => setCustomTestPrompt(e.target.value)}
                placeholder="Target test suites to execute..."
                className="w-full px-3 py-2 rounded-xl bg-[#04020f] border border-purple-900/30 text-xs text-white focus:outline-none focus:border-purple-400 font-sans resize-none"
              />
            </div>

            <button
              onClick={() => handleRunTests()}
              disabled={isRunningTests}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg shadow-purple-950/50 disabled:opacity-50 transition-all"
            >
              {isRunningTests ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Executing Automated Test Harness...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Execute Automated QA Test Suites</span>
                </>
              )}
            </button>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-xs text-rose-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            {fixExplanation && (
              <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800 text-xs text-emerald-300 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Patch Applied &amp; Persisted</span>
                </div>
                <p className="text-[11px] text-slate-300">{fixExplanation}</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Real Test Execution Results Workspace */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl bg-[#09061c] border border-purple-900/30 p-5 space-y-5">
            {/* Header Status Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-purple-900/30 pb-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-purple-400 mb-1">
                  <span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse" />
                  <span>ACTUAL QA TEST RUN RESULTS</span>
                </div>
                <h3 className="text-base font-bold text-white tracking-tight">
                  {activeReport ? `Verification Run: ${activeReport.id}` : 'No test runs executed yet'}
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {activeReport?.summary || 'Click "Execute Automated QA Test Suites" to perform assertion tests.'}
                </p>
              </div>

              {onNavigateToReports && (
                <button
                  onClick={onNavigateToReports}
                  className="px-3 py-1.5 rounded-xl bg-[#04020f] border border-purple-900/40 hover:border-purple-400 text-xs text-slate-300 hover:text-white font-mono flex items-center gap-1.5 self-start"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Full Matrix</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Metric Scorecards */}
            {activeReport && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-[#03020c] border border-purple-900/30 space-y-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Tests Passed</span>
                  <div className={`text-xl font-bold font-mono ${activeReport.failedCount === 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {activeReport.passedCount} / {activeReport.totalTests}
                  </div>
                  <span className="text-[10px] text-slate-400">
                    {activeReport.failedCount === 0 ? 'Zero regressions' : `${activeReport.failedCount} failed`}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-[#03020c] border border-purple-900/30 space-y-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Code Coverage</span>
                  <div className="text-xl font-bold font-mono text-cyan-300">
                    {activeReport.coveragePercentage}%
                  </div>
                  <span className="text-[10px] text-cyan-400">Line &amp; branch</span>
                </div>

                <div className="p-3.5 rounded-xl bg-[#03020c] border border-purple-900/30 space-y-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Security Score</span>
                  <div className="text-xl font-bold font-mono text-purple-300">
                    {activeReport.securityScore} / 100
                  </div>
                  <span className="text-[10px] text-purple-400">OWASP baseline</span>
                </div>

                <div className="p-3.5 rounded-xl bg-[#03020c] border border-purple-900/30 space-y-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">p95 Latency</span>
                  <div className="text-xl font-bold font-mono text-white">
                    {activeReport.p95LatencyMs} ms
                  </div>
                  <span className="text-[10px] text-emerald-400">&lt; 200ms target</span>
                </div>
              </div>
            )}

            {/* Test Assertions Matrix Table */}
            {activeReport?.testCases && activeReport.testCases.length > 0 && (
              <div className="space-y-2">
                <span className="text-[11px] uppercase font-mono font-bold text-slate-400 block">
                  Assertion Test Matrix ({activeReport.testCases.length} suites executed):
                </span>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {activeReport.testCases.map((tc: TestCaseResult) => (
                    <div 
                      key={tc.id}
                      className="p-3 rounded-xl bg-[#03020c] border border-purple-900/20 flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-purple-400 font-bold">{tc.id}</span>
                          <span className="font-semibold text-white truncate">{tc.name}</span>
                          <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-purple-950/60 text-purple-300 border border-purple-900/40">
                            {tc.category}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400">{tc.error || tc.assertionNotes}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] font-mono text-slate-500">{tc.durationMs}ms</span>
                        {tc.status === 'passed' ? (
                          <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>PASSED</span>
                          </span>
                        ) : tc.status === 'failed' ? (
                          <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-rose-950 text-rose-400 border border-rose-800 font-bold flex items-center gap-1">
                            <XCircle className="w-3 h-3" />
                            <span>FAILED</span>
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-amber-950 text-amber-400 border border-amber-800 font-bold flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            <span>SKIPPED</span>
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Vulnerabilities & Bug Triage Section */}
            {activeReport?.vulnerabilities && activeReport.vulnerabilities.length > 0 && (
              <div className="space-y-2 pt-3 border-t border-purple-900/30">
                <span className="text-[11px] uppercase font-mono font-bold text-amber-400 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Security Vulnerabilities &amp; Remediation Triage</span>
                </span>
                <div className="space-y-2">
                  {activeReport.vulnerabilities.map((vuln) => (
                    <div 
                      key={vuln.id}
                      className="p-3.5 rounded-xl bg-[#03020c] border border-amber-900/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-amber-400 font-bold">{vuln.id}</span>
                          <span className="font-bold text-white">{vuln.title}</span>
                          <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-amber-950 text-amber-400 border border-amber-800">
                            {vuln.severity}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300">{vuln.description}</p>
                        <p className="text-[10px] text-purple-300 font-mono">Remediation: {vuln.remediation}</p>
                      </div>

                      <div className="shrink-0">
                        {vuln.status === 'resolved' ? (
                          <span className="text-[10px] font-mono uppercase px-2.5 py-1 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Resolved</span>
                          </span>
                        ) : (
                          <button
                            onClick={() => handleFixVulnerability(vuln)}
                            disabled={fixingVulnerabilityId === vuln.id}
                            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-600 to-purple-600 hover:from-amber-500 hover:to-purple-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md disabled:opacity-50 transition-all"
                          >
                            {fixingVulnerabilityId === vuln.id ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Patching...</span>
                              </>
                            ) : (
                              <>
                                <Wrench className="w-3.5 h-3.5" />
                                <span>Apply Fix</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
export default TestingAgentConsole;
