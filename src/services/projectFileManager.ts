import JSZip from 'jszip';
import {
  FileAuditEvent,
  FileConflictRecord,
  GeneratedFile,
  ManagedFileSection,
  ManagedProjectFile,
  OrchestrationRun,
  ProjectVersionSnapshot,
  ProjectWorkspaceState,
  SoftwareProject,
  TestExecutionReport,
} from '../types';
import { OrchestrationService } from './orchestrator';
import { StorageService } from './storage';

const FILE_MANAGER_STORAGE_KEY = 'nexora_project_file_workspaces';

function nowIso(): string {
  return new Date().toISOString();
}

function hashContent(content: string): string {
  // Deterministic 32-bit FNV-1a hash formatted as hex
  let h = 0x811c9dc5;
  for (let i = 0; i < content.length; i++) {
    h ^= content.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function makeAudit(
  action: FileAuditEvent['action'],
  targetPath: string,
  details: string
): FileAuditEvent {
  return {
    id: `faud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: nowIso(),
    action,
    targetPath,
    details,
  };
}

function loadAllWorkspaces(): Record<string, ProjectWorkspaceState> {
  try {
    const raw = localStorage.getItem(FILE_MANAGER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, ProjectWorkspaceState>) : {};
  } catch {
    return {};
  }
}

function saveWorkspace(ws: ProjectWorkspaceState): ProjectWorkspaceState {
  const all = loadAllWorkspaces();
  all[ws.projectId] = ws;
  localStorage.setItem(FILE_MANAGER_STORAGE_KEY, JSON.stringify(all));
  window.dispatchEvent(new Event('nexora-file-workspace-updated'));
  return ws;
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

export function normalizeAgentArtifact(
  file: GeneratedFile
): Omit<ManagedProjectFile, 'id' | 'versionNumber' | 'createdAt' | 'updatedAt'> {
  const rawPath = (file.filePath || file.fileName).replace(/^\/+/, '');
  let normalizedPath = rawPath;
  let section: ManagedFileSection = 'root';

  if (file.language === 'sql' || file.fileType === 'schema') {
    section = 'database';
    const cleanName = file.fileName.replace(/^\/+/, '');
    normalizedPath = rawPath.startsWith('database/')
      ? rawPath
      : `database/migrations/${cleanName}`;
  } else if (file.agentId === 'testing' || file.fileType === 'test') {
    section = 'tests';
    const cleanSub = rawPath.replace(/^tests\//, '');
    normalizedPath = `tests/${cleanSub}`;
  } else if (file.agentId === 'frontend' || file.fileType === 'component') {
    section = 'frontend';
    const cleanSub = rawPath.replace(/^frontend\//, '');
    normalizedPath = cleanSub.startsWith('src/') ? `frontend/${cleanSub}` : `frontend/src/${cleanSub}`;
  } else if (file.agentId === 'backend' || file.fileType === 'api_route') {
    section = 'backend';
    const cleanSub = rawPath.replace(/^backend\//, '');
    normalizedPath = cleanSub.startsWith('src/') ? `backend/${cleanSub}` : `backend/src/${cleanSub}`;
  } else if (file.agentId === 'manager' || file.fileType === 'documentation') {
    section = 'documentation';
    const cleanSub = rawPath.replace(/^docs\//, '');
    normalizedPath = `docs/${cleanSub}`;
  } else {
    section = 'root';
  }

  return {
    projectId: file.projectId,
    sourceArtifactId: file.id,
    normalizedPath,
    fileName: file.fileName,
    section,
    language: file.language,
    content: file.content,
    contentHash: hashContent(file.content),
    agentId: file.agentId,
    description: file.description,
    linesOfCode: file.linesOfCode || file.content.split('\n').length,
    sizeBytes: file.sizeBytes || new Blob([file.content]).size,
    origin: 'agent_generated',
  };
}

function nextVersionTag(versions: ProjectVersionSnapshot[]): string {
  if (versions.length === 0) return 'v1.0.0';
  const latest = versions[0]?.versionTag || 'v1.0.0';
  const match = /^v(\d+)\.(\d+)\.(\d+)$/.exec(latest);
  if (!match) return `v1.0.${versions.length}`;
  const major = Number(match[1]);
  const minor = Number(match[2]);
  const patch = Number(match[3]) + 1;
  return `v${major}.${minor}.${patch}`;
}

export const ProjectFileManagerService = {
  getWorkspace(projectId: string): ProjectWorkspaceState {
    const all = loadAllWorkspaces();
    return (
      all[projectId] || {
        projectId,
        files: [],
        pendingConflicts: [],
        versions: [],
        auditTrail: [],
      }
    );
  },

  /**
   * Collects ONLY actually generated artifacts for this project from all agents
   * and organizes them into frontend/, backend/, database/, tests/, and docs/ directories.
   * Never overwrites existing modified files without user confirmation.
   */
  collectFromAgents(project: SoftwareProject): {
    workspace: ProjectWorkspaceState;
    addedCount: number;
    conflictsDetected: number;
    skippedIdentical: number;
  } {
    const ws = this.getWorkspace(project.id);
    const rawGenerated = StorageService.getGeneratedFiles(project.id);
    const latestRun: OrchestrationRun | null = OrchestrationService.getLatestRunForProject(project.id);

    const incomingCandidates: Array<
      Omit<ManagedProjectFile, 'id' | 'versionNumber' | 'createdAt' | 'updatedAt'>
    > = [];

    // 1. Collect from StorageService generated files (Frontend, Backend, Testing agents)
    rawGenerated.forEach((gf) => {
      incomingCandidates.push(normalizeAgentArtifact(gf));
    });

    // 2. Include Manager delivery report Markdown ONLY if orchestration actually generated one
    if (latestRun?.deliveryReport?.markdownReport) {
      const md = latestRun.deliveryReport.markdownReport;
      incomingCandidates.push({
        projectId: project.id,
        sourceArtifactId: `orch-delivery-${latestRun.id}`,
        normalizedPath: 'docs/DELIVERY_REPORT.md',
        fileName: 'DELIVERY_REPORT.md',
        section: 'documentation',
        language: 'markdown',
        content: md,
        contentHash: hashContent(md),
        agentId: 'manager',
        description: 'Manager Agent Step 9 final delivery report generated from orchestration run.',
        linesOfCode: md.split('\n').length,
        sizeBytes: new Blob([md]).size,
        origin: 'agent_generated',
      });
    }

    const result = this.stageOrAddFiles(ws, incomingCandidates, 'collected');
    result.workspace.lastCollectedAt = nowIso();
    saveWorkspace(result.workspace);
    return result;
  },

  /**
   * Synchronizes agent artifacts into the organized workspace and generates
   * missing root configs (package.json, .env.example, README.md) only if not already created.
   */
  syncAfterAgentExecution(projectId: string, generateMissingConfigs = true): ProjectWorkspaceState | null {
    const project = StorageService.getSoftwareProjects().find((p) => p.id === projectId);
    if (!project) return null;

    let { workspace } = this.collectFromAgents(project);
    if (generateMissingConfigs && workspace.files.length > 0) {
      const hasRootPkg = workspace.files.some((f) => f.normalizedPath === 'package.json');
      const hasEnv = workspace.files.some((f) => f.normalizedPath === '.env.example');
      const hasReadme = workspace.files.some((f) => f.normalizedPath === 'README.md');

      if (!hasRootPkg) {
        workspace = this.generatePackageConfigs(project).workspace;
      }
      if (!hasEnv) {
        workspace = this.generateEnvExample(project).workspace;
      }
      if (!hasReadme) {
        workspace = this.generateReadme(project).workspace;
      }
    }
    return workspace;
  },

  /**
   * Adds files if completely new, skips exact content matches, or queues
   * pendingConflicts if path or filename already exists with different content.
   */
  stageOrAddFiles(
    ws: ProjectWorkspaceState,
    incomingList: Array<Omit<ManagedProjectFile, 'id' | 'versionNumber' | 'createdAt' | 'updatedAt'>>,
    auditAction: 'collected' | 'config_generated'
  ): {
    workspace: ProjectWorkspaceState;
    addedCount: number;
    conflictsDetected: number;
    skippedIdentical: number;
  } {
    let files = [...ws.files];
    let pendingConflicts = [...ws.pendingConflicts];
    const auditTrail = [...ws.auditTrail];

    let addedCount = 0;
    let conflictsDetected = 0;
    let skippedIdentical = 0;

    for (const incoming of incomingList) {
      const existingByPath = files.find(
        (f) => f.normalizedPath.toLowerCase() === incoming.normalizedPath.toLowerCase()
      );

      if (existingByPath) {
        if (existingByPath.contentHash === incoming.contentHash) {
          skippedIdentical++;
          continue;
        }

        // Exact same path with different content -> NEVER overwrite silently
        const alreadyQueued = pendingConflicts.some(
          (c) =>
            c.existingFileId === existingByPath.id &&
            c.incomingFile.contentHash === incoming.contentHash
        );
        if (!alreadyQueued) {
          conflictsDetected++;
          const conflict: FileConflictRecord = {
            id: `conf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            type: 'content_overwrite',
            incomingFile: incoming,
            existingFileId: existingByPath.id,
            existingPath: existingByPath.normalizedPath,
            existingFileName: existingByPath.fileName,
            existingHash: existingByPath.contentHash,
            existingContent: existingByPath.content,
            reason: `File "${existingByPath.normalizedPath}" already exists with different content (hash ${existingByPath.contentHash} vs ${incoming.contentHash}). Explicit confirmation is required to overwrite.`,
            detectedAt: nowIso(),
          };
          pendingConflicts = [conflict, ...pendingConflicts];
          auditTrail.unshift(
            makeAudit(
              'conflict_detected',
              incoming.normalizedPath,
              conflict.reason
            )
          );
        }
        continue;
      }

      // Check duplicate filename across a different path
      const existingSameName = files.find(
        (f) =>
          f.fileName.toLowerCase() === incoming.fileName.toLowerCase() &&
          f.normalizedPath.toLowerCase() !== incoming.normalizedPath.toLowerCase()
      );

      if (existingSameName) {
        const alreadyQueued = pendingConflicts.some(
          (c) =>
            c.existingFileId === existingSameName.id &&
            c.incomingFile.normalizedPath === incoming.normalizedPath &&
            c.incomingFile.contentHash === incoming.contentHash
        );
        if (!alreadyQueued) {
          conflictsDetected++;
          const conflict: FileConflictRecord = {
            id: `conf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            type: 'duplicate_filename',
            incomingFile: incoming,
            existingFileId: existingSameName.id,
            existingPath: existingSameName.normalizedPath,
            existingFileName: existingSameName.fileName,
            existingHash: existingSameName.contentHash,
            existingContent: existingSameName.content,
            reason: `Duplicate filename "${incoming.fileName}" conflicts with existing file at "${existingSameName.normalizedPath}". Confirm whether to replace, keep both, or discard.`,
            detectedAt: nowIso(),
          };
          pendingConflicts = [conflict, ...pendingConflicts];
          auditTrail.unshift(
            makeAudit('conflict_detected', incoming.normalizedPath, conflict.reason)
          );
        }
        continue;
      }

      const now = nowIso();
      const created: ManagedProjectFile = {
        ...incoming,
        id: `mfile-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        versionNumber: 1,
        createdAt: now,
        updatedAt: now,
      };
      files = [...files, created];
      addedCount++;
      auditTrail.unshift(
        makeAudit(
          auditAction,
          created.normalizedPath,
          `Added ${created.normalizedPath} (${created.linesOfCode} LOC, ${created.agentId} agent).`
        )
      );
    }

    const updatedWorkspace: ProjectWorkspaceState = {
      ...ws,
      files,
      pendingConflicts,
      auditTrail: auditTrail.slice(0, 100),
    };

    return {
      workspace: saveWorkspace(updatedWorkspace),
      addedCount,
      conflictsDetected,
      skippedIdentical,
    };
  },

  /**
   * Generates root/frontend/backend package.json configs grounded strictly
   * in the directories and imports present in the workspace.
   */
  generatePackageConfigs(project: SoftwareProject): {
    workspace: ProjectWorkspaceState;
    addedCount: number;
    conflictsDetected: number;
  } {
    const ws = this.getWorkspace(project.id);
    const feFiles = ws.files.filter((f) => f.section === 'frontend');
    const beFiles = ws.files.filter((f) => f.section === 'backend');
    const testFiles = ws.files.filter((f) => f.section === 'tests');
    const slug = slugify(project.title);

    const configsToCreate: Array<
      Omit<ManagedProjectFile, 'id' | 'versionNumber' | 'createdAt' | 'updatedAt'>
    > = [];

    // Frontend package.json (only if frontend source files exist)
    if (feFiles.length > 0) {
      const feSource = feFiles.map((f) => f.content).join('\n');
      const feDeps: Record<string, string> = {
        react: '^19.0.1',
        'react-dom': '^19.0.1',
      };
      if (feSource.includes('lucide-react')) feDeps['lucide-react'] = '^0.546.0';
      if (feSource.includes('motion')) feDeps['motion'] = '^12.23.24';

      const fePkg = JSON.stringify(
        {
          name: `${slug}-frontend`,
          private: true,
          version: '1.0.0',
          type: 'module',
          scripts: {
            dev: 'vite',
            build: 'vite build',
            preview: 'vite preview',
            lint: 'tsc --noEmit',
          },
          dependencies: feDeps,
          devDependencies: {
            '@types/react': '^19.0.0',
            '@types/react-dom': '^19.0.0',
            '@vitejs/plugin-react': '^5.0.0',
            tailwindcss: '^4.0.0',
            typescript: '^5.8.0',
            vite: '^6.0.0',
          },
        },
        null,
        2
      );

      configsToCreate.push({
        projectId: project.id,
        normalizedPath: 'frontend/package.json',
        fileName: 'frontend.package.json',
        section: 'frontend',
        language: 'json',
        content: fePkg,
        contentHash: hashContent(fePkg),
        agentId: 'file_manager',
        description: 'Frontend Vite + React 19 package configuration derived from collected frontend sources.',
        linesOfCode: fePkg.split('\n').length,
        sizeBytes: new Blob([fePkg]).size,
        origin: 'config_generated',
      });
    }

    // Backend package.json (only if backend source files exist)
    if (beFiles.length > 0) {
      const beSource = beFiles.map((f) => f.content).join('\n');
      const beDeps: Record<string, string> = {
        express: '^4.21.2',
        dotenv: '^16.4.7',
      };
      if (/\bpg\b|Pool|postgresql/i.test(beSource)) beDeps['pg'] = '^8.13.0';
      if (/@google\/genai/i.test(beSource)) beDeps['@google/genai'] = '^1.0.0';
      if (/\bcors\b/i.test(beSource)) beDeps['cors'] = '^2.8.5';

      const bePkg = JSON.stringify(
        {
          name: `${slug}-backend`,
          private: true,
          version: '1.0.0',
          type: 'module',
          scripts: {
            dev: 'tsx src/server.ts',
            start: 'node dist/server.js',
            lint: 'tsc --noEmit',
          },
          dependencies: beDeps,
          devDependencies: {
            '@types/express': '^4.17.21',
            '@types/node': '^22.10.0',
            tsx: '^4.19.0',
            typescript: '^5.8.0',
          },
        },
        null,
        2
      );

      configsToCreate.push({
        projectId: project.id,
        normalizedPath: 'backend/package.json',
        fileName: 'backend.package.json',
        section: 'backend',
        language: 'json',
        content: bePkg,
        contentHash: hashContent(bePkg),
        agentId: 'file_manager',
        description: 'Backend Node.js/Express package configuration derived from collected API & schema files.',
        linesOfCode: bePkg.split('\n').length,
        sizeBytes: new Blob([bePkg]).size,
        origin: 'config_generated',
      });
    }

    // Root package.json coordinating generated workspaces
    const workspaces: string[] = [];
    const scripts: Record<string, string> = {};
    if (feFiles.length > 0) {
      workspaces.push('frontend');
      scripts['dev:frontend'] = 'npm --workspace=frontend run dev';
      scripts['build:frontend'] = 'npm --workspace=frontend run build';
    }
    if (beFiles.length > 0) {
      workspaces.push('backend');
      scripts['dev:backend'] = 'npm --workspace=backend run dev';
    }
    if (testFiles.length > 0) {
      scripts['test'] = 'vitest run tests/';
    }

    const rootPkg = JSON.stringify(
      {
        name: slug,
        private: true,
        version: ws.versions[0]?.versionTag.replace(/^v/, '') || '1.0.0',
        description: project.description,
        workspaces: workspaces.length > 0 ? workspaces : undefined,
        scripts: Object.keys(scripts).length > 0 ? scripts : { status: 'echo "Project initialized"' },
        devDependencies: testFiles.length > 0 ? { vitest: '^3.0.0' } : undefined,
      },
      null,
      2
    );

    configsToCreate.push({
      projectId: project.id,
      normalizedPath: 'package.json',
      fileName: 'package.json',
      section: 'root',
      language: 'json',
      content: rootPkg,
      contentHash: hashContent(rootPkg),
      agentId: 'file_manager',
      description: 'Root workspace package.json coordinating actually generated project modules.',
      linesOfCode: rootPkg.split('\n').length,
      sizeBytes: new Blob([rootPkg]).size,
      origin: 'config_generated',
    });

    const result = this.stageOrAddFiles(ws, configsToCreate, 'config_generated');
    return {
      workspace: result.workspace,
      addedCount: result.addedCount,
      conflictsDetected: result.conflictsDetected,
    };
  },

  /**
   * Generates README.md reflecting strictly the project's actual generated files and test reports.
   */
  generateReadme(project: SoftwareProject): {
    workspace: ProjectWorkspaceState;
    addedCount: number;
    conflictsDetected: number;
  } {
    const ws = this.getWorkspace(project.id);
    const reports = StorageService.getTestReports(project.id);
    const latestReport: TestExecutionReport | null = reports[0] || null;
    const versionTag = ws.versions[0]?.versionTag || 'v1.0.0 (working tree)';

    const sourceTreeLines =
      ws.files.length > 0
        ? ws.files
            .map((f) => `- \`${f.normalizedPath}\` (${f.linesOfCode} LOC · ${f.agentId}) — ${f.description}`)
            .join('\n')
        : '_No generated source files have been collected yet._';

    const qaSection = latestReport
      ? `- **Latest Run**: ${new Date(latestReport.executedAt).toISOString()}\n- **Status**: ${latestReport.status.toUpperCase()} (${latestReport.passedCount}/${latestReport.totalTests} passed)\n- **Security Score**: ${latestReport.securityScore}/100\n- **Coverage**: ${latestReport.coveragePercentage}%`
      : '_No automated QA test runs recorded for this project yet._';

    const readmeContent = `# ${project.title}

> Generated & organized by **NEXORA AI Project File Management System** (${versionTag})

## Overview
- **Client**: ${project.clientName} (${project.clientCompany})
- **Category**: ${project.category}
- **Timeline**: ${project.targetTimeline}

${project.description}

## Requirements Scope
${project.requirements.map((r) => `- ${r}`).join('\n')}

## Collected Project Directory (${ws.files.length} files)
${sourceTreeLines}

## Environment Configuration
Copy \`.env.example\` to \`.env\` and populate non-placeholder values before running locally:

\`\`\`bash
cp .env.example .env
npm install
\`\`\`

## QA & Build Verification
${qaSection}
`;

    const result = this.stageOrAddFiles(
      ws,
      [
        {
          projectId: project.id,
          normalizedPath: 'README.md',
          fileName: 'README.md',
          section: 'documentation',
          language: 'markdown',
          content: readmeContent,
          contentHash: hashContent(readmeContent),
          agentId: 'file_manager',
          description: 'Project README generated strictly from collected workspace files and QA status.',
          linesOfCode: readmeContent.split('\n').length,
          sizeBytes: new Blob([readmeContent]).size,
          origin: 'config_generated',
        },
      ],
      'config_generated'
    );

    return {
      workspace: result.workspace,
      addedCount: result.addedCount,
      conflictsDetected: result.conflictsDetected,
    };
  },

  /**
   * Generates .env.example strictly without real secrets, scanning collected code
   * for referenced process.env variables alongside safe standard placeholders.
   */
  generateEnvExample(project: SoftwareProject): {
    workspace: ProjectWorkspaceState;
    addedCount: number;
    conflictsDetected: number;
  } {
    const ws = this.getWorkspace(project.id);
    const combinedCode = ws.files.map((f) => f.content).join('\n');
    const discoveredVars = new Set<string>(['PORT', 'NODE_ENV']);

    const envRegex = /process\.env\.([A-Z0-9_]+)/g;
    let match: RegExpExecArray | null;
    while ((match = envRegex.exec(combinedCode)) !== null) {
      discoveredVars.add(match[1]);
    }

    if (ws.files.some((f) => f.section === 'database') || /\bpg\b|postgresql/i.test(combinedCode)) {
      discoveredVars.add('DATABASE_URL');
    }
    if (/jwt|bearer|auth/i.test(combinedCode)) {
      discoveredVars.add('JWT_SECRET');
    }

    const lines: string[] = [
      `# ${project.title} — Environment Variable Template`,
      '# Replace placeholder values in a local .env file. Never commit real secrets.',
      '',
    ];

    discoveredVars.forEach((key) => {
      if (key === 'PORT') lines.push('PORT=3000');
      else if (key === 'NODE_ENV') lines.push('NODE_ENV=development');
      else if (key === 'DATABASE_URL') {
        lines.push('DATABASE_URL=postgresql://postgres:CHANGE_ME@localhost:5432/app_db');
      } else if (key.includes('SECRET') || key.includes('KEY') || key.includes('TOKEN')) {
        lines.push(`${key}=replace_with_your_${key.toLowerCase()}_placeholder`);
      } else {
        lines.push(`${key}=`);
      }
    });

    const content = lines.join('\n') + '\n';

    const result = this.stageOrAddFiles(
      ws,
      [
        {
          projectId: project.id,
          normalizedPath: '.env.example',
          fileName: '.env.example',
          section: 'documentation',
          language: 'env',
          content,
          contentHash: hashContent(content),
          agentId: 'file_manager',
          description: 'Safe environment template extracted from collected code without real secrets.',
          linesOfCode: lines.length,
          sizeBytes: new Blob([content]).size,
          origin: 'config_generated',
        },
      ],
      'config_generated'
    );

    return {
      workspace: result.workspace,
      addedCount: result.addedCount,
      conflictsDetected: result.conflictsDetected,
    };
  },

  /**
   * Resolves a pending overwrite or duplicate-filename conflict ONLY upon explicit user decision.
   */
  resolveConflict(
    projectId: string,
    conflictId: string,
    resolution: 'overwrite' | 'keep_existing' | 'keep_both_renamed'
  ): ProjectWorkspaceState {
    const ws = this.getWorkspace(projectId);
    const conflict = ws.pendingConflicts.find((c) => c.id === conflictId);
    if (!conflict) return ws;

    let files = [...ws.files];
    const auditTrail = [...ws.auditTrail];
    const now = nowIso();

    if (resolution === 'overwrite') {
      const targetIdx = files.findIndex((f) => f.id === conflict.existingFileId);
      if (targetIdx >= 0) {
        const existing = files[targetIdx];
        files[targetIdx] = {
          ...conflict.incomingFile,
          id: existing.id,
          versionNumber: existing.versionNumber + 1,
          createdAt: existing.createdAt,
          updatedAt: now,
        };
        auditTrail.unshift(
          makeAudit(
            'overwritten',
            existing.normalizedPath,
            `User confirmed overwrite of ${existing.normalizedPath} (v${existing.versionNumber} → v${existing.versionNumber + 1}).`
          )
        );
      }
    } else if (resolution === 'keep_existing') {
      auditTrail.unshift(
        makeAudit(
          'kept_existing',
          conflict.existingPath,
          `User preserved existing file "${conflict.existingPath}" and discarded incoming "${conflict.incomingFile.normalizedPath}".`
        )
      );
    } else if (resolution === 'keep_both_renamed') {
      const origPath = conflict.incomingFile.normalizedPath;
      const dotIdx = origPath.lastIndexOf('.');
      const suffix = `.v${Date.now().toString().slice(-4)}`;
      const renamedPath =
        dotIdx > origPath.lastIndexOf('/')
          ? `${origPath.slice(0, dotIdx)}${suffix}${origPath.slice(dotIdx)}`
          : `${origPath}${suffix}`;
      const renamedFileName = renamedPath.split('/').pop() || conflict.incomingFile.fileName;

      files.push({
        ...conflict.incomingFile,
        id: `mfile-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        normalizedPath: renamedPath,
        fileName: renamedFileName,
        versionNumber: 1,
        createdAt: now,
        updatedAt: now,
      });

      auditTrail.unshift(
        makeAudit(
          'renamed',
          renamedPath,
          `User resolved duplicate by keeping existing "${conflict.existingPath}" and saving incoming as "${renamedPath}".`
        )
      );
    }

    const updated: ProjectWorkspaceState = {
      ...ws,
      files,
      pendingConflicts: ws.pendingConflicts.filter((c) => c.id !== conflictId),
      auditTrail: auditTrail.slice(0, 100),
    };
    return saveWorkspace(updated);
  },

  deleteWorkspaceFile(projectId: string, fileId: string): ProjectWorkspaceState {
    const ws = this.getWorkspace(projectId);
    const target = ws.files.find((f) => f.id === fileId);
    if (!target) return ws;

    const updated: ProjectWorkspaceState = {
      ...ws,
      files: ws.files.filter((f) => f.id !== fileId),
      auditTrail: [
        makeAudit('deleted', target.normalizedPath, `Removed ${target.normalizedPath} from workspace.`),
        ...ws.auditTrail,
      ].slice(0, 100),
    };
    return saveWorkspace(updated);
  },

  /**
   * Creates an immutable semantic version snapshot of all current workspace files.
   */
  createVersionSnapshot(
    projectId: string,
    summary: string,
    createdBy = 'NEXORA File Manager'
  ): { workspace: ProjectWorkspaceState; snapshot: ProjectVersionSnapshot } {
    const ws = this.getWorkspace(projectId);
    const versionTag = nextVersionTag(ws.versions);
    const totalLinesOfCode = ws.files.reduce((acc, f) => acc + f.linesOfCode, 0);
    const totalSizeBytes = ws.files.reduce((acc, f) => acc + f.sizeBytes, 0);

    const snapshot: ProjectVersionSnapshot = {
      id: `ver-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      projectId,
      versionTag,
      summary: summary.trim() || `Snapshot ${versionTag} (${ws.files.length} files)`,
      createdBy,
      createdAt: nowIso(),
      fileCount: ws.files.length,
      totalLinesOfCode,
      totalSizeBytes,
      files: ws.files.map((f) => ({ ...f })),
    };

    const updated: ProjectWorkspaceState = {
      ...ws,
      versions: [snapshot, ...ws.versions],
      auditTrail: [
        makeAudit(
          'snapshot_created',
          versionTag,
          `Created project version ${versionTag} with ${snapshot.fileCount} files (${totalLinesOfCode} LOC).`
        ),
        ...ws.auditTrail,
      ].slice(0, 100),
    };

    return {
      workspace: saveWorkspace(updated),
      snapshot,
    };
  },

  /**
   * Restores a historical version snapshot after explicit user confirmation.
   */
  restoreVersionSnapshot(projectId: string, versionId: string): ProjectWorkspaceState {
    const ws = this.getWorkspace(projectId);
    const target = ws.versions.find((v) => v.id === versionId);
    if (!target) return ws;

    const updated: ProjectWorkspaceState = {
      ...ws,
      files: target.files.map((f) => ({ ...f })),
      pendingConflicts: [],
      auditTrail: [
        makeAudit(
          'snapshot_restored',
          target.versionTag,
          `User confirmed restore to version ${target.versionTag} (${target.fileCount} files).`
        ),
        ...ws.auditTrail,
      ].slice(0, 100),
    };
    return saveWorkspace(updated);
  },

  /**
   * Exports all collected workspace files (and optional real build reports)
   * into a genuine hierarchical .zip archive. Never includes fabricated files.
   */
  async exportAsZip(
    project: SoftwareProject,
    includeBuildReports = true
  ): Promise<{ fileName: string; fileCount: number; zipSizeBytes: number }> {
    const ws = this.getWorkspace(project.id);
    if (ws.files.length === 0) {
      throw new Error('No generated project files are in the workspace to export.');
    }

    const zip = new JSZip();
    const rootFolderName = slugify(project.title);
    const root = zip.folder(rootFolderName);
    if (!root) throw new Error('Failed to initialize ZIP root directory.');

    let exportedCount = 0;
    ws.files.forEach((file) => {
      root.file(file.normalizedPath, file.content);
      exportedCount++;
    });

    if (includeBuildReports) {
      const testReports = StorageService.getTestReports(project.id);
      const latestRun = OrchestrationService.getLatestRunForProject(project.id);

      if (testReports.length > 0) {
        root.file(
          'build-reports/qa-test-reports.json',
          JSON.stringify(testReports, null, 2)
        );
        exportedCount++;
      }

      if (latestRun?.managerReview) {
        root.file(
          'build-reports/manager-review.json',
          JSON.stringify(latestRun.managerReview, null, 2)
        );
        exportedCount++;
      }

      if (ws.auditTrail.length > 0) {
        root.file(
          'build-reports/file-audit-trail.json',
          JSON.stringify(ws.auditTrail, null, 2)
        );
        exportedCount++;
      }
    }

    const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
    const versionSuffix = ws.versions[0]?.versionTag || 'working-tree';
    const zipFileName = `${rootFolderName}-${versionSuffix}.zip`;

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = zipFileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    const updated: ProjectWorkspaceState = {
      ...ws,
      auditTrail: [
        makeAudit(
          'zip_exported',
          zipFileName,
          `Exported ${exportedCount} files into ZIP archive "${zipFileName}" (${(blob.size / 1024).toFixed(1)} KB).`
        ),
        ...ws.auditTrail,
      ].slice(0, 100),
    };
    saveWorkspace(updated);

    return {
      fileName: zipFileName,
      fileCount: exportedCount,
      zipSizeBytes: blob.size,
    };
  },
};
