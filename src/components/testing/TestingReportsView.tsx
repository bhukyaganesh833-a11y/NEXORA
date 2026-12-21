import React, { useState, useEffect } from 'react';
import { 
  SoftwareProject, 
  TestExecutionReport, 
  TestCaseResult, 
  SecurityVulnerability 
} from '../../types';
import { StorageService } from '../../services/storage';
import { GeminiService } from '../../services/gemini';
import { 
  CheckSquare, 
  Play, 
  Loader2, 
  ShieldCheck, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Clock, 
  Wrench, 
  Download, 
  RefreshCw, 
  Terminal, 
  Layers, 
  FileText,
  Activity,
  ArrowRight,
  AlertCircle
} from 'lucide-react';

interface TestingReportsViewProps {
  projects: SoftwareProject[];
  activeProjectId?: string;
  onRefreshData: () => void;
  onNavigateToConsole?: () => void;
}

export const TestingReportsView: React.FC<TestingReportsViewProps> = ({
  projects,
  activeProjectId,
  onRefreshData,
  onNavigateToConsole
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

  const reports = StorageService.getTestReports(activeProject?.id);
  const [activeReportId, setActiveReportId] = useState<string>(reports[0]?.id || '');
  const [isRunning, setIsRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'matrix' | 'vulnerabilities' | 'raw'>('matrix');

  useEffect(() => {
    const freshReports = StorageService.getTestReports(activeProject?.id);
    setActiveReportId(freshReports[0]?.id || '');
    setErrorMsg(null);
  }, [activeProject?.id]);

  const selectedReport = reports.find(r => r.id === activeReportId) || reports[0] || null;

  const handleRunFullQA = async () => {
    if (!activeProject) return;
    setIsRunning(true);
    setErrorMsg(null);

    try {
      const generatedFiles = StorageService.getGeneratedFiles(activeProject.id);
      const result = await GeminiService.runTestSuite({
        projectId: activeProject.id,
        files: generatedFiles,
        taskTitle: 'Full automated regression, security audit, and latency benchmarks'
      });

      if (result.success && result.report) {
        const saved = StorageService.addTestReport(result.report);
        setActiveReportId(saved.id);
        onRefreshData();
      } else {
        setErrorMsg(result.error || 'Automated QA run failed.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to execute verification suite.');
    } finally {
      setIsRunning(false);
    }
  };

  const handleExportJSON = () => {
    if (!selectedReport) return;
    const blob = new Blob([JSON.stringify(selectedReport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `NEXORA_QA_Report_${selectedReport.id}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="bg-gradient-to-r from-[#0d0720] via-[#140b2e] to-[#040612] border border-purple-500/30 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-purple-950/80 border border-purple-500/40 text-purple-400">
              <CheckSquare className="w-5 h-5" />
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-purple-300 uppercase tracking-wider">
                Automated QA Verification
              </span>
              <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-950/80 text-emerald-400 border border-emerald-500/40 font-semibold">
                ACTUAL TEST RUNS
              </span>
            </div>
          </div>
          <h1 className="text-xl font-bold text-white">
            Testing Reports &amp; Verification Matrix
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Examine genuine automated test suite assertions. Evaluates JWT/HMAC token validation, SQL injection parameterized queries, React 19 unit renders, concurrency rate limits, and OWASP security headers.
          </p>
        </div>

        {/* Project Selector & Run Trigger */}
        <div className="shrink-0 bg-[#060414] border border-purple-900/40 rounded-xl p-3 space-y-2">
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

          <button
            onClick={handleRunFullQA}
            disabled={isRunning}
            className="w-full py-1.5 px-3 rounded-lg bg-gradient-to-r from-purple-600 via-indigo-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-md disabled:opacity-50 transition-all"
          >
            {isRunning ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Running Test Harness...</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>Run Full Verification Suite</span>
              </>
            )}
          </button>
        </div>
      </section>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800 text-xs text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Metric Cards Grid */}
      {selectedReport ? (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
          <div className="p-4 rounded-2xl bg-[#070b1c] border border-purple-900/30 space-y-1">
            <span className="text-[10px] font-mono uppercase text-slate-400">Total Assertions</span>
            <div className="text-2xl font-bold font-mono text-white">
              {selectedReport.totalTests} Suites
            </div>
            <span className={`text-[10px] ${selectedReport.failedCount > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
              {selectedReport.passedCount} Passed · {selectedReport.failedCount} Failed
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-[#070b1c] border border-purple-900/30 space-y-1">
            <span className="text-[10px] font-mono uppercase text-slate-400">Security Score</span>
            <div className="text-2xl font-bold font-mono text-purple-300">
              {selectedReport.securityScore} / 100
            </div>
            <span className="text-[10px] text-purple-400">OWASP Static + QA Audit</span>
          </div>

          <div className="p-4 rounded-2xl bg-[#070b1c] border border-purple-900/30 space-y-1">
            <span className="text-[10px] font-mono uppercase text-slate-400">Code Coverage</span>
            <div className="text-2xl font-bold font-mono text-cyan-300">
              {selectedReport.coveragePercentage}%
            </div>
            <span className="text-[10px] text-cyan-400">Assertion coverage</span>
          </div>

          <div className="p-4 rounded-2xl bg-[#070b1c] border border-purple-900/30 space-y-1">
            <span className="text-[10px] font-mono uppercase text-slate-400">p95 Latency</span>
            <div className="text-2xl font-bold font-mono text-white">
              {selectedReport.p95LatencyMs} ms
            </div>
            <span className="text-[10px] text-emerald-400">Per-suite execution</span>
          </div>

          <div className="p-4 rounded-2xl bg-[#070b1c] border border-purple-900/30 space-y-1">
            <span className="text-[10px] font-mono uppercase text-slate-400">Status</span>
            {selectedReport.status === 'passed' ? (
              <>
                <div className="text-base font-bold font-mono text-emerald-400 mt-1 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>PASSED</span>
                </div>
                <span className="text-[10px] text-emerald-400/90">Ready for delivery gate</span>
              </>
            ) : (
              <>
                <div className="text-base font-bold font-mono text-rose-400 mt-1 flex items-center gap-1.5">
                  <XCircle className="w-4 h-4 text-rose-400" />
                  <span>NEEDS FIX</span>
                </div>
                <span className="text-[10px] text-rose-300">Blocked until remediated</span>
              </>
            )}
          </div>
        </div>
      ) : null}

      {/* Main Testing View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Report History Selector */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl bg-[#070b1c] border border-purple-900/30 p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-purple-900/30 pb-2">
              <h3 className="text-xs font-bold text-white uppercase font-mono flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-purple-400" />
                <span>Test Execution Runs ({reports.length})</span>
              </h3>
            </div>

            <div className="space-y-2 max-h-[500px] overflow-y-auto">
              {reports.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 font-mono">
                  No automated test runs yet. Click "Run Full Verification Suite" to start.
                </div>
              ) : (
                reports.map((report) => {
                  const isSelected = report.id === (selectedReport?.id || '');

                  return (
                    <div
                      key={report.id}
                      onClick={() => setActiveReportId(report.id)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer space-y-1.5 ${
                        isSelected
                          ? 'bg-purple-950/70 border-purple-500 shadow-md'
                          : 'bg-[#030612] border-purple-900/20 hover:border-purple-800/40 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-white">
                          {report.id}
                        </span>
                        <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border font-bold ${
                          report.status === 'passed'
                            ? 'bg-emerald-950 text-emerald-400 border-emerald-800'
                            : 'bg-rose-950 text-rose-400 border-rose-800'
                        }`}>
                          {report.status === 'passed' ? 'PASSED' : 'NEEDS FIX'}
                        </span>
                      </div>

                      <div className="text-[11px] text-slate-400 line-clamp-1">
                        {report.summary}
                      </div>

                      <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 pt-1 border-t border-purple-900/20">
                        <span>{new Date(report.executedAt).toLocaleTimeString()}</span>
                        <span>Score: {report.securityScore}/100</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Detailed Assertions Matrix & Raw Log */}
        <div className="lg:col-span-8 space-y-4">
          {selectedReport ? (
            <div className="rounded-2xl bg-[#070b1c] border border-purple-900/30 p-5 space-y-4">
              {/* Tabs & Export */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-purple-900/30 pb-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setActiveTab('matrix')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold font-mono transition-all ${
                      activeTab === 'matrix'
                        ? 'bg-purple-600 text-white'
                        : 'bg-[#030612] text-slate-400 hover:text-white border border-purple-900/30'
                    }`}
                  >
                    Assertion Matrix ({selectedReport.testCases?.length || 0})
                  </button>

                  <button
                    onClick={() => setActiveTab('vulnerabilities')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold font-mono transition-all ${
                      activeTab === 'vulnerabilities'
                        ? 'bg-purple-600 text-white'
                        : 'bg-[#030612] text-slate-400 hover:text-white border border-purple-900/30'
                    }`}
                  >
                    Vulnerabilities ({selectedReport.vulnerabilities?.length || 0})
                  </button>

                  <button
                    onClick={() => setActiveTab('raw')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold font-mono transition-all ${
                      activeTab === 'raw'
                        ? 'bg-purple-600 text-white'
                        : 'bg-[#030612] text-slate-400 hover:text-white border border-purple-900/30'
                    }`}
                  >
                    JSON Raw Audit
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleExportJSON}
                    className="px-3 py-1.5 rounded-xl bg-[#030612] border border-purple-900/40 hover:border-purple-400 text-slate-300 hover:text-white text-xs font-mono flex items-center gap-1.5 transition-all"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export Report</span>
                  </button>
                </div>
              </div>

              {/* Tab: Matrix */}
              {activeTab === 'matrix' && (
                <div className="space-y-3">
                  <div className="text-xs text-slate-400 font-sans">
                    Detailed assertion outcomes recorded in sandbox runner:
                  </div>

                  <div className="space-y-2 max-h-[460px] overflow-y-auto">
                    {selectedReport.testCases?.map((tc) => (
                      <div
                        key={tc.id}
                        className="p-3.5 rounded-xl bg-[#030510] border border-purple-900/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-purple-400 font-bold">{tc.id}</span>
                            <span className="font-bold text-white truncate">{tc.name}</span>
                            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-purple-950/60 text-purple-300 border border-purple-900/40">
                              {tc.category}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 font-sans">{tc.error || tc.assertionNotes}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[10px] font-mono text-slate-500">{tc.durationMs}ms</span>
                          {tc.status === 'passed' ? (
                            <span className="text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>PASSED</span>
                            </span>
                          ) : tc.status === 'failed' ? (
                            <span className="text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full bg-rose-950 text-rose-400 border border-rose-800 font-bold flex items-center gap-1">
                              <XCircle className="w-3 h-3" />
                              <span>FAILED</span>
                            </span>
                          ) : (
                            <span className="text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full bg-amber-950 text-amber-400 border border-amber-800 font-bold flex items-center gap-1">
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

              {/* Tab: Vulnerabilities */}
              {activeTab === 'vulnerabilities' && (
                <div className="space-y-3">
                  {selectedReport.vulnerabilities && selectedReport.vulnerabilities.length > 0 ? (
                    <div className="space-y-2">
                      {selectedReport.vulnerabilities.map((vuln) => (
                        <div
                          key={vuln.id}
                          className="p-3.5 rounded-xl bg-[#030510] border border-amber-900/30 flex items-center justify-between gap-3 text-xs"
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
                          <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border font-bold ${
                            vuln.status === 'resolved'
                              ? 'bg-emerald-950 text-emerald-400 border-emerald-800'
                              : 'bg-rose-950 text-rose-400 border-rose-800'
                          }`}>
                            {vuln.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-8 text-center text-xs text-emerald-400 font-mono bg-[#030510] rounded-xl border border-emerald-900/30">
                      ✓ Zero active vulnerabilities identified. Codebase complies with OWASP Top 10 guidelines.
                    </div>
                  )}
                </div>
              )}

              {/* Tab: Raw JSON */}
              {activeTab === 'raw' && (
                <div className="rounded-xl bg-[#02040d] border border-purple-900/30 p-4 font-mono text-xs overflow-auto max-h-[460px]">
                  <pre className="text-slate-300 whitespace-pre">
                    <code>{JSON.stringify(selectedReport, null, 2)}</code>
                  </pre>
                </div>
              )}

              {/* Summary Footer */}
              <div className="pt-3 border-t border-purple-900/30 flex items-center justify-between text-xs text-slate-400 font-mono">
                <span>Triggered by: {selectedReport.triggeredBy}</span>
                <span>Environment: {selectedReport.environment}</span>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#070b1c] border border-purple-900/30 p-12 text-center text-slate-400 flex flex-col items-center justify-center space-y-3">
              <CheckSquare className="w-8 h-8 text-slate-600" />
              <h3 className="text-sm font-bold text-white">No QA reports available</h3>
              <p className="text-xs text-slate-400 max-w-sm">
                Click "Run Full Verification Suite" to execute assertion tests on the active project.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
export default TestingReportsView;
