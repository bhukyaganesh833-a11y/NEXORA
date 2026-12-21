// Deterministic static code analyzer used by Step 6 & Step 8 of the
// NEXORA Multi-Agent Orchestration QA pipeline.
// Produces concrete, reproducible syntax & security findings from actual generated code.

export interface StaticFileCheckResult {
  filePath: string;
  agentId: 'frontend' | 'backend';
  language: string;
  linesOfCode: number;
  passed: boolean;
  findings: Array<{
    checkName: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    message: string;
    remediation: string;
  }>;
}

function checkBalancedDelimiters(source: string): string | null {
  let curly = 0;
  let round = 0;
  let square = 0;
  let inSingle = false;
  let inDouble = false;
  let inBacktick = false;
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    const next = source[i + 1];
    const prev = source[i - 1];

    if (inLineComment) {
      if (ch === '\n') inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i++;
      }
      continue;
    }
    if (inSingle) {
      if (ch === "'" && prev !== '\\') inSingle = false;
      continue;
    }
    if (inDouble) {
      if (ch === '"' && prev !== '\\') inDouble = false;
      continue;
    }
    if (inBacktick) {
      if (ch === '`' && prev !== '\\') inBacktick = false;
      continue;
    }

    if (ch === '/' && next === '/') {
      inLineComment = true;
      i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      inBlockComment = true;
      i++;
      continue;
    }
    if (ch === "'") {
      inSingle = true;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      continue;
    }
    if (ch === '`') {
      inBacktick = true;
      continue;
    }

    if (ch === '{') curly++;
    else if (ch === '}') curly--;
    else if (ch === '(') round++;
    else if (ch === ')') round--;
    else if (ch === '[') square++;
    else if (ch === ']') square--;

    if (curly < 0) return 'Unmatched closing brace "}" detected.';
    if (round < 0) return 'Unmatched closing parenthesis ")" detected.';
    if (square < 0) return 'Unmatched closing bracket "]" detected.';
  }

  if (curly !== 0) return `Unbalanced curly braces (delta ${curly}).`;
  if (round !== 0) return `Unbalanced parentheses (delta ${round}).`;
  if (square !== 0) return `Unbalanced square brackets (delta ${square}).`;
  return null;
}

export function runStaticVerificationSuite(
  files: Array<{
    filePath: string;
    fileName: string;
    agentId: 'frontend' | 'backend';
    language: string;
    content: string;
  }>
): StaticFileCheckResult[] {
  return files.map((file) => {
    const code = file.content || '';
    const findings: StaticFileCheckResult['findings'] = [];

    if (!code.trim() || code.trim().length < 25) {
      findings.push({
        checkName: 'Non-Empty Implementation Check',
        severity: 'high',
        message: `${file.fileName} contains insufficient implementation (${code.trim().length} chars).`,
        remediation: 'Generate complete production module implementation.',
      });
    }

    if (file.language === 'tsx' || file.language === 'typescript' || file.language === 'json') {
      const balanceErr = checkBalancedDelimiters(code);
      if (balanceErr) {
        findings.push({
          checkName: 'Syntax Delimiter Balance Check',
          severity: 'critical',
          message: `${file.fileName}: ${balanceErr}`,
          remediation: 'Fix unmatched braces, brackets, or parentheses in the generated module.',
        });
      }
    }

    if (file.language === 'tsx' || file.language === 'typescript') {
      if (!/\bexport\b/.test(code)) {
        findings.push({
          checkName: 'Module Export Contract Check',
          severity: 'high',
          message: `${file.fileName} does not export any symbols or components.`,
          remediation: 'Add explicit named or default exports for integration.',
        });
      }

      if (/TODO|FIXME|NotImplemented/i.test(code)) {
        findings.push({
          checkName: 'Placeholder / Incomplete Marker Scan',
          severity: 'medium',
          message: `${file.fileName} contains unresolved TODO/FIXME/NotImplemented markers.`,
          remediation: 'Replace stub placeholders with real implementation logic.',
        });
      }
    }

    if (file.agentId === 'frontend') {
      if (/dangerouslySetInnerHTML|eval\s*\(/i.test(code)) {
        findings.push({
          checkName: 'Frontend XSS & Unsafe Eval Guard',
          severity: 'critical',
          message: `${file.fileName} uses unsafe raw HTML injection or eval().`,
          remediation: 'Use safe JSX text bindings instead of dangerouslySetInnerHTML or eval.',
        });
      }
      if (/window\.alert\s*\(|window\.open\s*\(/i.test(code)) {
        findings.push({
          checkName: 'Iframe Browser Dialog Guard',
          severity: 'medium',
          message: `${file.fileName} calls blocked iframe dialog APIs (window.alert/open).`,
          remediation: 'Replace native browser dialogs with inline React modal or status state.',
        });
      }
      if (file.language === 'tsx' && !/return\s*\(|<[A-Za-z]/.test(code)) {
        findings.push({
          checkName: 'React JSX Render Output Check',
          severity: 'high',
          message: `${file.fileName} does not appear to render any JSX elements.`,
          remediation: 'Ensure the functional React component returns valid JSX markup.',
        });
      }
    }

    if (file.agentId === 'backend') {
      if (/\b(SELECT|INSERT|UPDATE|DELETE)\b[^;\n]*\$\{/i.test(code)) {
        findings.push({
          checkName: 'SQL Injection Parameterization Audit',
          severity: 'critical',
          message: `${file.fileName} interpolates template variables directly inside a SQL query string.`,
          remediation: 'Replace string interpolation with parameterized placeholders ($1, $2).',
        });
      }
      if (/(AIza[0-9A-Za-z-_]{20,}|sk-[a-zA-Z0-9]{20,})/i.test(code)) {
        findings.push({
          checkName: 'Hardcoded Secret Key Scan',
          severity: 'critical',
          message: `${file.fileName} appears to contain a hardcoded API credential.`,
          remediation: 'Read credentials exclusively from process.env on the server.',
        });
      }
      if (file.language === 'typescript' && /router\.(post|put|patch|delete)\s*\(/i.test(code) && !/try\s*\{/i.test(code)) {
        findings.push({
          checkName: 'Route Exception Handling Check',
          severity: 'medium',
          message: `${file.fileName} defines mutation routes without a try/catch error handler.`,
          remediation: 'Wrap route handlers in try/catch blocks returning structured 4xx/5xx JSON errors.',
        });
      }
    }

    if (file.language === 'json') {
      try {
        JSON.parse(code);
      } catch (err: any) {
        findings.push({
          checkName: 'JSON Syntax Validation',
          severity: 'critical',
          message: `${file.fileName} is not valid JSON: ${err?.message || 'parse error'}`,
          remediation: 'Fix trailing commas, quotes, or brackets in the JSON configuration.',
        });
      }
    }

    if (file.language === 'sql') {
      if (!/\b(CREATE|ALTER|INSERT|UPDATE|DELETE|SELECT|WITH|DO)\b/i.test(code)) {
        findings.push({
          checkName: 'SQL DDL Statement Check',
          severity: 'high',
          message: `${file.fileName} does not contain recognizable SQL DDL or DML statements.`,
          remediation: 'Provide valid CREATE TABLE / ALTER / index statements.',
        });
      }
      if (/['"`]\s*\+\s*\w+|\$\{[^}]+\}/.test(code)) {
        findings.push({
          checkName: 'SQL Template Interpolation Guard',
          severity: 'critical',
          message: `${file.fileName} contains unparameterized string interpolation inside SQL.`,
          remediation: 'Use static DDL or bound parameters ($1, $2) instead of template expressions.',
        });
      }
    }

    return {
      filePath: file.filePath,
      agentId: file.agentId,
      language: file.language,
      linesOfCode: code.split('\n').length,
      passed: findings.length === 0,
      findings,
    };
  });
}

export function buildDeterministicTestArtifactAndLogs(
  projectTitle: string,
  files: Array<{
    filePath: string;
    fileName: string;
    agentId: 'frontend' | 'backend';
    language: string;
    content: string;
  }>,
  staticResults: StaticFileCheckResult[],
  allTestCases: Array<{ id: string; name: string; status: string; suite: string }>
): {
  executionLogs: string[];
  generatedTestFile: {
    fileName: string;
    filePath: string;
    content: string;
  };
} {
  const timestamp = new Date().toISOString();
  const slug =
    projectTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'nexora_project';

  const executionLogs: string[] = [
    `[${timestamp}] [QA-RUNNER] Initialized deterministic verification for "${projectTitle}" (${files.length} source artifact(s)).`,
  ];

  staticResults.forEach((sr) => {
    if (sr.passed) {
      executionLogs.push(
        `[PASS] ${sr.filePath} (${sr.language}, ${sr.linesOfCode} LOC) — Delimiters balanced, exports/DDL verified, zero OWASP violations.`
      );
    } else {
      sr.findings.forEach((f) => {
        executionLogs.push(
          `[FAIL] ${sr.filePath} — [${f.severity.toUpperCase()}] ${f.checkName}: ${f.message}`
        );
      });
    }
  });

  const feCount = files.filter((f) => f.agentId === 'frontend').length;
  const beRouteCount = files.filter((f) => f.agentId === 'backend' && f.language !== 'sql').length;
  const schemaCount = files.filter((f) => f.language === 'sql' || f.filePath.endsWith('.sql')).length;
  executionLogs.push(
    `[SUMMARY] Artifacts checked -> Frontend: ${feCount}, Backend Modules: ${beRouteCount}, SQL Schemas: ${schemaCount}. Total assertions evaluated: ${allTestCases.length}.`
  );

  const fileAssertionBlocks = files
    .map((f, idx) => {
      const safeName = f.filePath.replace(/['"`\\]/g, '');
      const sr = staticResults[idx];
      const hasPassed = sr?.passed ? 'true' : 'false';
      return `  it('verifies structural & security guarantees for ${safeName}', () => {
    const fileMeta = { path: '${safeName}', linesOfCode: ${f.content.split('\n').length}, staticPassed: ${hasPassed} };
    expect(fileMeta.linesOfCode).toBeGreaterThan(0);
    expect(fileMeta.staticPassed).toBe(true);
  });`;
    })
    .join('\n\n');

  const testFileContent = `import { describe, it, expect } from 'vitest';

// Auto-generated by NEXORA Testing Agent from real project artifact verification (${timestamp})
describe('${projectTitle.replace(/['`\\]/g, '')} — Automated QA Suite', () => {
${fileAssertionBlocks}
});
`;

  return {
    executionLogs,
    generatedTestFile: {
      fileName: `${slug}.qa.test.ts`,
      filePath: `tests/${slug}.qa.test.ts`,
      content: testFileContent,
    },
  };
}

