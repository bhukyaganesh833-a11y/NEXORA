import React, { useState } from 'react';
import {
  GraduationCap,
  Sparkles,
  CheckCircle2,
  Clock,
  DollarSign,
  ShieldCheck,
  BookOpen,
  Award,
  Users,
  Code2,
  Bot,
  Database,
  CheckSquare,
  Target,
  Palette
} from 'lucide-react';

export interface InternshipRoleDefinition {
  id: string;
  title: string;
  department: string;
  icon: any;
  badgeColor: string;
  duration: string;
  eligibility: string;
  stipend: string;
  workingHours: string;
  description: string;
  requiredSkills: string[];
  responsibilities: string[];
  learningOutcomes: string[];
  projectAssignments: string[];
  evaluationCriteria: string[];
}

export const INTERNSHIP_ROLES: InternshipRoleDefinition[] = [
  {
    id: 'ai_agent_dev',
    title: 'AI Agent Development Intern',
    department: 'AI & Autonomous Systems',
    icon: Bot,
    badgeColor: 'bg-purple-950 text-purple-300 border-purple-800',
    duration: '12 Weeks',
    eligibility: 'Computer Science, AI/ML or Software Engineering Undergraduates / Postgraduates',
    stipend: '$1,200 / month (Paid Track available) or Academic Credit',
    workingHours: '20 hrs / week (Flexible Remote)',
    description: 'Design, test, and optimize autonomous LLM agent workflows, multi-turn reasoning prompts, tool use, and vector RAG pipelines within the NEXORA AI platform.',
    requiredSkills: ['Python or TypeScript', 'LLM Prompt Engineering', 'REST APIs', 'Basic LangChain / Gemini API familiarity'],
    responsibilities: [
      'Build and refine specialized AI agent system prompts.',
      'Implement tool-calling and structured JSON schema validations.',
      'Evaluate agent reasoning latency and token optimization.'
    ],
    learningOutcomes: [
      'Mastery of state-of-the-art LLM orchestration architectures.',
      'Practical experience with Gemini SDK and vector databases.',
      'Production debugging of multi-agent execution loops.'
    ],
    projectAssignments: [
      'Enhance Manager Agent PRD decomposition logic.',
      'Implement automated multi-turn testing assertions for agent outputs.'
    ],
    evaluationCriteria: [
      'Prompt reliability and schema adherence rate (>95%).',
      'Code quality and documentation thoroughness.',
      'Mentor evaluation of problem-solving approach.'
    ]
  },
  {
    id: 'frontend_dev',
    title: 'Frontend Development Intern',
    department: 'Web Engineering & UI/UX',
    icon: Code2,
    badgeColor: 'bg-cyan-950 text-cyan-300 border-cyan-800',
    duration: '10 Weeks',
    eligibility: 'Web Engineering Students or React Enthusiasts',
    stipend: '$1,000 / month (Paid Track) or Unpaid Apprenticeship',
    workingHours: '20 hrs / week',
    description: 'Develop responsive, high-performance React 19 dashboards, real-time telemetry viewers, and client portals adhering to NEXORA enterprise design system.',
    requiredSkills: ['React 19 / TypeScript', 'Tailwind CSS v4', 'State Management', 'REST / WebSockets'],
    responsibilities: [
      'Implement accessible component interfaces and responsive layouts.',
      'Integrate client-side state with backend Firestore snapshots.',
      'Optimize bundle performance and rendering speed.'
    ],
    learningOutcomes: [
      'Enterprise-grade React application architecture.',
      'Advanced Tailwind CSS styling and dark mode design.',
      'Client-side state synchronization patterns.'
    ],
    projectAssignments: [
      'Build real-time Agent Telemetry inspection widgets.',
      'Create responsive Client Portal milestone tracking views.'
    ],
    evaluationCriteria: [
      'UI fidelity against enterprise design standards.',
      'Code maintainability and TypeScript strictness.',
      'Responsive design across mobile, tablet, and desktop.'
    ]
  },
  {
    id: 'backend_dev',
    title: 'Backend Development Intern',
    department: 'Cloud Infrastructure & API',
    icon: Database,
    badgeColor: 'bg-emerald-950 text-emerald-300 border-emerald-800',
    duration: '12 Weeks',
    eligibility: 'Computer Science Undergraduates with Node.js/Express familiarity',
    stipend: '$1,200 / month (Paid Track)',
    workingHours: '20 hrs / week',
    description: 'Build secure Express API gateways, rate limiters, Firestore security rules, webhook verification handlers, and database synchronization logic.',
    requiredSkills: ['Node.js & Express', 'TypeScript', 'Firebase Firestore & Auth', 'REST API Design'],
    responsibilities: [
      'Implement secure server-side API proxy routes.',
      'Write and test strict Firestore security rules.',
      'Handle payload validation and structured error responses.'
    ],
    learningOutcomes: [
      'Secure backend API design and rate-limiting patterns.',
      'Firestore NoSQL data modeling and security rules.',
      'Webhook verification and HMAC signature validation.'
    ],
    projectAssignments: [
      'Implement Sellbird webhook signature verification middleware.',
      'Build automated database backup and export handlers.'
    ],
    evaluationCriteria: [
      'API reliability and error handling robustness.',
      'Security posture and input validation rigor.',
      'Test coverage of backend routes.'
    ]
  },
  {
    id: 'software_testing',
    title: 'Software Testing Intern',
    department: 'Quality Assurance & SecOps',
    icon: CheckSquare,
    badgeColor: 'bg-pink-950 text-pink-300 border-pink-800',
    duration: '8 Weeks',
    eligibility: 'Students interested in QA automation, security auditing, and software reliability',
    stipend: '$900 / month (Paid Track)',
    workingHours: '20 hrs / week',
    description: 'Run automated static code verification suites, penetration checks, assertion test runners, and generate comprehensive QA certification reports.',
    requiredSkills: ['JavaScript / TypeScript', 'Testing Frameworks (Jest/Vitest)', 'Security Auditing Basics', 'CI/CD Pipelines'],
    responsibilities: [
      'Design comprehensive test suites for generated code artifacts.',
      'Identify security vulnerabilities and regression bugs.',
      'Validate acceptance criteria before human delivery sign-off.'
    ],
    learningOutcomes: [
      'Automated testing strategies for AI-generated code.',
      'Static analysis and security hardening best practices.',
      'QA reporting and failure reproduction workflows.'
    ],
    projectAssignments: [
      'Expand static code verification suite for React components.',
      'Build automated vulnerability scanning checks.'
    ],
    evaluationCriteria: [
      'Thoroughness of bug identification and test reports.',
      'Accuracy of QA assertions and reproducibility.',
      'Collaboration with developer agents.'
    ]
  },
  {
    id: 'business_dev',
    title: 'Business Development Intern',
    department: 'Sales & Growth',
    icon: Target,
    badgeColor: 'bg-amber-950 text-amber-300 border-amber-800',
    duration: '10 Weeks',
    eligibility: 'Business, Economics, or Tech Entrepreneurship Students',
    stipend: '$1,000 / month + Performance Bonus',
    workingHours: '20 hrs / week',
    description: 'Manage prospect pipelines, analyze B2B market segments, configure Client Acquisition Agent prompts, and coordinate client outreach.',
    requiredSkills: ['B2B Market Research', 'CRM & Pipeline Management', 'Professional Communication', 'Data Analysis'],
    responsibilities: [
      'Qualify inbound enquiries and analyze prospect requirements.',
      'Optimize Client Acquisition Agent target niches.',
      'Draft professional proposals and follow-up schedules.'
    ],
    learningOutcomes: [
      'AI-driven B2B sales automation workflows.',
      'Prospect qualification and proposal engineering.',
      'CRM pipeline management and compliance adherence.'
    ],
    projectAssignments: [
      'Test Sellbird webhook integration scenarios.',
      'Analyze conversion metrics across lead stages.'
    ],
    evaluationCriteria: [
      'Lead qualification accuracy and CRM hygiene.',
      'Quality of prospect research and outreach drafts.',
      'Conversion tracking and reporting.'
    ]
  },
  {
    id: 'ui_ux_design',
    title: 'UI/UX Design Intern',
    department: 'Product Design',
    icon: Palette,
    badgeColor: 'bg-blue-950 text-blue-300 border-blue-800',
    duration: '10 Weeks',
    eligibility: 'Design Students with Figma and component design experience',
    stipend: '$1,000 / month (Paid Track)',
    workingHours: '20 hrs / week',
    description: 'Design intuitive enterprise SaaS interfaces, dark theme color palettes, user journey flows, and reusable design system tokens.',
    requiredSkills: ['Figma / Prototyping', 'Enterprise UI/UX Principles', 'Accessibility (WCAG)', 'Tailwind Design Systems'],
    responsibilities: [
      'Create wireframes and high-fidelity mockups for new modules.',
      'Establish consistent typography and component guidelines.',
      'Conduct usability reviews for client dashboards.'
    ],
    learningOutcomes: [
      'Designing complex B2B enterprise SaaS workflows.',
      'Dark mode optimization and data-dense dashboards.',
      'Translating design mockups into Tailwind CSS variables.'
    ],
    projectAssignments: [
      'Design Client Communication Center mobile views.',
      'Refine CEO Executive Analytics visual hierarchy.'
    ],
    evaluationCriteria: [
      'Visual polish and adherence to dark premium theme.',
      'User experience clarity and workflow efficiency.',
      'Design handoff documentation.'
    ]
  }
];

export const InternshipRolesDirectory: React.FC = () => {
  const [selectedRole, setSelectedRole] = useState<InternshipRoleDefinition>(INTERNSHIP_ROLES[0]);

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-gradient-to-r from-emerald-950/60 via-[#0b1026] to-cyan-950/50 border border-emerald-900/40 shadow-xl space-y-2">
        <span className="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-emerald-900/50 text-emerald-300 border border-emerald-700/50 uppercase tracking-widest">
          NEXORA APPRENTICESHIP PROGRAM
        </span>
        <h2 className="text-xl md:text-2xl font-extrabold text-white">
          Internship Roles &amp; Transparency Directory
        </h2>
        <p className="text-slate-300 text-xs max-w-3xl">
          Explore our structured 8–12 week internship roles. All tracks offer flexible remote hours (20 hrs/week), transparent paid stipends ($900–$1,200/month) or academic credit options, direct mentorship by senior engineers, and verified certificate issuance upon successful capstone defense.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Roles List */}
        <div className="space-y-3">
          <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 font-bold px-1">
            Available Apprenticeship Roles
          </h3>
          {INTERNSHIP_ROLES.map((role) => {
            const Icon = role.icon;
            const isSelected = selectedRole.id === role.id;
            return (
              <div
                key={role.id}
                onClick={() => setSelectedRole(role)}
                className={`p-4 rounded-xl cursor-pointer border transition-all ${
                  isSelected
                    ? 'bg-emerald-950/40 border-emerald-500/60 shadow-lg shadow-emerald-950/30'
                    : 'bg-[#070b1c] border-purple-900/30 hover:border-purple-700/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-950 text-emerald-400 border border-emerald-800 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-white text-xs truncate">{role.title}</h4>
                    <p className="text-[11px] text-slate-400 truncate">{role.department}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Role Deep Inspector */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-[#070b1c] border border-purple-900/30 space-y-6 shadow-xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-purple-900/30 pb-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono border ${selectedRole.badgeColor}`}>
                  {selectedRole.department}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-950 text-emerald-300 border border-emerald-800">
                  {selectedRole.duration}
                </span>
              </div>
              <h3 className="text-xl font-extrabold text-white">{selectedRole.title}</h3>
            </div>

            <div className="text-right">
              <div className="text-xs font-bold text-emerald-400">{selectedRole.stipend}</div>
              <div className="text-[11px] text-slate-400">{selectedRole.workingHours}</div>
            </div>
          </div>

          <div className="space-y-4 text-xs text-slate-300">
            <div>
              <h4 className="font-mono text-[11px] uppercase tracking-wider text-slate-400 mb-1">Role Description</h4>
              <p className="leading-relaxed">{selectedRole.description}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-[#040714] border border-purple-900/40 space-y-2">
                <h4 className="font-mono text-[11px] uppercase tracking-wider text-cyan-400 font-bold">Required Skills</h4>
                <ul className="space-y-1.5 list-disc list-inside text-slate-300">
                  {selectedRole.requiredSkills.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-[#040714] border border-purple-900/40 space-y-2">
                <h4 className="font-mono text-[11px] uppercase tracking-wider text-purple-400 font-bold">Learning Outcomes</h4>
                <ul className="space-y-1.5 list-disc list-inside text-slate-300">
                  {selectedRole.learningOutcomes.map((o, idx) => (
                    <li key={idx}>{o}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#040714] border border-purple-900/40 space-y-2">
              <h4 className="font-mono text-[11px] uppercase tracking-wider text-emerald-400 font-bold">Core Project Assignments</h4>
              <ul className="space-y-1.5 list-disc list-inside text-slate-300">
                {selectedRole.projectAssignments.map((p, idx) => (
                  <li key={idx}>{p}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-[#040714] border border-purple-900/40 space-y-2">
              <h4 className="font-mono text-[11px] uppercase tracking-wider text-amber-400 font-bold">Evaluation Criteria &amp; Eligibility</h4>
              <p className="text-slate-400 mb-2"><strong>Eligibility:</strong> {selectedRole.eligibility}</p>
              <ul className="space-y-1.5 list-disc list-inside text-slate-300">
                {selectedRole.evaluationCriteria.map((c, idx) => (
                  <li key={idx}>{c}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default InternshipRolesDirectory;
