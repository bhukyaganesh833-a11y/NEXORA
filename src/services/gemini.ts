import {
  SalesCopilotResult,
  MentorFeedbackResult,
  ManagerProjectAnalysis,
  SoftwareTask,
  TestExecutionReport,
  ProjectCostEstimate,
} from '../types';

async function postApiJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  let data: any = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok || data?.success === false) {
    throw new Error(
      data?.error || `Server request to ${url} failed with HTTP ${response.status}.`
    );
  }

  return data as T;
}

export const GeminiService = {
  // Deep 12-Dimension Project Analysis
  async analyzeProjectWithManager(params: {
    projectName: string;
    projectDescription: string;
    businessObjective?: string;
    targetUsers?: string;
    category?: string;
    rawRequirements?: string | string[];
    targetTimeline?: string;
    budgetTier?: string;
  }): Promise<{ success: boolean; analysis: ManagerProjectAnalysis; error?: string }> {
    const data = await postApiJson<{ success: boolean; analysis: ManagerProjectAnalysis }>(
      '/api/gemini/manager/analyze',
      params
    );
    return {
      success: Boolean(data.success),
      analysis: data.analysis,
    };
  },

  // Structured Task Generation for Frontend, Backend, Testing agents
  async generateStructuredTasks(params: {
    projectName: string;
    analysis: ManagerProjectAnalysis;
    targetTimeline?: string;
  }): Promise<{ success: boolean; tasks: SoftwareTask[]; error?: string }> {
    const data = await postApiJson<{ success: boolean; tasks: SoftwareTask[] }>(
      '/api/gemini/manager/generate-tasks',
      params
    );
    return {
      success: Boolean(data.success),
      tasks: data.tasks || [],
    };
  },

  // Clarification Q&A refinement
  async clarifyProjectRequirements(params: {
    projectName: string;
    currentAnalysis: ManagerProjectAnalysis;
    answeredQuestions: { question: string; answer: string }[];
  }): Promise<{ success: boolean; updatedAnalysis: ManagerProjectAnalysis; error?: string }> {
    const data = await postApiJson<{ success: boolean; updatedAnalysis: ManagerProjectAnalysis }>(
      '/api/gemini/manager/clarify',
      params
    );
    return {
      success: Boolean(data.success),
      updatedAnalysis: data.updatedAnalysis,
    };
  },

  // Interactive Dialogue with Manager Agent
  async chatWithManagerAgent(params: {
    message: string;
    projectContext?: any;
    history?: any[];
  }): Promise<string> {
    const data = await postApiJson<{ success: boolean; reply: string }>(
      '/api/gemini/manager/chat',
      params
    );
    return data.reply || '';
  },

  async getSalesAssistance(params: {
    companyName: string;
    industry: string;
    painPoints: string;
    budgetRange: string;
    timeline: string;
    preferredSolutions: string;
  }): Promise<{ success: boolean; recommendation: SalesCopilotResult; error?: string }> {
    const data = await postApiJson<{ success: boolean; recommendation: SalesCopilotResult }>(
      '/api/gemini/sales-assist',
      params
    );
    return {
      success: Boolean(data.success),
      recommendation: data.recommendation,
    };
  },

  async getMentorFeedback(params: {
    projectTitle: string;
    track: string;
    studentName: string;
    repositoryUrl: string;
    liveDemoUrl?: string;
    submissionNotes: string;
  }): Promise<{ success: boolean; feedback: MentorFeedbackResult; error?: string }> {
    const data = await postApiJson<{ success: boolean; feedback: MentorFeedbackResult }>(
      '/api/gemini/mentor-feedback',
      params
    );
    return {
      success: Boolean(data.success),
      feedback: data.feedback,
    };
  },

  async sendCopilotMessage(params: {
    message: string;
    activeDivision: string;
    userRole: string;
  }): Promise<string> {
    const data = await postApiJson<{ success: boolean; reply: string }>(
      '/api/gemini/copilot',
      params
    );
    return data.reply || '';
  },

  async generateManagerPlan(params: {
    title: string;
    category: string;
    description: string;
    requirements: string[];
    targetTimeline: string;
  }): Promise<{
    success: boolean;
    plan: {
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
    };
  }> {
    const data = await postApiJson<{ success: boolean; plan: any }>(
      '/api/gemini/manager-plan',
      params
    );
    return {
      success: Boolean(data.success),
      plan: data.plan,
    };
  },

  // FRONTEND AGENT CLIENT METHOD
  async generateFrontendCode(params: {
    prompt: string;
    componentName?: string;
    context?: any;
    projectId?: string;
  }): Promise<{
    success: boolean;
    fileName: string;
    filePath: string;
    language: string;
    code: string;
    summary: string;
    linesOfCode: number;
    error?: string;
  }> {
    return postApiJson('/api/gemini/frontend/generate', params);
  },

  // BACKEND AGENT CLIENT METHOD
  async generateBackendCode(params: {
    prompt: string;
    targetName?: string;
    type?: 'api_route' | 'schema';
    context?: any;
    projectId?: string;
  }): Promise<{
    success: boolean;
    fileName: string;
    filePath: string;
    language: string;
    code: string;
    summary: string;
    linesOfCode: number;
    error?: string;
  }> {
    return postApiJson('/api/gemini/backend/generate', params);
  },

  // TESTING AGENT CLIENT METHOD
  async runTestSuite(params: {
    projectId: string;
    files?: any[];
    taskTitle?: string;
  }): Promise<{
    success: boolean;
    report: TestExecutionReport;
    error?: string;
  }> {
    return postApiJson('/api/gemini/testing/run-tests', params);
  },

  // FIX TESTING ISSUES CLIENT METHOD
  async fixTestingIssue(params: {
    issueDescription: string;
    fileContent: string;
    fileName: string;
  }): Promise<{
    success: boolean;
    patchedCode: string;
    explanation: string;
    testsPassed: boolean;
    error?: string;
  }> {
    return postApiJson('/api/gemini/testing/fix-issues', params);
  },

  // AI-POWERED PROJECT COST ESTIMATION CALCULATOR METHOD
  async estimateProjectCost(params: {
    title?: string;
    category?: string;
    description?: string;
    requirements?: string[] | string;
    targetTimeline?: string;
    complexityInputs?: {
      uiScreens?: number;
      apiEndpoints?: number;
      securityLevel?: 'basic' | 'standard' | 'enterprise';
      aiTier?: 'none' | 'basic' | 'advanced' | 'custom';
      databaseScale?: 'standard' | 'high_throughput' | 'multi_region';
    };
  }): Promise<{
    success: boolean;
    estimate: ProjectCostEstimate;
    source?: string;
    error?: string;
  }> {
    return postApiJson('/api/gemini/cost-estimate', params);
  },
};
