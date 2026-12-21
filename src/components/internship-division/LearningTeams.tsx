import React, { useState } from 'react';
import { LearningTeam, Mentor, InternshipTrack } from '../../types';
import { StorageService } from '../../services/storage';
import { 
  Users, 
  Plus, 
  CheckCircle2, 
  UserCheck, 
  Target, 
  Calendar, 
  Clock, 
  ChevronRight,
  BookOpen,
  X
} from 'lucide-react';

interface LearningTeamsProps {
  teams: LearningTeam[];
  mentors: Mentor[];
  onRefresh: () => void;
}

export const LearningTeams: React.FC<LearningTeamsProps> = ({
  teams,
  mentors,
  onRefresh,
}) => {
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    podName: '',
    track: 'agentic_systems' as InternshipTrack,
    mentorId: mentors[0]?.id || '',
    capstoneProject: '',
    currentSprint: 1,
    sprintGoal: '',
    meetingCadence: 'Weekly on Thursdays 15:00 UTC',
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.podName || !formData.capstoneProject) return;

    const mentor = mentors.find((m) => m.id === formData.mentorId);

    StorageService.addTeam({
      podName: formData.podName,
      track: formData.track,
      mentorId: formData.mentorId,
      mentorName: mentor ? mentor.name : 'Unassigned Mentor',
      memberNames: [],
      capstoneProject: formData.capstoneProject,
      currentSprint: Number(formData.currentSprint) || 1,
      sprintGoal: formData.sprintGoal || 'Define project architecture and setup repo',
      progressPercentage: 10,
      meetingCadence: formData.meetingCadence,
    });

    setFormData({
      podName: '',
      track: 'agentic_systems',
      mentorId: mentors[0]?.id || '',
      capstoneProject: '',
      currentSprint: 1,
      sprintGoal: '',
      meetingCadence: 'Weekly on Thursdays 15:00 UTC',
    });
    setShowCreateModal(false);
    onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white font-sans flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <span>Learning Teams &amp; Collaborative Pods</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Cohort pods paired with Staff AI Mentors to build production agentic capstone architectures.
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-medium text-xs flex items-center gap-1.5 transition-colors shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>Form New Learning Pod</span>
        </button>
      </div>

      {/* Pods Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {teams.map((pod) => (
          <div
            key={pod.id}
            className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-emerald-400/80 rounded-2xl p-6 flex flex-col justify-between transition-all space-y-4 shadow-xs hover:shadow-md"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider">
                  {pod.track.replace('_', ' ')}
                </span>
                <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-semibold">
                  Sprint {pod.currentSprint}
                </span>
              </div>

              <h3 className="text-lg font-bold text-slate-900 dark:text-white font-sans">
                {pod.podName}
              </h3>

              <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-1">
                <span className="text-[11px] text-slate-400 font-mono block">Capstone Objective</span>
                <p className="text-xs text-slate-800 dark:text-slate-200 font-semibold">{pod.capstoneProject}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  Sprint Focus: {pod.sprintGoal}
                </p>
              </div>

              {/* Progress Bar */}
              <div className="space-y-1 text-xs">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <span>Capstone Sprint Progress</span>
                  <span className="text-emerald-600 dark:text-emerald-400 tabular-nums font-bold">{pod.progressPercentage}%</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-emerald-600 h-full transition-all rounded-full"
                    style={{ width: `${pod.progressPercentage}%` }}
                  />
                </div>
              </div>

              {/* Members List */}
              <div className="space-y-1 pt-1 text-xs">
                <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">
                  Pod Members ({pod.memberNames.length}):
                </span>
                {pod.memberNames.length === 0 ? (
                  <p className="text-[11px] text-slate-400 italic">
                    No students assigned yet. Accept candidates in Admissions to populate pod roster.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1 text-[11px] text-slate-700 dark:text-slate-300">
                    {pod.memberNames.map((mem, idx) => (
                      <React.Fragment key={mem}>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{mem}</span>
                        {idx < pod.memberNames.length - 1 && <span aria-hidden="true" className="text-slate-400">·</span>}
                      </React.Fragment>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
              <div className="flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Mentor: {pod.mentorName}</span>
              </div>
              <span className="font-mono text-[11px] text-slate-400">{pod.meetingCadence}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Form New Pod Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-lg p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Form New Learning Pod</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Establish a collaborative student team around an AI capstone.</p>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Pod Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Delta Pod: LLM Evaluation Harness"
                  value={formData.podName}
                  onChange={(e) => setFormData({ ...formData, podName: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Curriculum Track</label>
                  <select
                    value={formData.track}
                    onChange={(e) => setFormData({ ...formData, track: e.target.value as InternshipTrack })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                  >
                    <option value="agentic_systems">Autonomous Agentic Systems</option>
                    <option value="fullstack_ai">Full-Stack AI &amp; UX</option>
                    <option value="llm_eval">Automated LLM Evaluation</option>
                    <option value="data_engineering">Vector Search &amp; Data</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Lead Staff Mentor</label>
                  <select
                    value={formData.mentorId}
                    onChange={(e) => setFormData({ ...formData, mentorId: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                  >
                    {mentors.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.role.split(' ')[0]})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Capstone Project Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Distributed Agentic Memory Benchmark"
                  value={formData.capstoneProject}
                  onChange={(e) => setFormData({ ...formData, capstoneProject: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Sprint 1 Goal *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Finalize architecture schema and setup Docker container harness"
                  value={formData.sprintGoal}
                  onChange={(e) => setFormData({ ...formData, sprintGoal: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-medium"
                >
                  Create Pod
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
