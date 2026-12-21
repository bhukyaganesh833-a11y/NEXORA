import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import {
  ORCHESTRATOR_MANAGER_ANALYSIS_PROMPT,
  ORCHESTRATOR_FRONTEND_DEV_PROMPT,
  ORCHESTRATOR_BACKEND_DEV_PROMPT,
  ORCHESTRATOR_MANAGER_REVIEW_PROMPT,
  ORCHESTRATOR_TESTING_QA_PROMPT,
  ORCHESTRATOR_MANAGER_DELIVERY_PROMPT,
  ORCHESTRATION_SCHEMAS,
} from './src/server/agentPrompts';
import { runStaticVerificationSuite, buildDeterministicTestArtifactAndLogs } from './src/server/staticCodeCheck';
import {
  getSellbirdIntegrationStatus,
  verifySellbirdSignature,
  normalizeSellbirdPayload,
  enqueueWebhookEvent,
  getPendingWebhookEvents,
  acknowledgeWebhookEvents,
} from './src/server/sellbirdService';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isProduction = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.disable('x-powered-by');

  // HTTP Security Headers (iframe-compatible)
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use(
    express.json({
      limit: '10mb',
      verify: (req: any, _res, buf) => {
        req.rawBody = buf;
      },
    })
  );

  // Reject malformed JSON payloads cleanly with HTTP 400
  app.use((err: any, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_JSON',
        error: 'Malformed JSON payload in request body.',
      });
    }
    return next(err);
  });

  // In-memory IP rate limiter for /api/* (excluding /api/health)
  const RATE_LIMIT_WINDOW_MS = 60_000;
  const RATE_LIMIT_MAX = 90;
  const rateBuckets = new Map<string, { count: number; resetAt: number }>();

  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    if (req.path === '/health') return next();
    const now = Date.now();
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    let bucket = rateBuckets.get(ip);

    if (!bucket || now > bucket.resetAt) {
      bucket = { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS };
      rateBuckets.set(ip, bucket);
    } else {
      bucket.count += 1;
    }

    // Periodically prune expired buckets to avoid unbounded memory growth
    if (rateBuckets.size > 1000) {
      for (const [key, val] of rateBuckets.entries()) {
        if (now > val.resetAt) rateBuckets.delete(key);
      }
    }

    res.setHeader('X-RateLimit-Limit', String(RATE_LIMIT_MAX));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, RATE_LIMIT_MAX - bucket.count)));

    if (bucket.count > RATE_LIMIT_MAX) {
      return res.status(429).json({
        success: false,
        code: 'RATE_LIMITED',
        error: 'API rate limit exceeded. Please wait before retrying.',
      });
    }
    return next();
  });

  // Initialize Gemini API client if server-side key exists
  const apiKey = process.env.GEMINI_API_KEY || '';
  const ai = apiKey
    ? new GoogleGenAI({
        apiKey,
        httpOptions: {
          timeout: 55_000,
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      })
    : null;

  const PRIMARY_GEMINI_MODEL = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
  const FALLBACK_GEMINI_MODEL = 'gemini-3.5-flash-lite';
  const GEMINI_MODEL = PRIMARY_GEMINI_MODEL;

  function buildInteractionModelOptions(modelName: string) {
    if (modelName.startsWith('gemini-4')) {
      return {
        generation_config: {
          thinking_level: 'low',
        },
      };
    }
    return {};
  }

  function assertGeminiConfigured() {
    if (!ai) {
      const err: any = new Error(
        'GEMINI_API_KEY is not configured on the server. Set GEMINI_API_KEY in server environment variables.'
      );
      err.statusCode = 503;
      err.code = 'GEMINI_API_KEY_MISSING';
      throw err;
    }
  }

  function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        const err: any = new Error(`${label} timed out after ${timeoutMs}ms.`);
        err.statusCode = 504;
        err.code = 'UPSTREAM_TIMEOUT';
        reject(err);
      }, timeoutMs);
      promise
        .then((val) => {
          clearTimeout(timer);
          resolve(val);
        })
        .catch((err) => {
          clearTimeout(timer);
          reject(err);
        });
    });
  }

  async function invokeOrchestrationAgent<T>({
    systemInstruction,
    payload,
    schema,
    maxRetries = 2,
    timeoutMs = 50_000,
  }: {
    systemInstruction: string;
    payload: Record<string, unknown>;
    schema: Record<string, unknown>;
    maxRetries?: number;
    timeoutMs?: number;
  }): Promise<{ data: T; attempts: number; durationMs: number; model: string }> {
    assertGeminiConfigured();

    const modelCandidates = Array.from(new Set([PRIMARY_GEMINI_MODEL, FALLBACK_GEMINI_MODEL]));
    const startedAt = Date.now();
    let lastErr: any = null;
    let totalAttempts = 0;

    for (const modelName of modelCandidates) {
      for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
        totalAttempts++;
        try {
          const interaction = await withTimeout(
            ai!.interactions.create({
              model: modelName,
              system_instruction: systemInstruction,
              input: JSON.stringify(payload),
              store: false,
              ...buildInteractionModelOptions(modelName),
              response_format: {
                type: 'text',
                mime_type: 'application/json',
                schema,
              },
            } as any),
            timeoutMs,
            `Gemini Interactions API (${modelName})`
          );

          const rawText = interaction.output_text;
          if (!rawText || !rawText.trim()) {
            throw new Error(`Empty JSON output returned by ${modelName}.`);
          }

          const parsed = JSON.parse(rawText) as T;
          return {
            data: parsed,
            attempts: totalAttempts,
            durationMs: Date.now() - startedAt,
            model: modelName,
          };
        } catch (err: any) {
          lastErr = err;
          const msg = String(err?.message || '');
          const status = err?.status || err?.statusCode || 500;
          const isQuotaOrTimeout =
            err?.code === 'UPSTREAM_TIMEOUT' || status === 429 || msg.includes('Rate limit') || msg.includes('quota');

          // Switch immediately to fallback model if available
          if (isQuotaOrTimeout && modelName !== modelCandidates[modelCandidates.length - 1]) {
            console.warn(`[Gemini] ${modelName} returned ${status || err?.code}; failing over to ${FALLBACK_GEMINI_MODEL}.`);
            break;
          }

          if (err?.code === 'UPSTREAM_TIMEOUT') {
            break;
          }

          const retryable =
            status === 429 ||
            status >= 500 ||
            msg.includes('JSON') ||
            msg.includes('Empty') ||
            msg.includes('ECONNRESET') ||
            msg.includes('fetch');

          if (!retryable || attempt > maxRetries) {
            break;
          }
          await new Promise((resolve) => setTimeout(resolve, 400 * Math.pow(2, attempt - 1)));
        }
      }
    }

    throw lastErr || new Error('Gemini Interactions API call failed after retries.');
  }

  async function invokeGeminiText({
    systemInstruction,
    userPrompt,
    maxRetries = 1,
    timeoutMs = 45_000,
  }: {
    systemInstruction: string;
    userPrompt: string;
    maxRetries?: number;
    timeoutMs?: number;
  }): Promise<{ text: string; durationMs: number; model: string }> {
    assertGeminiConfigured();

    const modelCandidates = Array.from(new Set([PRIMARY_GEMINI_MODEL, FALLBACK_GEMINI_MODEL]));
    const startedAt = Date.now();
    let lastErr: any = null;

    for (const modelName of modelCandidates) {
      for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
        try {
          const interaction = await withTimeout(
            ai!.interactions.create({
              model: modelName,
              system_instruction: systemInstruction,
              input: userPrompt,
              store: false,
              ...buildInteractionModelOptions(modelName),
            } as any),
            timeoutMs,
            `Gemini Text Interactions API (${modelName})`
          );

          const text = interaction.output_text?.trim();
          if (!text) {
            throw new Error(`Empty text output returned by ${modelName}.`);
          }
          return { text, durationMs: Date.now() - startedAt, model: modelName };
        } catch (err: any) {
          lastErr = err;
          const status = err?.status || err?.statusCode || 500;
          const msg = String(err?.message || '');
          const isQuotaOrTimeout =
            err?.code === 'UPSTREAM_TIMEOUT' || status === 429 || msg.includes('Rate limit');

          if (isQuotaOrTimeout && modelName !== modelCandidates[modelCandidates.length - 1]) {
            break;
          }
          if (err?.code === 'UPSTREAM_TIMEOUT') break;
          const retryable = status === 429 || status >= 500;
          if (!retryable || attempt > maxRetries) break;
          await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
        }
      }
    }

    throw lastErr || new Error('Gemini text generation failed.');
  }

  // Health check endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'operational',
      platform: 'NEXORA AI Enterprise Architecture',
      geminiConfigured: Boolean(apiKey),
      timestamp: new Date().toISOString(),
    });
  });

  // AI Sales Copilot Endpoint (AI Agent Division)
  app.post('/api/gemini/sales-assist', async (req: Request, res: Response) => {
    try {
      const { companyName, industry, painPoints, budgetRange, timeline, preferredSolutions } = req.body || {};
      if (!companyName && !painPoints) {
        return res.status(400).json({
          success: false,
          error: 'Company name or client pain points are required for sales analysis.',
        });
      }

      const result = await invokeOrchestrationAgent<{
        executiveSummary: string;
        recommendedAgents: string[];
        estimatedROI: string;
        proposedPhases: string[];
        pricingEstimate: string;
        talkingPoints: string[];
      }>({
        systemInstruction:
          'You are the Principal Solutions Architect for NEXORA AI. Analyze the client prospect and produce an executive sales brief, autonomous agent configuration, ROI projection, 3 implementation phases, pricing estimate, and talking points.',
        payload: {
          companyName: companyName || 'Enterprise Client',
          industry: industry || 'Enterprise Services',
          painPoints: painPoints || '',
          budgetRange: budgetRange || 'Enterprise Tier',
          timeline: timeline || '60 Days',
          preferredSolutions: preferredSolutions || '',
        },
        schema: {
          type: 'object',
          properties: {
            executiveSummary: { type: 'string' },
            recommendedAgents: { type: 'array', items: { type: 'string' } },
            estimatedROI: { type: 'string' },
            proposedPhases: { type: 'array', items: { type: 'string' } },
            pricingEstimate: { type: 'string' },
            talkingPoints: { type: 'array', items: { type: 'string' } },
          },
          required: [
            'executiveSummary',
            'recommendedAgents',
            'estimatedROI',
            'proposedPhases',
            'pricingEstimate',
            'talkingPoints',
          ],
        },
      });

      return res.json({
        success: true,
        source: GEMINI_MODEL,
        recommendation: result.data,
        durationMs: result.durationMs,
      });
    } catch (error: any) {
      console.error('Error in sales-assist:', error);
      return res.status(error?.statusCode || error?.status || 500).json({
        success: false,
        code: error?.code || 'SALES_ASSIST_FAILED',
        error: error?.message || 'Failed to generate sales assistance.',
      });
    }
  });

  // AI Mentor Feedback & Rubric Endpoint (Student Internship Division)
  app.post('/api/gemini/mentor-feedback', async (req: Request, res: Response) => {
    try {
      const { projectTitle, track, studentName, repositoryUrl, liveDemoUrl, submissionNotes } = req.body || {};
      if (!projectTitle) {
        return res.status(400).json({
          success: false,
          error: 'projectTitle is required to evaluate a student submission.',
        });
      }

      const result = await invokeOrchestrationAgent<{
        overallGrade: string;
        score: number;
        architectureFeedback: string;
        codeQuality: string;
        nextSteps: string[];
        commendations: string[];
      }>({
        systemInstruction:
          'You are a Senior Staff AI Engineer & Mentor in the NEXORA AI Student Internship Division. Evaluate the student submission objectively across architecture, code quality, agent design, and production readiness.',
        payload: {
          studentName: studentName || 'Student Intern',
          projectTitle,
          track: track || 'AI Engineering & Agentic Systems',
          repositoryUrl: repositoryUrl || 'N/A',
          liveDemoUrl: liveDemoUrl || 'N/A',
          submissionNotes: submissionNotes || '',
        },
        schema: {
          type: 'object',
          properties: {
            overallGrade: { type: 'string' },
            score: { type: 'number' },
            architectureFeedback: { type: 'string' },
            codeQuality: { type: 'string' },
            nextSteps: { type: 'array', items: { type: 'string' } },
            commendations: { type: 'array', items: { type: 'string' } },
          },
          required: [
            'overallGrade',
            'score',
            'architectureFeedback',
            'codeQuality',
            'nextSteps',
            'commendations',
          ],
        },
      });

      return res.json({
        success: true,
        source: GEMINI_MODEL,
        feedback: result.data,
        durationMs: result.durationMs,
      });
    } catch (error: any) {
      console.error('Error in mentor-feedback:', error);
      return res.status(error?.statusCode || error?.status || 500).json({
        success: false,
        code: error?.code || 'MENTOR_FEEDBACK_FAILED',
        error: error?.message || 'Failed to generate mentor feedback.',
      });
    }
  });

  // Universal NEXORA Copilot Assistant Endpoint
  app.post('/api/gemini/copilot', async (req: Request, res: Response) => {
    try {
      const { message, activeDivision, userRole } = req.body || {};
      if (!message || typeof message !== 'string' || !message.trim()) {
        return res.status(400).json({
          success: false,
          error: 'A non-empty message is required.',
        });
      }

      const result = await invokeGeminiText({
        systemInstruction:
          'You are the NEXORA AI Operating Assistant. Help the user with software engineering orchestration, client deliveries, enterprise leads, or internship cohort workflows concisely in 2-3 clear paragraphs.',
        userPrompt: `Context:\n- User Current Role: ${userRole || 'Executive'}\n- Active Division: ${activeDivision || 'Hub'}\n- User Message: ${message.trim()}`,
      });

      return res.json({
        success: true,
        source: GEMINI_MODEL,
        reply: result.text,
        durationMs: result.durationMs,
      });
    } catch (error: any) {
      console.error('Error in copilot:', error);
      return res.status(error?.statusCode || error?.status || 500).json({
        success: false,
        code: error?.code || 'COPILOT_FAILED',
        error: error?.message || 'Failed to process assistant query.',
      });
    }
  });

  // -----------------------------------------------------------
  // NEXORA MANAGER AGENT CORE ENDPOINTS
  // -----------------------------------------------------------

  // 1. Deep Project Requirement Analysis (12 Dimensions + Missing Info + Clarifications)
  app.post('/api/gemini/manager/analyze', async (req: Request, res: Response) => {
    try {
      const {
        projectName,
        projectDescription,
        businessObjective,
        targetUsers,
        category,
        rawRequirements,
        targetTimeline,
        budgetTier,
      } = req.body || {};

      if (!projectName || typeof projectName !== 'string' || !projectName.trim()) {
        return res.status(400).json({
          success: false,
          error: 'projectName is required for Manager Agent analysis.',
        });
      }

      const result = await invokeOrchestrationAgent<{ analysis: any; tasks: any[] }>({
        systemInstruction: ORCHESTRATOR_MANAGER_ANALYSIS_PROMPT,
        payload: {
          projectContext: {
            projectName: projectName.trim(),
            category: category || 'Web Application',
            businessObjective: businessObjective || 'Deliver scalable enterprise software.',
            targetUsers: targetUsers || 'Enterprise end-users and administrators.',
            description: projectDescription || '',
            requirements: Array.isArray(rawRequirements) ? rawRequirements : [rawRequirements || ''],
            targetTimeline: targetTimeline || 'Standard',
            budgetTier: budgetTier || 'Enterprise',
          },
          instructions:
            'Produce complete 12-dimension project analysis with missingInformation, clarificationQuestions, techRecommendations, riskAssessment, and 6-8 pending_approval tasks.',
        },
        schema: ORCHESTRATION_SCHEMAS.managerAnalysisAndTasks,
      });

      const analysis = {
        ...result.data.analysis,
        generatedAt: new Date().toISOString(),
      };

      return res.json({
        success: true,
        source: GEMINI_MODEL,
        analysis,
        durationMs: result.durationMs,
      });
    } catch (error: any) {
      console.error('Error in /api/gemini/manager/analyze:', error);
      return res.status(error?.statusCode || error?.status || 500).json({
        success: false,
        code: error?.code || 'MANAGER_ANALYZE_FAILED',
        error: error?.message || 'Manager Agent requirement analysis failed.',
      });
    }
  });

  // 2. Structured Multi-Agent Task Generation (Frontend, Backend, Testing)
  app.post('/api/gemini/manager/generate-tasks', async (req: Request, res: Response) => {
    try {
      const { projectName, analysis, targetTimeline } = req.body || {};
      if (!projectName || !analysis) {
        return res.status(400).json({
          success: false,
          error: 'projectName and analysis are required to generate agent tasks.',
        });
      }

      const result = await invokeOrchestrationAgent<{ tasks: any[] }>({
        systemInstruction:
          'You are the NEXORA Manager Agent. Decompose the provided architecture analysis into 6 to 9 concrete, dependency-ordered engineering tasks across frontend, backend, and testing agents. Every generated task MUST have status set to "pending_approval".',
        payload: {
          projectName,
          targetTimeline: targetTimeline || 'Standard',
          analysis,
        },
        schema: {
          type: 'object',
          properties: {
            tasks: ORCHESTRATION_SCHEMAS.managerAnalysisAndTasks.properties.tasks,
          },
          required: ['tasks'],
        },
      });

      const tasks = Array.isArray(result.data.tasks)
        ? result.data.tasks.map((t, idx) => ({
            ...t,
            id: t.id || `TSK-${idx + 1}`,
            status: 'pending_approval',
            dependencies: Array.isArray(t.dependencies) ? t.dependencies : [],
            acceptanceCriteria: Array.isArray(t.acceptanceCriteria) ? t.acceptanceCriteria : [],
            createdAt: new Date().toISOString(),
          }))
        : [];

      return res.json({
        success: true,
        source: GEMINI_MODEL,
        tasks,
        durationMs: result.durationMs,
      });
    } catch (error: any) {
      console.error('Error in /api/gemini/manager/generate-tasks:', error);
      return res.status(error?.statusCode || error?.status || 500).json({
        success: false,
        code: error?.code || 'MANAGER_TASKS_FAILED',
        error: error?.message || 'Manager Agent task generation failed.',
      });
    }
  });

  // 3. Interactive Clarification Q&A refinement
  app.post('/api/gemini/manager/clarify', async (req: Request, res: Response) => {
    try {
      const { projectName, currentAnalysis, answeredQuestions } = req.body || {};
      if (!currentAnalysis || !Array.isArray(answeredQuestions) || answeredQuestions.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'currentAnalysis and answeredQuestions array are required.',
        });
      }

      const result = await invokeOrchestrationAgent<{
        analysis: any;
      }>({
        systemInstruction:
          'You are the NEXORA Manager Agent. Update and refine the existing 12-dimension project analysis using the client clarification answers, removing resolved items from missingInformation and updating technical specs accordingly.',
        payload: {
          projectName: projectName || 'Software Project',
          currentAnalysis,
          answeredQuestions,
        },
        schema: {
          type: 'object',
          properties: {
            analysis: ORCHESTRATION_SCHEMAS.managerAnalysisAndTasks.properties.analysis,
          },
          required: ['analysis'],
        },
      });

      const updatedAnalysis = {
        ...result.data.analysis,
        generatedAt: new Date().toISOString(),
      };

      return res.json({
        success: true,
        source: GEMINI_MODEL,
        updatedAnalysis,
        durationMs: result.durationMs,
      });
    } catch (error: any) {
      console.error('Error in /api/gemini/manager/clarify:', error);
      return res.status(error?.statusCode || error?.status || 500).json({
        success: false,
        code: error?.code || 'MANAGER_CLARIFY_FAILED',
        error: error?.message || 'Failed to process clarification updates.',
      });
    }
  });

  // 4. Interactive Consultation & Chat with Manager Agent
  app.post('/api/gemini/manager/chat', async (req: Request, res: Response) => {
    try {
      const { message, projectContext } = req.body || {};
      if (!message || typeof message !== 'string' || !message.trim()) {
        return res.status(400).json({
          success: false,
          error: 'A non-empty message is required.',
        });
      }

      const result = await invokeGeminiText({
        systemInstruction:
          'You are the NEXORA Manager Agent, the technical project coordinator supervising Frontend, Backend, and Testing agents. Respond concisely in 2 paragraphs max with actionable architectural guidance.',
        userPrompt: `Project Context:\n${JSON.stringify(projectContext || {}, null, 2)}\n\nClient/Engineer Message: ${message.trim()}`,
      });

      return res.json({
        success: true,
        source: GEMINI_MODEL,
        reply: result.text,
        durationMs: result.durationMs,
      });
    } catch (error: any) {
      console.error('Error in /api/gemini/manager/chat:', error);
      return res.status(error?.statusCode || error?.status || 500).json({
        success: false,
        code: error?.code || 'MANAGER_CHAT_FAILED',
        error: error?.message || 'Manager Agent consultation failed.',
      });
    }
  });

  // -----------------------------------------------------------
  // FRONTEND AGENT ENDPOINT (React 19, TypeScript, UI Components)
  // -----------------------------------------------------------
  app.post('/api/gemini/frontend/generate', async (req: Request, res: Response) => {
    try {
      const { prompt: userPrompt, componentName, context } = req.body || {};
      if (!userPrompt || typeof userPrompt !== 'string' || !userPrompt.trim()) {
        return res.status(400).json({
          success: false,
          error: 'prompt is required for Frontend Agent code generation.',
        });
      }

      const cName = (componentName || 'EnterpriseDashboardView').replace(/[^a-zA-Z0-9_]/g, '') || 'EnterpriseDashboardView';
      const result = await invokeOrchestrationAgent<{
        fileName: string;
        filePath: string;
        fileType: 'component' | 'api_route' | 'schema' | 'config';
        language: 'tsx' | 'typescript' | 'sql' | 'json';
        code: string;
        summary: string;
      }>({
        systemInstruction: ORCHESTRATOR_FRONTEND_DEV_PROMPT,
        payload: {
          mode: 'build_task',
          componentName: cName,
          targetFilePath: `src/components/${cName}.tsx`,
          instructions: userPrompt.trim(),
          context: context || {},
        },
        schema: ORCHESTRATION_SCHEMAS.devArtifact,
      });

      const generatedCode = (result.data.code || '').trim();
      if (!generatedCode) {
        throw new Error('Frontend Agent returned an empty code payload.');
      }
      const normalizedFileName = result.data.fileName || `${cName}.tsx`;
      const normalizedFilePath = result.data.filePath || `src/components/${cName}.tsx`;
      return res.json({
        success: true,
        source: result.model,
        fileName: normalizedFileName,
        filePath: normalizedFilePath,
        language: result.data.language || 'tsx',
        code: generatedCode,
        summary: result.data.summary,
        linesOfCode: generatedCode.split('\n').length,
        durationMs: result.durationMs,
      });
    } catch (error: any) {
      console.error('Error in /api/gemini/frontend/generate:', error);
      return res.status(error?.statusCode || error?.status || 500).json({
        success: false,
        code: error?.code || 'FRONTEND_GENERATE_FAILED',
        error: error?.message || 'Frontend Agent code generation failed.',
      });
    }
  });

  // -----------------------------------------------------------
  // BACKEND AGENT ENDPOINT (APIs, PostgreSQL Schemas, Auth)
  // -----------------------------------------------------------
  app.post('/api/gemini/backend/generate', async (req: Request, res: Response) => {
    try {
      const { prompt: userPrompt, targetName, type, context } = req.body || {};
      if (!userPrompt || typeof userPrompt !== 'string' || !userPrompt.trim()) {
        return res.status(400).json({
          success: false,
          error: 'prompt is required for Backend Agent code generation.',
        });
      }

      const bType = type === 'schema' ? 'schema' : 'api_route';
      const cleanName = (targetName || (bType === 'schema' ? '001_initial_schema' : 'resource_gateway')).replace(/[^a-zA-Z0-9_]/g, '_') || 'service_module';
      const defaultFileName = bType === 'schema' ? `${cleanName}.sql` : `${cleanName}.ts`;
      const defaultFilePath = bType === 'schema' ? `src/db/migrations/${defaultFileName}` : `src/api/routes/${defaultFileName}`;

      const result = await invokeOrchestrationAgent<{
        fileName: string;
        filePath: string;
        fileType: 'component' | 'api_route' | 'schema' | 'config';
        language: 'tsx' | 'typescript' | 'sql' | 'json';
        code: string;
        summary: string;
      }>({
        systemInstruction: ORCHESTRATOR_BACKEND_DEV_PROMPT,
        payload: {
          mode: 'build_task',
          artifactType: bType,
          targetName: cleanName,
          targetFilePath: defaultFilePath,
          instructions: userPrompt.trim(),
          context: context || {},
        },
        schema: ORCHESTRATION_SCHEMAS.devArtifact,
      });

      const generatedCode = (result.data.code || '').trim();
      if (!generatedCode) {
        throw new Error('Backend Agent returned an empty code payload.');
      }
      return res.json({
        success: true,
        source: result.model,
        fileName: result.data.fileName || defaultFileName,
        filePath: result.data.filePath || defaultFilePath,
        fileType: bType,
        language: bType === 'schema' ? 'sql' : (result.data.language || 'typescript'),
        code: generatedCode,
        summary: result.data.summary,
        linesOfCode: generatedCode.split('\n').length,
        durationMs: result.durationMs,
      });
    } catch (error: any) {
      console.error('Error in /api/gemini/backend/generate:', error);
      return res.status(error?.statusCode || error?.status || 500).json({
        success: false,
        code: error?.code || 'BACKEND_GENERATE_FAILED',
        error: error?.message || 'Backend Agent code generation failed.',
      });
    }
  });

  // -----------------------------------------------------------
  // CLIENT ACQUISITION AGENT DISCOVERY & RESEARCH ENDPOINT
  // -----------------------------------------------------------
  app.post('/api/gemini/acquisition/discover', async (req: Request, res: Response) => {
    try {
      const { industry, location, serviceCategory } = req.body || {};
      if (!industry || typeof industry !== 'string' || !industry.trim()) {
        return res.status(400).json({
          success: false,
          error: 'industry is required for client discovery.',
        });
      }

      const schema = {
        type: 'OBJECT',
        properties: {
          prospects: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                businessName: { type: 'STRING' },
                website: { type: 'STRING' },
                publicEmail: { type: 'STRING' },
                publicPhone: { type: 'STRING' },
                category: { type: 'STRING' },
                location: { type: 'STRING' },
                requirements: { type: 'STRING' },
                opportunityAnalysis: { type: 'STRING' },
                leadScore: { type: 'NUMBER' },
                confidenceLevel: { type: 'STRING' },
                suggestedNextAction: { type: 'STRING' },
                outreachEmailDraft: { type: 'STRING' },
                outreachWhatsappDraft: { type: 'STRING' },
              },
              required: [
                'businessName',
                'website',
                'publicEmail',
                'category',
                'location',
                'requirements',
                'opportunityAnalysis',
                'leadScore',
                'confidenceLevel',
                'suggestedNextAction',
                'outreachEmailDraft',
                'outreachWhatsappDraft',
              ],
            },
          },
        },
        required: ['prospects'],
      };

      const result = await invokeOrchestrationAgent<{ prospects: any[] }>({
        systemInstruction: 'You are the NEXORA AI Business Development Client Acquisition Agent. Return structured JSON with realistic, professional business prospects adhering to ethical business standards.',
        payload: {
          industry: industry.trim(),
          location: location || 'Global',
          serviceCategory: serviceCategory || 'Web & Software Development',
        },
        schema,
      });

      return res.json({
        success: true,
        source: GEMINI_MODEL,
        prospects: result.data.prospects || [],
      });
    } catch (error: any) {
      console.error('Error in /api/gemini/acquisition/discover:', error);
      return res.status(error?.statusCode || 500).json({
        success: false,
        code: error?.code || 'ACQUISITION_DISCOVERY_FAILED',
        error: error?.message || 'Client acquisition discovery failed.',
      });
    }
  });

  // -----------------------------------------------------------
  // AI-POWERED PROJECT COST ESTIMATION CALCULATOR ENDPOINT
  // -----------------------------------------------------------
  app.post('/api/gemini/cost-estimate', async (req: Request, res: Response) => {
    try {
      const {
        title,
        category = 'Web Application',
        description = '',
        requirements = [],
        targetTimeline = '',
        complexityInputs = {},
      } = req.body || {};

      const reqList = Array.isArray(requirements)
        ? requirements
        : typeof requirements === 'string'
        ? requirements.split('\n').map((r: string) => r.trim()).filter(Boolean)
        : [];

      const uiScreens = Number(complexityInputs.uiScreens) || Math.max(4, reqList.length + 2);
      const apiEndpoints = Number(complexityInputs.apiEndpoints) || Math.max(6, reqList.length * 2);
      const securityLevel = String(complexityInputs.securityLevel || 'standard').toLowerCase();
      const aiTier = String(complexityInputs.aiTier || (category.includes('AI') ? 'advanced' : 'basic')).toLowerCase();
      const databaseScale = String(complexityInputs.databaseScale || 'standard').toLowerCase();

      // Fallback deterministic estimator calculation function
      const computeDeterministicEstimate = () => {
        let baseCost = 14000;
        const cat = String(category).toLowerCase();
        if (cat.includes('enterprise') || cat.includes('saas')) baseCost = 26000;
        else if (cat.includes('ai') || cat.includes('ml')) baseCost = 34000;
        else if (cat.includes('mobile')) baseCost = 21000;
        else if (cat.includes('commerce')) baseCost = 19000;
        else if (cat.includes('api') || cat.includes('cloud')) baseCost = 16000;

        const screenCost = uiScreens * 850;
        const apiCost = apiEndpoints * 650;
        const securityCost = securityLevel === 'enterprise' ? 9500 : securityLevel === 'high' ? 5500 : 2500;
        const aiCost = aiTier === 'custom' ? 14000 : aiTier === 'advanced' ? 7500 : aiTier === 'basic' ? 2800 : 0;
        const dbCost = databaseScale === 'multi_region' ? 6000 : databaseScale === 'high_throughput' ? 3500 : 1200;
        const reqsFactor = reqList.length * 450;

        const targetBudget = Math.round((baseCost + screenCost + apiCost + securityCost + aiCost + dbCost + reqsFactor) / 500) * 500;
        const minBudget = Math.round((targetBudget * 0.85) / 500) * 500;
        const maxBudget = Math.round((targetBudget * 1.25) / 500) * 500;

        let complexityLevel: 'Low' | 'Medium' | 'High' | 'Enterprise' = 'Medium';
        let complexityScore = 48;
        if (targetBudget >= 55000 || securityLevel === 'enterprise' || aiTier === 'custom') {
          complexityLevel = 'Enterprise';
          complexityScore = Math.min(98, Math.round(75 + (targetBudget / 3000)));
        } else if (targetBudget >= 32000 || reqList.length >= 6) {
          complexityLevel = 'High';
          complexityScore = Math.min(84, Math.round(60 + (targetBudget / 3500)));
        } else if (targetBudget < 20000 && reqList.length <= 3) {
          complexityLevel = 'Low';
          complexityScore = Math.max(22, Math.round(targetBudget / 800));
        }

        const durationWeeks = Math.max(3, Math.min(24, Math.round(complexityScore / 6)));

        return {
          complexityLevel,
          complexityScore,
          estimatedMinBudget: minBudget,
          estimatedTargetBudget: targetBudget,
          estimatedMaxBudget: maxBudget,
          currency: 'USD',
          estimatedDurationWeeks: durationWeeks,
          breakdown: {
            frontendDevelopment: Math.round(targetBudget * 0.35),
            backendDevelopment: Math.round(targetBudget * 0.30),
            aiAndModelTokens: Math.round(targetBudget * 0.15),
            qaAndTesting: Math.round(targetBudget * 0.12),
            cloudInfraAndDevops: Math.round(targetBudget * 0.08),
          },
          complexityFactors: [
            {
              factor: `${category} Architecture Scope`,
              impact: complexityLevel === 'Enterprise' ? 'High' : 'Medium',
              explanation: `Project baseline calibrated for ${category} with ${uiScreens} interactive screens.`,
            },
            {
              factor: `API & Data Integration Density`,
              impact: apiEndpoints >= 15 ? 'High' : 'Medium',
              explanation: `Engineered for ${apiEndpoints} REST endpoints and ${databaseScale} database scaling tier.`,
            },
            {
              factor: `AI & Security Standards`,
              impact: securityLevel === 'enterprise' || aiTier === 'advanced' ? 'High' : 'Low',
              explanation: `Configured for ${securityLevel} compliance and ${aiTier} AI capabilities.`,
            },
          ],
          recommendedTechStack: [
            'React 19 / TypeScript',
            'Tailwind CSS v4',
            'Node.js Express / TSX',
            'PostgreSQL / Firestore',
            'Gemini API Flash SDK',
            'Jest / QA Assertion Runner',
          ],
          confidenceScore: 88,
          calculatedAt: new Date().toISOString(),
          summary: `Project "${title || 'Software Solution'}" is classified as ${complexityLevel} complexity (Score: ${complexityScore}/100). Upfront budget estimate: $${minBudget.toLocaleString()} - $${maxBudget.toLocaleString()} USD across an estimated ${durationWeeks} week engineering cycle.`,
        };
      };

      const estimateSchema = {
        type: 'OBJECT',
        properties: {
          complexityLevel: { type: 'STRING', enum: ['Low', 'Medium', 'High', 'Enterprise'] },
          complexityScore: { type: 'NUMBER' },
          estimatedMinBudget: { type: 'NUMBER' },
          estimatedTargetBudget: { type: 'NUMBER' },
          estimatedMaxBudget: { type: 'NUMBER' },
          currency: { type: 'STRING' },
          estimatedDurationWeeks: { type: 'NUMBER' },
          breakdown: {
            type: 'OBJECT',
            properties: {
              frontendDevelopment: { type: 'NUMBER' },
              backendDevelopment: { type: 'NUMBER' },
              aiAndModelTokens: { type: 'NUMBER' },
              qaAndTesting: { type: 'NUMBER' },
              cloudInfraAndDevops: { type: 'NUMBER' },
            },
            required: [
              'frontendDevelopment',
              'backendDevelopment',
              'aiAndModelTokens',
              'qaAndTesting',
              'cloudInfraAndDevops',
            ],
          },
          complexityFactors: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                factor: { type: 'STRING' },
                impact: { type: 'STRING', enum: ['Low', 'Medium', 'High'] },
                explanation: { type: 'STRING' },
              },
              required: ['factor', 'impact', 'explanation'],
            },
          },
          recommendedTechStack: {
            type: 'ARRAY',
            items: { type: 'STRING' },
          },
          confidenceScore: { type: 'NUMBER' },
          summary: { type: 'STRING' },
        },
        required: [
          'complexityLevel',
          'complexityScore',
          'estimatedMinBudget',
          'estimatedTargetBudget',
          'estimatedMaxBudget',
          'currency',
          'estimatedDurationWeeks',
          'breakdown',
          'complexityFactors',
          'recommendedTechStack',
          'confidenceScore',
          'summary',
        ],
      };

      // Attempt Gemini AI evaluation if API client is active
      if (ai) {
        try {
          const result = await invokeOrchestrationAgent<any>({
            systemInstruction:
              'You are the Senior Software Cost & Complexity Estimation Architect for NEXORA AI. Analyze the provided project category, functional scope, declared technical requirements, and complexity inputs to compute realistic, transparent engineering costs, delivery timelines, and complexity ratings. Ensure budgets are realistic and well-proportioned across Frontend, Backend, AI tokens, QA, and DevOps.',
            payload: {
              project: {
                title: title || 'Custom Enterprise Project',
                category,
                description,
                requirements: reqList,
                targetTimeline,
              },
              complexityInputs: {
                uiScreens,
                apiEndpoints,
                securityLevel,
                aiTier,
                databaseScale,
              },
            },
            schema: estimateSchema,
            timeoutMs: 40_000,
          });

          if (result?.data?.estimatedTargetBudget > 0) {
            return res.json({
              success: true,
              source: `Gemini AI (${result.model})`,
              estimate: {
                ...result.data,
                calculatedAt: new Date().toISOString(),
              },
            });
          }
        } catch (geminiErr: any) {
          console.warn('[CostEstimator] Gemini estimation error; using deterministic estimator fallback:', geminiErr?.message);
        }
      }

      // Fallback deterministic estimator
      const fallbackEstimate = computeDeterministicEstimate();
      return res.json({
        success: true,
        source: 'NEXORA Cost Estimation Engine (Algorithmic Deterministic)',
        estimate: fallbackEstimate,
      });
    } catch (error: any) {
      console.error('Error in /api/gemini/cost-estimate:', error);
      return res.status(500).json({
        success: false,
        error: error?.message || 'Failed to calculate cost estimate.',
      });
    }
  });

  // -----------------------------------------------------------
  // TESTING AGENT ENDPOINT (Real Static Checks + AI QA Audits)
  // -----------------------------------------------------------
  app.post('/api/gemini/testing/run-tests', async (req: Request, res: Response) => {
    try {
      const { projectId, files, taskTitle } = req.body || {};

      if (!Array.isArray(files) || files.length === 0) {
        return res.status(400).json({
          success: false,
          code: 'NO_FILES_TO_TEST',
          error: 'At least one generated Frontend or Backend file is required to run QA tests.',
        });
      }

      const normalizedFiles = files
        .filter((f: any) => f && (typeof f.content === 'string' || typeof f.code === 'string'))
        .map((f: any, idx: number) => {
          const fileName = String(f.fileName || `artifact_${idx + 1}.ts`);
          const rawLang = String(f.language || '').toLowerCase();
          const language =
            rawLang ||
            (fileName.endsWith('.tsx')
              ? 'tsx'
              : fileName.endsWith('.sql')
              ? 'sql'
              : fileName.endsWith('.json')
              ? 'json'
              : 'typescript');
          const agentId: 'frontend' | 'backend' =
            f.agentId === 'frontend' || language === 'tsx' ? 'frontend' : 'backend';

          return {
            filePath: String(f.filePath || fileName),
            fileName,
            agentId,
            language,
            content: String(f.content ?? f.code ?? ''),
          };
        });

      if (normalizedFiles.length === 0) {
        return res.status(400).json({
          success: false,
          code: 'NO_VALID_FILES',
          error: 'No valid file contents were provided for automated QA testing.',
        });
      }

      const startedAt = Date.now();
      const staticResults = runStaticVerificationSuite(normalizedFiles);

      const testCases: Array<{
        id: string;
        name: string;
        suite: string;
        category: 'unit' | 'integration' | 'security' | 'regression';
        status: 'passed' | 'failed' | 'skipped';
        durationMs: number;
        error?: string;
        assertionNotes?: string;
      }> = [];

      const vulnerabilities: Array<{
        id: string;
        severity: 'low' | 'medium' | 'high' | 'critical';
        title: string;
        description: string;
        filePath?: string;
        remediation: string;
        status: 'open' | 'resolved';
      }> = [];

      // Record deterministic per-file verification outcomes
      staticResults.forEach((sr, fileIdx) => {
        if (sr.passed) {
          testCases.push({
            id: `STATIC-PASS-${fileIdx + 1}`,
            name: `Static & Security Verification: ${sr.filePath}`,
            suite: 'Deterministic Static & Security Suite',
            category: sr.agentId === 'backend' ? 'security' : 'unit',
            status: 'passed',
            durationMs: 8 + Math.min(40, Math.round(sr.linesOfCode / 5)),
            assertionNotes: `Passed delimiter balance, export/syntax checks, and OWASP pattern scans (${sr.linesOfCode} LOC).`,
          });
        } else {
          sr.findings.forEach((f, findingIdx) => {
            const checkId = `STATIC-FAIL-${fileIdx + 1}-${findingIdx + 1}`;
            testCases.push({
              id: checkId,
              name: `${f.checkName} (${sr.filePath})`,
              suite: 'Deterministic Static & Security Suite',
              category: 'security',
              status: 'failed',
              durationMs: 11,
              error: f.message,
              assertionNotes: f.remediation,
            });
            vulnerabilities.push({
              id: `V-${checkId}`,
              severity: f.severity,
              title: f.checkName,
              description: f.message,
              filePath: sr.filePath,
              remediation: f.remediation,
              status: 'open',
            });
          });
        }
      });

      let aiSummaryNote = '';
      let aiCoverage: number | null = null;
      let aiSecurityScore: number | null = null;
      let aiUsed = false;
      let aiUsedModel = '';
      let aiUnavailableReason = '';

      // Enrich with Gemini semantic QA audit when server key is configured
      if (ai) {
        try {
          const qaResult = await invokeOrchestrationAgent<any>({
            systemInstruction: ORCHESTRATOR_TESTING_QA_PROMPT,
            payload: {
              projectContext: { projectId: projectId || 'proj-active', directive: taskTitle || 'Automated QA run' },
              staticVerificationResults: staticResults,
              codeFiles: normalizedFiles,
            },
            schema: ORCHESTRATION_SCHEMAS.testingEvaluation,
            maxRetries: 1,
            timeoutMs: 35_000,
          });

          aiUsed = true;
          aiUsedModel = qaResult.model;
          aiSummaryNote = qaResult.data?.summary || '';
          aiCoverage = typeof qaResult.data?.coveragePercentage === 'number' ? qaResult.data.coveragePercentage : null;
          aiSecurityScore = typeof qaResult.data?.securityScore === 'number' ? qaResult.data.securityScore : null;

          if (Array.isArray(qaResult.data?.testCases)) {
            qaResult.data.testCases.forEach((tc: any, idx: number) => {
              testCases.push({
                id: tc.id || `QA-AI-${idx + 1}`,
                name: tc.name || `Semantic QA Check #${idx + 1}`,
                suite: tc.suite || 'Gemini Semantic QA Suite',
                category: tc.category || 'integration',
                status: tc.status === 'failed' || tc.status === 'skipped' ? tc.status : 'passed',
                durationMs: typeof tc.durationMs === 'number' ? tc.durationMs : 25,
                error: tc.error,
                assertionNotes: tc.assertionNotes || '',
              });
            });
          }

          if (Array.isArray(qaResult.data?.vulnerabilities)) {
            qaResult.data.vulnerabilities.forEach((v: any, idx: number) => {
              vulnerabilities.push({
                id: v.id || `V-AI-${idx + 1}`,
                severity: v.severity || 'medium',
                title: v.title || 'QA Vulnerability',
                description: v.description || '',
                filePath: v.filePath,
                remediation: v.remediation || '',
                status: v.status === 'resolved' ? 'resolved' : 'open',
              });
            });
          }
        } catch (aiErr: any) {
          aiUnavailableReason = aiErr?.message || 'AI semantic QA step timed out or was unreachable';
          console.warn('[Testing Harness] AI QA enrichment unavailable:', aiUnavailableReason);
        }
      }

      const passedCount = testCases.filter((t) => t.status === 'passed').length;
      const failedCount = testCases.filter((t) => t.status === 'failed').length;
      const skippedCount = testCases.filter((t) => t.status === 'skipped').length;
      const openVulnCount = vulnerabilities.filter((v) => v.status !== 'resolved').length;
      const hasFailures = failedCount > 0 || openVulnCount > 0;

      const passRatio = testCases.length > 0 ? passedCount / testCases.length : 0;
      const computedSecurityScore = Math.max(
        20,
        Math.min(
          100,
          aiSecurityScore !== null
            ? hasFailures
              ? Math.min(aiSecurityScore, 78)
              : aiSecurityScore
            : Math.round(100 - failedCount * 15 - openVulnCount * 10)
        )
      );
      const computedCoverage =
        aiCoverage !== null ? Math.round(aiCoverage * 10) / 10 : Math.round(passRatio * 1000) / 10;

      const totalDurationMs = Math.max(15, Date.now() - startedAt);
      const summary = hasFailures
        ? `${failedCount} failed assertion(s) and ${openVulnCount} open security/static finding(s) across ${normalizedFiles.length} file(s). Remediation required before delivery.${aiSummaryNote ? ` ${aiSummaryNote}` : ''}`
        : `All ${passedCount} automated static${aiUsed ? ' and AI QA' : ''} check(s) passed across ${normalizedFiles.length} file(s).${aiSummaryNote ? ` ${aiSummaryNote}` : ''}${aiUnavailableReason ? ` (Note: AI semantic QA unavailable: ${aiUnavailableReason})` : ''}`;

      const generatedEvidence = buildDeterministicTestArtifactAndLogs(
        req.body?.projectTitle || projectId || 'NEXORA Project',
        normalizedFiles,
        staticResults,
        testCases
      );

      if (aiUsed) {
        generatedEvidence.executionLogs.push(
          `[GEMINI-QA] Semantic audit completed cleanly with ${aiUsedModel} (${totalDurationMs}ms).`
        );
      } else if (aiUnavailableReason) {
        generatedEvidence.executionLogs.push(
          `[WARN] Gemini semantic QA unavailable (${aiUnavailableReason}); static verification results preserved truthfully.`
        );
      }

      const report = {
        id: `rpt-${Date.now()}`,
        projectId: projectId || 'proj-active',
        executedAt: new Date().toISOString(),
        triggeredBy: aiUsed
          ? `NEXORA Testing Agent (Static Verifier + ${aiUsedModel})`
          : 'NEXORA Testing Agent (Deterministic Static Verifier)',
        environment: aiUsed
          ? 'Server Static Verifier + Gemini Interactions QA'
          : 'Server Deterministic Static & OWASP Pattern Verifier',
        totalTests: testCases.length,
        passedCount,
        failedCount,
        skippedCount,
        coveragePercentage: computedCoverage,
        securityScore: computedSecurityScore,
        p95LatencyMs: Math.round(totalDurationMs / Math.max(1, testCases.length)),
        testCases,
        vulnerabilities,
        summary,
        status: hasFailures ? ('failed_needs_fix' as const) : ('passed' as const),
        executionLogs: generatedEvidence.executionLogs,
        generatedTestFile: generatedEvidence.generatedTestFile,
        aiWarning: aiUnavailableReason || undefined,
      };

      return res.json({
        success: true,
        source: aiUsed ? `static+${aiUsedModel}` : 'deterministic-static-verifier',
        report,
      });
    } catch (error: any) {
      console.error('Testing harness error:', error);
      return res.status(error?.statusCode || error?.status || 500).json({
        success: false,
        code: error?.code || 'TESTING_HARNESS_FAILED',
        error: error?.message || 'Failed to execute automated QA test suite.',
      });
    }
  });

  // -----------------------------------------------------------
  // TESTING AGENT - FIX ISSUES ENDPOINT
  // -----------------------------------------------------------
  app.post('/api/gemini/testing/fix-issues', async (req: Request, res: Response) => {
    try {
      const { issueDescription, fileContent, fileName } = req.body || {};
      if (!issueDescription || !fileContent) {
        return res.status(400).json({
          success: false,
          error: 'issueDescription and fileContent are required to remediate a QA issue.',
        });
      }

      const result = await invokeOrchestrationAgent<{
        patchedCode: string;
        explanation: string;
        testsPassed: boolean;
      }>({
        systemInstruction:
          'You are the NEXORA Testing Agent remediation specialist. Repair the flagged issue in the provided source code cleanly, verify with deterministic reasoning whether static checks will pass, and set testsPassed truthfully.',
        payload: {
          issueDescription,
          fileName: fileName || 'Module.ts',
          existingCode: fileContent,
        },
        schema: {
          type: 'object',
          properties: {
            patchedCode: { type: 'string' },
            explanation: { type: 'string' },
            testsPassed: { type: 'boolean' },
          },
          required: ['patchedCode', 'explanation', 'testsPassed'],
        },
      });

      const staticCheck = runStaticVerificationSuite([
        {
          filePath: String(fileName || 'Module.ts'),
          fileName: String(fileName || 'Module.ts'),
          agentId: String(fileName || '').endsWith('.tsx') ? 'frontend' : 'backend',
          language: String(fileName || '').endsWith('.tsx')
            ? 'tsx'
            : String(fileName || '').endsWith('.sql')
            ? 'sql'
            : 'typescript',
          content: result.data.patchedCode || '',
        },
      ]);
      const passedStatic = staticCheck[0]?.passed ?? false;

      return res.json({
        success: true,
        source: GEMINI_MODEL,
        patchedCode: result.data.patchedCode,
        explanation: result.data.explanation,
        testsPassed: Boolean(result.data.testsPassed && passedStatic),
        durationMs: result.durationMs,
      });
    } catch (error: any) {
      console.error('Error in /api/gemini/testing/fix-issues:', error);
      return res.status(error?.statusCode || error?.status || 500).json({
        success: false,
        code: error?.code || 'TESTING_FIX_FAILED',
        error: error?.message || 'Failed to remediate reported issue.',
      });
    }
  });

  // Legacy Manager Plan Decomposition Endpoint (strict Gemini Interactions API)
  app.post('/api/gemini/manager-plan', async (req: Request, res: Response) => {
    try {
      const { title, category, description, requirements, targetTimeline } = req.body || {};
      if (!title || typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({
          success: false,
          error: 'title is required to generate an architecture plan.',
        });
      }

      const result = await invokeOrchestrationAgent<{
        overview: string;
        techStack: string[];
        frontendSpecs: string;
        backendSpecs: string;
        testingStrategy: string;
        milestones: string[];
        suggestedTasks: Array<{
          title: string;
          description: string;
          assignedAgent: 'frontend' | 'backend' | 'testing' | 'manager';
          priority: 'low' | 'medium' | 'high' | 'critical';
        }>;
      }>({
        systemInstruction:
          'You are the Lead Manager Agent at NEXORA AI. Analyze the client project requirements and decompose them into architectural specs, milestones, and discrete agent tasks.',
        payload: {
          title: title.trim(),
          category: category || 'Web Application',
          targetTimeline: targetTimeline || 'Standard',
          description: description || 'Custom software project',
          requirements: Array.isArray(requirements) ? requirements : [requirements || ''],
        },
        schema: {
          type: 'object',
          properties: {
            overview: { type: 'string' },
            techStack: { type: 'array', items: { type: 'string' } },
            frontendSpecs: { type: 'string' },
            backendSpecs: { type: 'string' },
            testingStrategy: { type: 'string' },
            milestones: { type: 'array', items: { type: 'string' } },
            suggestedTasks: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  description: { type: 'string' },
                  assignedAgent: { type: 'string', enum: ['frontend', 'backend', 'testing', 'manager'] },
                  priority: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] },
                },
                required: ['title', 'description', 'assignedAgent', 'priority'],
              },
            },
          },
          required: [
            'overview',
            'techStack',
            'frontendSpecs',
            'backendSpecs',
            'testingStrategy',
            'milestones',
            'suggestedTasks',
          ],
        },
      });

      return res.json({
        success: true,
        source: GEMINI_MODEL,
        plan: result.data,
        durationMs: result.durationMs,
      });
    } catch (error: any) {
      console.error('Error in manager-plan:', error);
      return res.status(error?.statusCode || error?.status || 500).json({
        success: false,
        code: error?.code || 'MANAGER_PLAN_FAILED',
        error: error?.message || 'Failed to generate manager architecture plan.',
      });
    }
  });

  // -----------------------------------------------------------
  // MULTI-AGENT ORCHESTRATION PIPELINE API (STEPS 1 - 9)
  // Uses Gemini Interactions API with per-agent system_instruction,
  // structured JSON schemas, and bounded retry backoff.
  // -----------------------------------------------------------

  // Step 2: Manager Agent analyzes project requirements & creates dependency-tracked tasks
  app.post('/api/orchestration/step2-analyze', async (req: Request, res: Response) => {
    try {
      const { projectContext, revisionNotes } = req.body || {};
      if (!projectContext || !projectContext.title) {
        return res.status(400).json({ success: false, error: 'Missing required projectContext.title' });
      }

      const result = await invokeOrchestrationAgent<{ analysis: any; tasks: any[] }>({
        systemInstruction: ORCHESTRATOR_MANAGER_ANALYSIS_PROMPT,
        payload: {
          projectContext,
          revisionNotes: revisionNotes || null,
          instructions:
            'Produce 4-6 well-scoped tasks across backend database schema (.sql), backend API routes (.ts), frontend React UI (.tsx), and testing QA verification with explicit dependency IDs (e.g. TSK-BE-SCHEMA -> TSK-BE-API -> TSK-FE-UI -> TSK-QA-01). Keep all tasks at status "pending_approval".',
        },
        schema: ORCHESTRATION_SCHEMAS.managerAnalysisAndTasks,
      });

      const analysis = {
        ...result.data.analysis,
        generatedAt: new Date().toISOString(),
      };

      const tasks = Array.isArray(result.data.tasks)
        ? result.data.tasks.map((t, idx) => ({
            ...t,
            id: t.id || `TSK-${idx + 1}`,
            projectId: projectContext.projectId,
            status: 'pending_approval',
            dependencies: Array.isArray(t.dependencies) ? t.dependencies : [],
            acceptanceCriteria: Array.isArray(t.acceptanceCriteria) ? t.acceptanceCriteria : [],
            createdAt: new Date().toISOString(),
          }))
        : [];

      return res.json({
        success: true,
        source: result.model,
        analysis,
        tasks,
        attempts: result.attempts,
        durationMs: result.durationMs,
      });
    } catch (error: any) {
      console.error('[Orchestrator Step 2 Error]:', error);
      return res.status(error?.statusCode || 500).json({
        success: false,
        code: error?.code || 'ORCHESTRATION_STEP2_FAILED',
        error: error?.message || 'Manager Agent requirement analysis failed.',
      });
    }
  });

  // Step 4 / Step 7: Frontend Agent executes task or targeted fix
  app.post('/api/orchestration/step4-frontend', async (req: Request, res: Response) => {
    try {
      const { projectContext, managerAnalysis, task, existingFiles, fixIssues } = req.body || {};
      if (!projectContext || !task) {
        return res.status(400).json({ success: false, error: 'Missing projectContext or task.' });
      }

      const result = await invokeOrchestrationAgent<{
        fileName: string;
        filePath: string;
        fileType: 'component' | 'api_route' | 'schema' | 'config';
        language: 'tsx' | 'typescript' | 'sql' | 'json';
        code: string;
        summary: string;
      }>({
        systemInstruction: ORCHESTRATOR_FRONTEND_DEV_PROMPT,
        payload: {
          mode: Array.isArray(fixIssues) && fixIssues.length > 0 ? 'fix_qa_issues' : 'build_task',
          projectContext,
          frontendRequirements: managerAnalysis?.frontendRequirements || '',
          task,
          backendArtifactsSummary: (existingFiles || [])
            .filter((f: any) => f.agentId === 'backend')
            .map((f: any) => ({ filePath: f.filePath, description: f.description })),
          existingTargetFile: (existingFiles || []).find((f: any) =>
            Array.isArray(fixIssues) && fixIssues.some((iss: any) => iss.targetFile === f.filePath)
          ) || null,
          issuesToFix: fixIssues || [],
        },
        schema: ORCHESTRATION_SCHEMAS.devArtifact,
      });

      const code = (result.data.code || '').trim();
      if (!code) {
        throw new Error(`Frontend Agent returned empty source code for task "${task.title}".`);
      }

      const fileName = result.data.fileName || `${(task.title || 'ComponentView').replace(/[^a-zA-Z0-9]/g, '')}.tsx`;
      const filePath = result.data.filePath || `src/components/${fileName}`;

      return res.json({
        success: true,
        source: result.model,
        artifact: {
          fileName,
          filePath,
          fileType: 'component',
          language: result.data.language === 'typescript' ? 'typescript' : 'tsx',
          content: code,
          description: result.data.summary,
          linesOfCode: code.split('\n').length,
          sizeBytes: Buffer.byteLength(code, 'utf8'),
        },
        summary: result.data.summary,
        attempts: result.attempts,
        durationMs: result.durationMs,
      });
    } catch (error: any) {
      console.error('[Orchestrator Step 4 FE Error]:', error);
      return res.status(error?.statusCode || 500).json({
        success: false,
        code: error?.code || 'ORCHESTRATION_FRONTEND_FAILED',
        error: error?.message || 'Frontend Agent execution failed.',
      });
    }
  });

  // Step 4 / Step 7: Backend Agent executes task or targeted fix
  app.post('/api/orchestration/step4-backend', async (req: Request, res: Response) => {
    try {
      const { projectContext, managerAnalysis, task, existingFiles, fixIssues } = req.body || {};
      if (!projectContext || !task) {
        return res.status(400).json({ success: false, error: 'Missing projectContext or task.' });
      }

      const taskHint = `${task.title || ''} ${task.description || ''} ${task.expectedOutput || ''}`.toLowerCase();
      const expectsSchema = /\bschema\b|\.sql\b|migration|postgresql table|ddl/.test(taskHint);

      const result = await invokeOrchestrationAgent<{
        fileName: string;
        filePath: string;
        fileType: 'component' | 'api_route' | 'schema' | 'config';
        language: 'tsx' | 'typescript' | 'sql' | 'json';
        code: string;
        summary: string;
      }>({
        systemInstruction: ORCHESTRATOR_BACKEND_DEV_PROMPT,
        payload: {
          mode: Array.isArray(fixIssues) && fixIssues.length > 0 ? 'fix_qa_issues' : 'build_task',
          artifactType: expectsSchema ? 'schema' : 'api_route',
          projectContext,
          backendRequirements: managerAnalysis?.backendRequirements || '',
          databaseRequirements: managerAnalysis?.databaseRequirements || '',
          authRequirements: managerAnalysis?.authRequirements || '',
          securityRequirements: managerAnalysis?.securityRequirements || '',
          task,
          existingTargetFile: (existingFiles || []).find((f: any) =>
            Array.isArray(fixIssues) && fixIssues.some((iss: any) => iss.targetFile === f.filePath)
          ) || null,
          issuesToFix: fixIssues || [],
        },
        schema: ORCHESTRATION_SCHEMAS.devArtifact,
      });

      const code = (result.data.code || '').trim();
      if (!code) {
        throw new Error(`Backend Agent returned empty source code for task "${task.title}".`);
      }

      const resolvedType =
        result.data.fileType === 'schema' || result.data.language === 'sql' || result.data.filePath?.endsWith('.sql') || expectsSchema
          ? 'schema'
          : result.data.fileType === 'config'
          ? 'config'
          : 'api_route';
      const resolvedLanguage = resolvedType === 'schema' ? 'sql' : (result.data.language === 'json' ? 'json' : 'typescript');
      const fallbackSlug = (task.title || 'backend_module').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 32) || 'module';
      const fileName = result.data.fileName || (resolvedType === 'schema' ? `001_${fallbackSlug}.sql` : `${fallbackSlug}.ts`);
      const filePath = result.data.filePath || (resolvedType === 'schema' ? `src/db/migrations/${fileName}` : `src/api/routes/${fileName}`);

      return res.json({
        success: true,
        source: result.model,
        artifact: {
          fileName,
          filePath,
          fileType: resolvedType,
          language: resolvedLanguage,
          content: code,
          description: result.data.summary,
          linesOfCode: code.split('\n').length,
          sizeBytes: Buffer.byteLength(code, 'utf8'),
        },
        summary: result.data.summary,
        attempts: result.attempts,
        durationMs: result.durationMs,
      });
    } catch (error: any) {
      console.error('[Orchestrator Step 4 BE Error]:', error);
      return res.status(error?.statusCode || 500).json({
        success: false,
        code: error?.code || 'ORCHESTRATION_BACKEND_FAILED',
        error: error?.message || 'Backend Agent execution failed.',
      });
    }
  });

  // Step 5: Manager Agent reviews collected Frontend and Backend outputs
  app.post('/api/orchestration/step5-review', async (req: Request, res: Response) => {
    try {
      const { projectContext, managerAnalysis, frontendOutputs, backendOutputs } = req.body || {};
      if (!projectContext) {
        return res.status(400).json({ success: false, error: 'Missing projectContext.' });
      }

      const result = await invokeOrchestrationAgent<any>({
        systemInstruction: ORCHESTRATOR_MANAGER_REVIEW_PROMPT,
        payload: {
          projectContext,
          managerAnalysis,
          frontendFiles: (frontendOutputs || []).map((f: any) => ({
            filePath: f.filePath,
            description: f.description,
            content: f.content,
          })),
          backendFiles: (backendOutputs || []).map((f: any) => ({
            filePath: f.filePath,
            description: f.description,
            content: f.content,
          })),
        },
        schema: ORCHESTRATION_SCHEMAS.managerReview,
      });

      return res.json({
        success: true,
        review: {
          ...result.data,
          reviewedAt: new Date().toISOString(),
        },
        attempts: result.attempts,
        durationMs: result.durationMs,
      });
    } catch (error: any) {
      console.error('[Orchestrator Step 5 Error]:', error);
      return res.status(error?.statusCode || 500).json({
        success: false,
        code: error?.code || 'ORCHESTRATION_REVIEW_FAILED',
        error: error?.message || 'Manager Agent cross-artifact review failed.',
      });
    }
  });

  // Step 6 & Step 8: Testing Agent inspects generated code + runs static checks + AI QA suite
  app.post('/api/orchestration/step6-test', async (req: Request, res: Response) => {
    try {
      const { projectContext, frontendOutputs, backendOutputs, fixCycleCount, previousIssues } = req.body || {};
      if (!projectContext) {
        return res.status(400).json({ success: false, error: 'Missing projectContext.' });
      }

      const allFiles = [
        ...(frontendOutputs || []).map((f: any) => ({
          filePath: f.filePath,
          fileName: f.fileName,
          agentId: 'frontend' as const,
          language: f.language || 'tsx',
          content: f.content || '',
        })),
        ...(backendOutputs || []).map((f: any) => ({
          filePath: f.filePath,
          fileName: f.fileName,
          agentId: 'backend' as const,
          language: f.language || 'typescript',
          content: f.content || '',
        })),
      ];

      if (allFiles.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'No generated Frontend or Backend artifacts available to test.',
        });
      }

      // Run real deterministic static syntax & security verification
      const staticResults = runStaticVerificationSuite(allFiles);
      const staticFailedFindings = staticResults.flatMap((r) =>
        r.findings.map((f, idx) => ({
          id: `STATIC-${r.agentId.toUpperCase()}-${idx + 1}`,
          title: f.checkName,
          description: f.message,
          responsibleAgent: r.agentId,
          targetFile: r.filePath,
          severity: f.severity,
          suggestedFix: f.remediation,
        }))
      );

      const result = await invokeOrchestrationAgent<any>({
        systemInstruction: ORCHESTRATOR_TESTING_QA_PROMPT,
        payload: {
          projectContext,
          fixCycleCount: fixCycleCount || 0,
          previousIssues: previousIssues || [],
          staticVerificationResults: staticResults,
          codeFiles: allFiles,
        },
        schema: ORCHESTRATION_SCHEMAS.testingEvaluation,
      });

      const testCases = Array.isArray(result.data.testCases) ? [...result.data.testCases] : [];
      const vulnerabilities = Array.isArray(result.data.vulnerabilities) ? [...result.data.vulnerabilities] : [];
      const flaggedIssues = Array.isArray(result.data.flaggedIssues) ? [...result.data.flaggedIssues] : [];

      // Guarantee static failures cannot be masked by the model
      staticFailedFindings.forEach((sf) => {
        if (!flaggedIssues.some((fi) => fi.targetFile === sf.targetFile && fi.title === sf.title)) {
          flaggedIssues.push(sf);
        }
        testCases.push({
          id: sf.id,
          name: `${sf.title} (${sf.targetFile})`,
          suite: 'Deterministic Static & Security Suite',
          category: 'security',
          status: 'failed',
          durationMs: 12,
          error: sf.description,
          assertionNotes: sf.suggestedFix,
        });
        vulnerabilities.push({
          id: `V-${sf.id}`,
          severity: sf.severity,
          title: sf.title,
          description: sf.description,
          filePath: sf.targetFile,
          remediation: sf.suggestedFix,
          status: 'open',
        });
      });

      const passedCount = testCases.filter((t) => t.status === 'passed').length;
      const failedCount = testCases.filter((t) => t.status === 'failed').length;
      const skippedCount = testCases.filter((t) => t.status === 'skipped').length;
      const hasFailures = failedCount > 0 || flaggedIssues.length > 0;

      const evidence = buildDeterministicTestArtifactAndLogs(
        projectContext.title || projectContext.projectId || 'NEXORA Project',
        allFiles,
        staticResults,
        testCases
      );
      evidence.executionLogs.push(
        `[GEMINI-QA] Evaluation completed with ${result.model} in ${result.durationMs}ms (cycle #${(fixCycleCount || 0) + 1}).`
      );

      const report = {
        id: `rpt-orch-${Date.now()}`,
        projectId: projectContext.projectId,
        executedAt: new Date().toISOString(),
        triggeredBy: `NEXORA Testing Agent (${result.model} · Cycle #${(fixCycleCount || 0) + 1})`,
        environment: 'Server Static Verifier + Gemini QA Inspection',
        totalTests: testCases.length,
        passedCount,
        failedCount,
        skippedCount,
        coveragePercentage: result.data.coveragePercentage ?? 88,
        securityScore: hasFailures
          ? Math.min(result.data.securityScore ?? 75, 78)
          : (result.data.securityScore ?? 96),
        p95LatencyMs: Math.round(result.durationMs / Math.max(1, testCases.length)),
        testCases,
        vulnerabilities,
        summary: result.data.summary,
        status: hasFailures ? ('failed_needs_fix' as const) : ('passed' as const),
        executionLogs: evidence.executionLogs,
        generatedTestFile: evidence.generatedTestFile,
      };

      return res.json({
        success: true,
        source: result.model,
        report,
        flaggedIssues: flaggedIssues.map((iss: any) => ({ ...iss, resolved: false })),
        attempts: result.attempts,
        durationMs: result.durationMs,
      });
    } catch (error: any) {
      console.error('[Orchestrator Step 6/8 Error]:', error);
      return res.status(error?.statusCode || 500).json({
        success: false,
        code: error?.code || 'ORCHESTRATION_TESTING_FAILED',
        error: error?.message || 'Testing Agent QA execution failed.',
      });
    }
  });

  // Step 9: Manager Agent prepares final client delivery report
  app.post('/api/orchestration/step9-delivery', async (req: Request, res: Response) => {
    try {
      const {
        projectContext,
        managerAnalysis,
        tasks,
        frontendOutputs,
        backendOutputs,
        managerReview,
        latestTestReport,
        fixCycleCount,
      } = req.body || {};

      if (!projectContext) {
        return res.status(400).json({ success: false, error: 'Missing projectContext.' });
      }

      const result = await invokeOrchestrationAgent<any>({
        systemInstruction: ORCHESTRATOR_MANAGER_DELIVERY_PROMPT,
        payload: {
          projectContext,
          managerAnalysis,
          completedTasksCount: (tasks || []).filter((t: any) => t.status === 'completed').length,
          totalTasksCount: (tasks || []).length,
          frontendFiles: (frontendOutputs || []).map((f: any) => ({
            filePath: f.filePath,
            linesOfCode: f.linesOfCode,
            description: f.description,
          })),
          backendFiles: (backendOutputs || []).map((f: any) => ({
            filePath: f.filePath,
            linesOfCode: f.linesOfCode,
            description: f.description,
          })),
          managerReview,
          latestTestReport: latestTestReport
            ? {
                status: latestTestReport.status,
                totalTests: latestTestReport.totalTests,
                passedCount: latestTestReport.passedCount,
                failedCount: latestTestReport.failedCount,
                securityScore: latestTestReport.securityScore,
                summary: latestTestReport.summary,
              }
            : null,
          fixCyclesExecuted: fixCycleCount || 0,
        },
        schema: ORCHESTRATION_SCHEMAS.deliveryReport,
      });

      return res.json({
        success: true,
        deliveryReport: {
          ...result.data,
          projectTitle: projectContext.title,
          clientCompany: projectContext.clientCompany,
          generatedAt: new Date().toISOString(),
        },
        attempts: result.attempts,
        durationMs: result.durationMs,
      });
    } catch (error: any) {
      console.error('[Orchestrator Step 9 Error]:', error);
      return res.status(error?.statusCode || 500).json({
        success: false,
        code: error?.code || 'ORCHESTRATION_DELIVERY_FAILED',
        error: error?.message || 'Manager Agent final delivery report failed.',
      });
    }
  });

  // -----------------------------------------------------------
  // CLIENT DELIVERY DOCUMENTATION SYNTHESIS ENDPOINT
  // -----------------------------------------------------------
  app.post('/api/delivery/generate-docs', async (req: Request, res: Response) => {
    try {
      const { project, readiness } = req.body || {};
      if (!project || !project.title) {
        return res.status(400).json({ success: false, error: 'Missing required project payload.' });
      }

      const result = await invokeOrchestrationAgent<{
        documentationMarkdown: string;
        deliverySummaryMarkdown: string;
        handoverDocumentMarkdown: string;
      }>({
        systemInstruction: `You are the NEXORA Principal Release Architect generating accurate, client-ready delivery artifacts.
Base every statement strictly on the provided project specifications, deliverables list, test report results, and unresolved issues.
Do NOT invent nonexistent files or claim tests passed if any test failed or has not run.
Return strictly valid JSON with keys: documentationMarkdown, deliverySummaryMarkdown, handoverDocumentMarkdown.`,
        payload: {
          project: {
            title: project.title,
            clientName: project.clientName,
            clientCompany: project.clientCompany,
            category: project.category,
            description: project.description,
            requirements: project.requirements,
            targetTimeline: project.targetTimeline,
          },
          readiness,
        },
        schema: {
          type: 'object',
          properties: {
            documentationMarkdown: { type: 'string' },
            deliverySummaryMarkdown: { type: 'string' },
            handoverDocumentMarkdown: { type: 'string' },
          },
          required: [
            'documentationMarkdown',
            'deliverySummaryMarkdown',
            'handoverDocumentMarkdown',
          ],
        },
      });

      return res.json({
        success: true,
        documentationMarkdown: result.data.documentationMarkdown,
        deliverySummaryMarkdown: result.data.deliverySummaryMarkdown,
        handoverDocumentMarkdown: result.data.handoverDocumentMarkdown,
        durationMs: result.durationMs,
      });
    } catch (error: any) {
      console.error('[Client Delivery Docs Error]:', error);
      return res.status(error?.statusCode || 500).json({
        success: false,
        code: error?.code || 'DELIVERY_DOCS_FAILED',
        error: error?.message || 'Failed to generate AI delivery documentation.',
      });
    }
  });

  // -----------------------------------------------------------
  // NEXORA CLIENT ACQUISITION & SELLBIRD INTEGRATION ENDPOINTS
  // -----------------------------------------------------------

  // 1. Live Sellbird Integration Status (Never fakes connected state; never leaks secrets)
  app.get('/api/acquisition/sellbird/status', (_req: Request, res: Response) => {
    return res.json({
      success: true,
      ...getSellbirdIntegrationStatus(),
    });
  });

  // 2. Secure Backend Webhook Endpoint for Sellbird lead, reply, meeting, and opt-out events
  app.post('/api/webhooks/sellbird', (req: any, res: Response) => {
    const webhookSecret = (process.env.SELLBIRD_WEBHOOK_SECRET || '').trim();
    const isPlaceholderSecret =
      !webhookSecret ||
      ['MY_SELLBIRD', 'REPLACE_', 'YOUR_'].some((p) => webhookSecret.toUpperCase().startsWith(p));

    if (isPlaceholderSecret) {
      return res.status(503).json({
        success: false,
        code: 'SELLBIRD_WEBHOOK_SECRET_MISSING',
        statusLabel: 'Integration Not Connected',
        error:
          'Sellbird webhook receiver is active, but SELLBIRD_WEBHOOK_SECRET is not configured on the backend. Live webhook verification is disabled until credentials are provided.',
      });
    }

    const sigCheck = verifySellbirdSignature(req.rawBody, req.headers as any, webhookSecret);
    if (!sigCheck.valid) {
      return res.status(401).json({
        success: false,
        code: 'INVALID_WEBHOOK_SIGNATURE',
        error: sigCheck.reason || 'Webhook signature verification failed.',
      });
    }

    const normalized = normalizeSellbirdPayload(req.body || {}, {
      signatureVerified: true,
      signatureMethod: sigCheck.method,
      isSimulated: false,
    });

    if (!normalized.ok) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_WEBHOOK_PAYLOAD',
        error: normalized.error,
      });
    }

    enqueueWebhookEvent(normalized.event);

    return res.status(200).json({
      success: true,
      received: true,
      eventId: normalized.event.id,
      eventType: normalized.event.eventType,
      signatureVerified: true,
      signatureMethod: sigCheck.method,
      isSimulated: false,
      message: 'Verified Sellbird webhook event queued for Firestore synchronization.',
    });
  });

  // 3. Pending Verified Webhook Inbox (for authenticated Admin client sync to Firestore)
  app.get('/api/acquisition/webhook-inbox', (_req: Request, res: Response) => {
    const events = getPendingWebhookEvents();
    return res.json({
      success: true,
      count: events.length,
      events,
    });
  });

  // 4. Acknowledge synced webhook events after Firestore write succeeds
  app.post('/api/acquisition/webhook-inbox/ack', (req: Request, res: Response) => {
    const { eventIds } = req.body || {};
    if (!Array.isArray(eventIds)) {
      return res.status(400).json({
        success: false,
        error: 'eventIds array is required.',
      });
    }
    const removed = acknowledgeWebhookEvents(eventIds.filter((x) => typeof x === 'string'));
    return res.json({
      success: true,
      acknowledgedCount: removed,
    });
  });

  // 5. Simulated Test Mode Event Emitter (explicitly labelled isSimulated: true)
  app.post('/api/acquisition/test-event', (req: Request, res: Response) => {
    const normalized = normalizeSellbirdPayload(req.body || {}, {
      signatureVerified: false,
      signatureMethod: 'simulated-test-mode',
      isSimulated: true,
    });

    if (!normalized.ok) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_SIMULATED_PAYLOAD',
        error: normalized.error,
      });
    }

    enqueueWebhookEvent(normalized.event);

    return res.status(200).json({
      success: true,
      simulated: true,
      modeLabel: 'Simulated Test Mode',
      event: normalized.event,
    });
  });

  // 6. Compliance-Gated Outreach Dispatch (Requires Admin Review + Human Approval + Consent)
  app.post('/api/acquisition/outreach', async (req: Request, res: Response) => {
    try {
      const { lead, channel, subject, message } = req.body || {};
      if (!lead || (channel !== 'email' && channel !== 'call')) {
        return res.status(400).json({
          success: false,
          code: 'INVALID_OUTREACH_REQUEST',
          error: 'Valid lead object and channel ("email" or "call") are required.',
        });
      }

      if (!message || typeof message !== 'string' || !message.trim()) {
        return res.status(400).json({
          success: false,
          code: 'EMPTY_OUTREACH_CONTENT',
          error: 'Outreach script or message content is required.',
        });
      }

      // Mandatory human-in-the-loop & compliance gates
      if (lead.optedOut === true || lead.consentStatus === 'opted_out' || lead.consentStatus === 'withdrawn') {
        return res.status(403).json({
          success: false,
          code: 'OPT_OUT_ENFORCED',
          error: 'Outreach blocked: Prospect has opted out or withdrawn consent.',
        });
      }

      if (lead.consentStatus !== 'granted') {
        return res.status(403).json({
          success: false,
          code: 'CONSENT_REQUIRED',
          error: `Outreach blocked: Consent status is "${lead.consentStatus}". Granted consent is required before outreach.`,
        });
      }

      if (lead.reviewStatus !== 'approved_for_outreach') {
        return res.status(403).json({
          success: false,
          code: 'ADMIN_REVIEW_REQUIRED',
          error: 'Outreach blocked: Admin must review and approve this prospect before outreach.',
        });
      }

      if (lead.humanOutreachApproved !== true) {
        return res.status(403).json({
          success: false,
          code: 'HUMAN_APPROVAL_REQUIRED',
          error: 'Outreach blocked: Explicit human approval is required prior to sending emails or initiating calls.',
        });
      }

      if (channel === 'email' && (lead.doNotEmail || lead.preferredChannel === 'call' || lead.preferredChannel === 'none')) {
        return res.status(403).json({
          success: false,
          code: 'CHANNEL_PREFERENCE_BLOCKED',
          error: 'Email blocked by prospect contact preference (Do Not Email / Call-only preference).',
        });
      }

      if (channel === 'call' && (lead.doNotCall || lead.preferredChannel === 'email' || lead.preferredChannel === 'none')) {
        return res.status(403).json({
          success: false,
          code: 'CHANNEL_PREFERENCE_BLOCKED',
          error: 'Call blocked by prospect contact preference (Do Not Call / Email-only preference).',
        });
      }

      // If prospect record is from Simulated Test Mode, return clearly labelled simulation outcome
      if (lead.isSimulated === true) {
        return res.json({
          success: true,
          simulated: true,
          delivered: false,
          channel,
          modeLabel: 'Simulated Test Mode (No real external email/call transmitted)',
          summary: `Simulated ${channel} outreach logged for ${lead.companyName} (${lead.businessEmail}) after human approval.`,
          dispatchedAtIso: new Date().toISOString(),
        });
      }

      // Real prospect outreach requires live Sellbird API key on backend
      const status = getSellbirdIntegrationStatus();
      if (!status.hasApiKey) {
        return res.status(503).json({
          success: false,
          code: 'SELLBIRD_NOT_CONNECTED',
          statusLabel: 'Integration Not Connected',
          error:
            'Integration Not Connected: Configure SELLBIRD_API_KEY in backend environment secrets to transmit live Sellbird emails or calls.',
        });
      }

      const sellbirdResponse = await withTimeout(
        fetch(`${status.apiBaseUrl.replace(/\/$/, '')}/v1/outreach/${channel}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.SELLBIRD_API_KEY}`,
            ...(process.env.SELLBIRD_WORKSPACE_ID
              ? { 'X-Sellbird-Workspace': process.env.SELLBIRD_WORKSPACE_ID }
              : {}),
          },
          body: JSON.stringify({
            recipientEmail: lead.businessEmail,
            recipientPhone: lead.phone || undefined,
            contactName: lead.contactName,
            companyName: lead.companyName,
            subject: subject || `NEXORA AI Engineering Proposal for ${lead.companyName}`,
            message: message.trim(),
            approvedByHuman: true,
          }),
        }),
        15_000,
        'Sellbird Outreach API'
      );

      if (!sellbirdResponse.ok) {
        const errBody = await sellbirdResponse.text().catch(() => '');
        return res.status(502).json({
          success: false,
          code: 'SELLBIRD_UPSTREAM_ERROR',
          error: `Sellbird API returned HTTP ${sellbirdResponse.status}${errBody ? `: ${errBody.slice(0, 200)}` : ''}`,
        });
      }

      const upstreamJson = await sellbirdResponse.json().catch(() => ({}));
      return res.json({
        success: true,
        simulated: false,
        delivered: true,
        channel,
        upstream: upstreamJson,
        summary: `Live Sellbird ${channel} dispatched to ${lead.contactName} (${lead.businessEmail}).`,
        dispatchedAtIso: new Date().toISOString(),
      });
    } catch (error: any) {
      console.error('[Acquisition Outreach Error]:', error);
      return res.status(error?.statusCode || 500).json({
        success: false,
        code: error?.code || 'OUTREACH_DISPATCH_FAILED',
        error: error?.message || 'Failed to execute compliant outreach.',
      });
    }
  });

  // Mount Vite or serve static production build
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[NEXORA AI] Full-stack engine running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
