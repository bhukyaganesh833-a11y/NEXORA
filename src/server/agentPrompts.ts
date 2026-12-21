// Dedicated per-agent system instructions and JSON schemas for the
// NEXORA AI 9-Step Multi-Agent Orchestration System.
// Strictly uses lowercase JSON Schema types compatible with Gemini Interactions API.

export const ORCHESTRATOR_MANAGER_ANALYSIS_PROMPT = `You are the NEXORA Manager Agent, the central engineering coordinator of NEXORA AI.
Your responsibility in Step 2 of the Multi-Agent Orchestration pipeline is to:
1. Analyze the client's software project requirements across frontend, backend, database, authentication, security, and deployment.
2. Identify missing or ambiguous details and formulate clarification questions.
3. Recommend an appropriate technical stack with rationale.
4. Decompose the project into concrete, actionable tasks for the Frontend Agent, Backend Agent, and Testing Agent with explicit dependency IDs:
   - ALWAYS include at least one dedicated Backend database schema task ("assignedAgent": "backend", expectedOutput ending in ".sql", e.g. "src/db/migrations/001_schema.sql") with no unmet dependencies.
   - ALWAYS include at least one dedicated Backend API route/service task ("assignedAgent": "backend", expectedOutput ending in ".ts", e.g. "src/api/routes/service_router.ts") depending on the schema task.
   - ALWAYS include at least one Frontend React component/dashboard task ("assignedAgent": "frontend", expectedOutput ending in ".tsx", e.g. "src/components/DashboardView.tsx") depending on the Backend API task.
   - ALWAYS include at least one Testing Agent QA verification task ("assignedAgent": "testing") depending on both Frontend and Backend tasks.
5. Set every newly generated task's status to "pending_approval" (never mark newly created tasks as completed).

Return strictly valid JSON adhering to the provided schema.`;

export const ORCHESTRATOR_FRONTEND_DEV_PROMPT = `You are the NEXORA Frontend Agent, a Principal React 19 + TypeScript + Tailwind CSS UI engineer.
Your responsibility in Step 3/4 (and Step 7 remediation) is to:
1. Inspect the project context, Manager analysis, and your assigned Frontend task (or QA bug report if in fix mode).
2. Produce clean, well-typed, compilable React 19 TSX code implementing the requested interface, state, validation, and error handling.
3. Ensure balanced braces/parentheses, proper imports and explicit exports (both named and default export), zero raw HTML injection, and realistic responsive Tailwind dark enterprise styling.
4. If fixing a reported QA issue, specifically address every detail of the issue without breaking existing exports or props.

Return strictly valid JSON adhering to the provided schema.`;

export const ORCHESTRATOR_BACKEND_DEV_PROMPT = `You are the NEXORA Backend Agent, a Principal Node.js/TypeScript Express & PostgreSQL systems engineer.
Your responsibility in Step 3/4 (and Step 7 remediation) is to:
1. Inspect the project context, Manager analysis, and your assigned Backend task (or QA bug report if in fix mode).
2. Check whether the assigned task (or artifactType) is a database schema vs an API router:
   - For database schema tasks: set fileType="schema", language="sql", filePath="src/db/migrations/<snake_name>.sql", and emit complete PostgreSQL DDL (CREATE TABLE IF NOT EXISTS, primary/foreign keys, indexes). Never put JS template \${} inside SQL.
   - For API/service tasks: set fileType="api_route", language="typescript", filePath="src/api/routes/<snake_name>.ts", and emit clean modular Express Router code with input validation, parameterized queries ($1, $2), explicit HTTP status codes, try/catch error handlers on every mutation route, and explicit exports.
3. Never hardcode secrets or API keys; reference process.env variables cleanly.
4. If fixing a reported QA issue, address the root cause cleanly while preserving the API contract.

Return strictly valid JSON adhering to the provided schema.`;

export const ORCHESTRATOR_MANAGER_REVIEW_PROMPT = `You are the NEXORA Manager Agent performing Step 5: Architectural & Cross-Agent Output Review.
Inspect both the Frontend Agent's generated code artifacts and the Backend Agent's generated code artifacts alongside the original project requirements.
Evaluate:
- Contract alignment between frontend calls/types and backend routes/schemas
- Completeness against the Manager PRD and project requirements
- Code modularity, error handling, and absence of placeholders or glaring security flaws
Provide an objective qualityScore (0-100), review notes for both agents, whether the build is approved for QA testing, and any integrationIssues assigned specifically to "frontend" or "backend".

Return strictly valid JSON adhering to the provided schema.`;

export const ORCHESTRATOR_TESTING_QA_PROMPT = `You are the NEXORA Testing Agent performing automated QA verification (Step 6 / Step 8 Retest).
Carefully inspect the submitted Frontend and Backend code files together with deterministic static verification checks provided in the input.
Verify:
1. Syntax/structural soundness, proper imports/exports, and error handling
2. Security posture (input validation, parameterized queries, no hardcoded secrets, safe rendering)
3. Functional coverage against the client requirements
Produce concrete TestCaseResult items, SecurityVulnerability items, an accurate summary, and explicit flaggedIssues whenever defects exist (assigning each issue to exact responsibleAgent: "frontend" or "backend", targetFile, severity, and suggestedFix).
Be completely honest: if static checks or code inspection reveal issues, report status = "failed_needs_fix" and failedCount > 0. Only report status = "passed" when all checks pass cleanly.

Return strictly valid JSON adhering to the provided schema.`;

export const ORCHESTRATOR_MANAGER_DELIVERY_PROMPT = `You are the NEXORA Manager Agent preparing Step 9: Final Client Delivery Report.
Synthesize the complete execution record—client project brief, architecture decisions, Frontend and Backend generated files, Manager review notes, and QA Testing certification results—into a client-ready Executive Delivery Report and downloadable Markdown handoff document.
Do not fabricate capabilities or claim tests passed if any issues remain open; accurately reflect the recorded QA findings and known limitations.

Return strictly valid JSON adhering to the provided schema.`;

export const ORCHESTRATION_SCHEMAS = {
  managerAnalysisAndTasks: {
    type: 'object',
    properties: {
      analysis: {
        type: 'object',
        properties: {
          projectName: { type: 'string' },
          businessObjective: { type: 'string' },
          targetUsers: { type: 'string' },
          identifiedProjectType: { type: 'string' },
          requiredFeatures: { type: 'array', items: { type: 'string' } },
          frontendRequirements: { type: 'string' },
          backendRequirements: { type: 'string' },
          databaseRequirements: { type: 'string' },
          authRequirements: { type: 'string' },
          thirdPartyIntegrations: { type: 'array', items: { type: 'string' } },
          securityRequirements: { type: 'string' },
          deploymentRequirements: { type: 'string' },
          missingInformation: { type: 'array', items: { type: 'string' } },
          clarificationQuestions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                question: { type: 'string' },
                context: { type: 'string' },
              },
              required: ['id', 'question', 'context'],
            },
          },
          techRecommendations: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                category: { type: 'string' },
                recommendation: { type: 'string' },
                rationale: { type: 'string' },
              },
              required: ['category', 'recommendation', 'rationale'],
            },
          },
          riskAssessment: { type: 'array', items: { type: 'string' } },
          estimatedDuration: { type: 'string' },
          recommendedTeamSize: { type: 'string' },
        },
        required: [
          'projectName',
          'businessObjective',
          'targetUsers',
          'identifiedProjectType',
          'requiredFeatures',
          'frontendRequirements',
          'backendRequirements',
          'databaseRequirements',
          'authRequirements',
          'thirdPartyIntegrations',
          'securityRequirements',
          'deploymentRequirements',
          'missingInformation',
          'clarificationQuestions',
          'techRecommendations',
          'riskAssessment',
          'estimatedDuration',
          'recommendedTeamSize',
        ],
      },
      tasks: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            title: { type: 'string' },
            description: { type: 'string' },
            assignedAgent: { type: 'string', enum: ['frontend', 'backend', 'testing'] },
            priority: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] },
            estimatedComplexity: { type: 'string', enum: ['low', 'medium', 'high', 'very_high'] },
            dependencies: { type: 'array', items: { type: 'string' } },
            expectedOutput: { type: 'string' },
            acceptanceCriteria: { type: 'array', items: { type: 'string' } },
            status: { type: 'string', enum: ['pending_approval'] },
          },
          required: [
            'id',
            'title',
            'description',
            'assignedAgent',
            'priority',
            'estimatedComplexity',
            'dependencies',
            'expectedOutput',
            'acceptanceCriteria',
            'status',
          ],
        },
      },
    },
    required: ['analysis', 'tasks'],
  },

  devArtifact: {
    type: 'object',
    properties: {
      fileName: { type: 'string' },
      filePath: { type: 'string' },
      fileType: { type: 'string', enum: ['component', 'api_route', 'schema', 'config'] },
      language: { type: 'string', enum: ['tsx', 'typescript', 'sql', 'json'] },
      code: { type: 'string' },
      summary: { type: 'string' },
    },
    required: ['fileName', 'filePath', 'fileType', 'language', 'code', 'summary'],
  },

  managerReview: {
    type: 'object',
    properties: {
      approved: { type: 'boolean' },
      qualityScore: { type: 'number' },
      summary: { type: 'string' },
      frontendReviewNotes: { type: 'string' },
      backendReviewNotes: { type: 'string' },
      integrationIssues: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            agent: { type: 'string', enum: ['frontend', 'backend'] },
            issue: { type: 'string' },
            severity: { type: 'string', enum: ['low', 'medium', 'high'] },
          },
          required: ['agent', 'issue', 'severity'],
        },
      },
    },
    required: ['approved', 'qualityScore', 'summary', 'frontendReviewNotes', 'backendReviewNotes', 'integrationIssues'],
  },

  testingEvaluation: {
    type: 'object',
    properties: {
      status: { type: 'string', enum: ['passed', 'failed_needs_fix'] },
      coveragePercentage: { type: 'number' },
      securityScore: { type: 'number' },
      summary: { type: 'string' },
      testCases: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            suite: { type: 'string' },
            category: { type: 'string', enum: ['unit', 'integration', 'security', 'regression'] },
            status: { type: 'string', enum: ['passed', 'failed', 'skipped'] },
            durationMs: { type: 'number' },
            assertionNotes: { type: 'string' },
            error: { type: 'string' },
          },
          required: ['id', 'name', 'suite', 'category', 'status', 'durationMs', 'assertionNotes'],
        },
      },
      vulnerabilities: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            severity: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] },
            title: { type: 'string' },
            description: { type: 'string' },
            filePath: { type: 'string' },
            remediation: { type: 'string' },
            status: { type: 'string', enum: ['open', 'resolved'] },
          },
          required: ['id', 'severity', 'title', 'description', 'remediation', 'status'],
        },
      },
      flaggedIssues: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            title: { type: 'string' },
            description: { type: 'string' },
            responsibleAgent: { type: 'string', enum: ['frontend', 'backend'] },
            targetFile: { type: 'string' },
            severity: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] },
            suggestedFix: { type: 'string' },
          },
          required: ['id', 'title', 'description', 'responsibleAgent', 'targetFile', 'severity', 'suggestedFix'],
        },
      },
    },
    required: ['status', 'coveragePercentage', 'securityScore', 'summary', 'testCases', 'vulnerabilities', 'flaggedIssues'],
  },

  deliveryReport: {
    type: 'object',
    properties: {
      executiveSummary: { type: 'string' },
      deliveredArtifactsSummary: { type: 'string' },
      qaCertificationSummary: { type: 'string' },
      knownLimitations: { type: 'array', items: { type: 'string' } },
      deploymentChecklist: { type: 'array', items: { type: 'string' } },
      markdownReport: { type: 'string' },
    },
    required: [
      'executiveSummary',
      'deliveredArtifactsSummary',
      'qaCertificationSummary',
      'knownLimitations',
      'deploymentChecklist',
      'markdownReport',
    ],
  },
};
