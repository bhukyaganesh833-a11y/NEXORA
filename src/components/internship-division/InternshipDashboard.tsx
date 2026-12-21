import React, { useState } from 'react';
import { 
  StudentApplication, 
  LearningTeam, 
  Mentor, 
  ProjectTask, 
  Submission 
} from '../../types';
import { StudentApplications } from './StudentApplications';
import { LearningTeams } from './LearningTeams';
import { MentorsDirectory } from './MentorsDirectory';
import { ProjectsAndTasks } from './ProjectsAndTasks';
import { SubmissionsAndFeedback } from './SubmissionsAndFeedback';
import { InternshipRolesDirectory } from './InternshipRolesDirectory';
import { AIInternAssistantModal } from './AIInternAssistantModal';
import { 
  GraduationCap, 
  FileText, 
  Users, 
  UserCheck, 
  CheckSquare, 
  Award,
  BookOpen,
  Bot
} from 'lucide-react';

interface InternshipDashboardProps {
  applications: StudentApplication[];
  teams: LearningTeam[];
  mentors: Mentor[];
  tasks: ProjectTask[];
  submissions: Submission[];
  onRefreshData: () => void;
  initialTab?: 'roles' | 'applications' | 'teams' | 'mentors' | 'tasks' | 'submissions';
}

export const InternshipDashboard: React.FC<InternshipDashboardProps> = ({
  applications,
  teams,
  mentors,
  tasks,
  submissions,
  onRefreshData,
  initialTab = 'roles',
}) => {
  const [activeTab, setActiveTab] = useState<'roles' | 'applications' | 'teams' | 'mentors' | 'tasks' | 'submissions'>(initialTab);
  const [targetTaskForSubmission, setTargetTaskForSubmission] = useState<ProjectTask | null>(null);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);

  const handleSubmitForTask = (task: ProjectTask) => {
    setTargetTaskForSubmission(task);
    setActiveTab('submissions');
  };

  const pendingSubmissionsCount = submissions.filter((s) => s.status === 'pending_review').length;

  return (
    <div className="space-y-6">
      <AIInternAssistantModal
        isOpen={isAssistantOpen}
        onClose={() => setIsAssistantOpen(false)}
        internName="Apprentice"
        assignedProject="NEXORA AI Software Engineering"
      />

      {/* Division Sub-Navigation Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-slate-900 dark:text-white font-sans whitespace-nowrap">
                Student Internship Management System
              </h1>
              <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                Paid &amp; Unpaid Tracks
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
              Recruitment, AI mentorship, collaborative learning pods, sprint projects, and verifiable evaluations
            </p>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setIsAssistantOpen(true)}
            className="px-3 py-1.5 text-xs font-semibold rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm flex items-center gap-1.5 hover:from-emerald-500 hover:to-teal-500 transition-all"
          >
            <Bot className="w-3.5 h-3.5" />
            <span>AI Mentor Bot</span>
          </button>

          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-850 rounded-full shrink-0 overflow-x-auto max-w-full">
            <button
              onClick={() => setActiveTab('roles')}
              className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === 'roles'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Roles &amp; Tracks</span>
            </button>

            <button
              onClick={() => setActiveTab('applications')}
              className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === 'applications'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Applications</span>
              {applications.length > 0 && (
                <span className={`font-mono text-[10px] px-1.5 py-0.2 rounded-full ${
                  activeTab === 'applications' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300'
                }`}>
                  {applications.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('teams')}
              className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === 'teams'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Learning Pods</span>
            </button>

            <button
              onClick={() => setActiveTab('mentors')}
              className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === 'mentors'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Mentors Roster</span>
            </button>

            <button
              onClick={() => setActiveTab('tasks')}
              className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === 'tasks'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span>Sprint Tasks</span>
            </button>

            <button
              onClick={() => setActiveTab('submissions')}
              className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === 'submissions'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>Deliverables &amp; Rubric</span>
              {pendingSubmissionsCount > 0 && (
                <span className={`font-mono text-[10px] px-1.5 py-0.2 rounded-full ${
                  activeTab === 'submissions' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300'
                }`}>
                  {pendingSubmissionsCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Tab Panels */}
      {activeTab === 'roles' && <InternshipRolesDirectory />}

      {activeTab === 'applications' && (
        <StudentApplications
          applications={applications}
          teams={teams}
          onRefresh={onRefreshData}
        />
      )}

      {activeTab === 'teams' && (
        <LearningTeams
          teams={teams}
          mentors={mentors}
          onRefresh={onRefreshData}
        />
      )}

      {activeTab === 'mentors' && (
        <MentorsDirectory
          mentors={mentors}
          onRefresh={onRefreshData}
        />
      )}

      {activeTab === 'tasks' && (
        <ProjectsAndTasks
          tasks={tasks}
          onRefresh={onRefreshData}
          onSubmitForTask={handleSubmitForTask}
        />
      )}

      {activeTab === 'submissions' && (
        <SubmissionsAndFeedback
          submissions={submissions}
          tasks={tasks}
          teams={teams}
          onRefresh={onRefreshData}
          preselectedTask={targetTaskForSubmission}
        />
      )}
    </div>
  );
};
export default InternshipDashboard;
