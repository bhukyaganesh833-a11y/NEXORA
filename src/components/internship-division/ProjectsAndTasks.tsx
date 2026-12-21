import React, { useState } from 'react';
import { ProjectTask, InternshipTrack } from '../../types';
import { StorageService } from '../../services/storage';
import { 
  CheckSquare, 
  Plus, 
  Search, 
  Calendar, 
  Award, 
  ArrowRight, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  X,
  FileCode
} from 'lucide-react';

interface ProjectsAndTasksProps {
  tasks: ProjectTask[];
  onRefresh: () => void;
  onSubmitForTask: (task: ProjectTask) => void;
}

export const ProjectsAndTasks: React.FC<ProjectsAndTasksProps> = ({
  tasks,
  onRefresh,
  onSubmitForTask,
}) => {
  const [search, setSearch] = useState('');
  const [trackFilter, setTrackFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectTask['status']>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    track: 'agentic_systems' as InternshipTrack,
    description: '',
    priority: 'high' as ProjectTask['priority'],
    dueDate: '2026-12-30',
    points: 100,
  });

  const filtered = tasks.filter((t) => {
    const matchesSearch =
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase());
    const matchesTrack = trackFilter === 'all' || t.track === trackFilter;
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    return matchesSearch && matchesTrack && matchesStatus;
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.description) return;

    StorageService.addTask({
      title: formData.title,
      track: formData.track,
      description: formData.description,
      priority: formData.priority,
      status: 'todo',
      dueDate: formData.dueDate,
      points: Number(formData.points) || 100,
    });

    setFormData({
      title: '',
      track: 'agentic_systems',
      description: '',
      priority: 'high',
      dueDate: '2026-12-30',
      points: 100,
    });
    setShowCreateModal(false);
    onRefresh();
  };

  const handleUpdateStatus = (taskId: string, status: ProjectTask['status']) => {
    StorageService.updateTaskStatus(taskId, status);
    onRefresh();
  };

  const statusColors: Record<ProjectTask['status'], { label: string; class: string }> = {
    todo: { label: 'To Do', class: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
    in_progress: { label: 'In Progress', class: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300' },
    in_review: { label: 'Under Review', class: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' },
    completed: { label: 'Certified', class: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' },
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white font-sans flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <span>Capstone Projects &amp; Sprint Tasks</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Curriculum milestone tasks benchmarked for autonomous systems, evaluation suites, and data pipelines.
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-medium text-xs flex items-center gap-1.5 transition-colors shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>Add Sprint Task</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search tasks by title, deliverable description, or track..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-600"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none"
          >
            <option value="all">All Task Statuses</option>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="in_review">In Review</option>
            <option value="completed">Completed</option>
          </select>

          <select
            value={trackFilter}
            onChange={(e) => setTrackFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none"
          >
            <option value="all">All Specialization Tracks</option>
            <option value="agentic_systems">Agentic Systems</option>
            <option value="fullstack_ai">Full-Stack AI</option>
            <option value="llm_eval">LLM Evaluation</option>
            <option value="data_engineering">Data Engineering</option>
          </select>
        </div>
      </div>

      {/* Tasks List with White Cards matching reference UI */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((task) => (
          <div
            key={task.id}
            className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-emerald-400/80 rounded-2xl p-6 flex flex-col justify-between space-y-4 transition-all shadow-xs hover:shadow-md"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider">
                  {task.track.replace('_', ' ')}
                </span>
                <div className="flex items-center gap-1.5">
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full uppercase font-semibold ${
                    task.priority === 'high' ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' : 'bg-slate-100 text-slate-700'
                  }`}>
                    {task.priority} Priority
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold tabular-nums">
                    {task.points} pts
                  </span>
                </div>
              </div>

              <h3 className="text-base font-bold text-slate-900 dark:text-white font-sans">
                {task.title}
              </h3>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {task.description}
              </p>

              <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>Due: {task.dueDate}</span>
                </div>

                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${statusColors[task.status].class}`}>
                  {statusColors[task.status].label}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <span>Update:</span>
                <select
                  value={task.status}
                  onChange={(e) => handleUpdateStatus(task.id, e.target.value as ProjectTask['status'])}
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs rounded-lg px-2 py-1 text-slate-800 dark:text-slate-200"
                >
                  <option value="todo">To Do</option>
                  <option value="in_progress">In Progress</option>
                  <option value="in_review">In Review</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              <button
                onClick={() => onSubmitForTask(task)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-medium text-xs flex items-center gap-1.5 transition-colors shadow-xs"
              >
                <FileCode className="w-3.5 h-3.5" />
                <span>Submit Deliverable</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add Task Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-lg p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Create Capstone Task</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Define a milestone assignment for apprentice pods.</p>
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
                <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Implement Distributed Agentic Memory Checkpointing"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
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
                  <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Priority</label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value as ProjectTask['priority'] })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Due Date</label>
                  <input
                    type="date"
                    required
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Point Weight (pts)</label>
                  <input
                    type="number"
                    min="10"
                    step="10"
                    value={formData.points}
                    onChange={(e) => setFormData({ ...formData, points: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Deliverable Requirements *</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Detail requirements, architectural expectations, grading criteria..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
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
                  Save Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
