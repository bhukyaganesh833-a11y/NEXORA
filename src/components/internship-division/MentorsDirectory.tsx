import React, { useState } from 'react';
import { Mentor } from '../../types';
import { StorageService } from '../../services/storage';
import { 
  UserCheck, 
  Plus, 
  Star, 
  Calendar, 
  CheckCircle2, 
  X
} from 'lucide-react';

interface MentorsDirectoryProps {
  mentors: Mentor[];
  onRefresh: () => void;
}

export const MentorsDirectory: React.FC<MentorsDirectoryProps> = ({
  mentors,
  onRefresh,
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [bookingMentor, setBookingMentor] = useState<Mentor | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    role: 'Staff AI Research Scientist',
    organization: 'NEXORA AI Research Lab',
    expertiseInput: 'Multi-Agent Orchestration, Guardrails, Reinforcement Learning',
    officeHours: 'Tuesdays & Thursdays, 15:00 - 17:00 UTC',
    bio: '',
  });

  const handleAddMentor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.bio) return;

    StorageService.addMentor({
      name: formData.name,
      role: formData.role,
      organization: formData.organization,
      expertise: formData.expertiseInput.split(',').map((s) => s.trim()).filter(Boolean),
      activePods: [],
      officeHours: formData.officeHours,
      bio: formData.bio,
      rating: 4.95,
    });

    setFormData({
      name: '',
      role: 'Staff AI Research Scientist',
      organization: 'NEXORA AI Research Lab',
      expertiseInput: 'Multi-Agent Orchestration, Guardrails, Reinforcement Learning',
      officeHours: 'Tuesdays & Thursdays, 15:00 - 17:00 UTC',
      bio: '',
    });
    setShowAddModal(false);
    onRefresh();
  };

  const handleConfirmBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingMentor) return;
    setBookingSuccess(`Office hours session confirmed with ${bookingMentor.name} for the next scheduled slot (${bookingMentor.officeHours}). A calendar invite has been dispatched.`);
    setTimeout(() => {
      setBookingSuccess(null);
      setBookingMentor(null);
    }, 3500);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white font-sans flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            <span>Staff AI Mentorship &amp; Faculty Roster</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Senior AI research scientists and enterprise systems architects dedicated to mentoring student engineering pods.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-purple-600 dark:hover:bg-purple-500 text-white font-medium text-xs flex items-center gap-1.5 transition-colors shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>Add Mentor Profile</span>
        </button>
      </div>

      {bookingSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 dark:bg-emerald-950/70 dark:border-emerald-800 dark:text-emerald-300 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{bookingSuccess}</span>
        </div>
      )}

      {/* Mentors Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {mentors.map((m) => (
          <div
            key={m.id}
            className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-purple-400/80 rounded-2xl p-6 flex flex-col justify-between transition-all space-y-4 shadow-xs hover:shadow-md"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white font-sans">{m.name}</h3>
                  <p className="text-xs text-purple-600 dark:text-purple-400 font-semibold mt-0.5">{m.role}</p>
                  <p className="text-[11px] text-slate-400 font-mono">{m.organization}</p>
                </div>

                <div className="flex items-center gap-1 text-xs font-mono text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-2.5 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                  <span className="tabular-nums font-bold">{m.rating.toFixed(2)}</span>
                </div>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                {m.bio}
              </p>

              {/* Specializations */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1 text-xs">
                <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">
                  Core Specializations:
                </span>
                <div className="flex flex-wrap gap-1 text-[11px] text-slate-700 dark:text-slate-300">
                  {m.expertise.map((exp, idx) => (
                    <React.Fragment key={exp}>
                      <span className="font-medium">{exp}</span>
                      {idx < m.expertise.length - 1 && <span aria-hidden="true" className="text-slate-400">·</span>}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              {/* Office Hours */}
              <div className="p-2.5 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/80 dark:border-slate-800 text-[11px] space-y-0.5">
                <span className="text-slate-400 font-mono block">Weekly Office Hours:</span>
                <span className="text-slate-800 dark:text-slate-200 font-semibold block">{m.officeHours}</span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-[11px] font-mono text-slate-400">
                {m.activePods.length} Active Pod{m.activePods.length === 1 ? '' : 's'}
              </span>

              <button
                onClick={() => setBookingMentor(m)}
                className="px-4 py-2 rounded-xl bg-purple-50 text-purple-700 hover:bg-purple-100 dark:bg-purple-950 dark:text-purple-300 border border-purple-200 dark:border-purple-800 text-xs font-semibold transition-colors flex items-center gap-1.5"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Book 1-on-1</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Book Office Hours Modal */}
      {bookingMentor && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-md p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Book Office Hours</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">1-on-1 technical review with {bookingMentor.name}</p>
              </div>
              <button
                onClick={() => setBookingMentor(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmBooking} className="space-y-4 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-1">
                <span className="text-slate-400 text-[11px] block font-mono">Available Window:</span>
                <span className="text-purple-700 dark:text-purple-300 font-semibold">{bookingMentor.officeHours}</span>
              </div>

              <div>
                <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Student / Pod Member Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Alex Morgan"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-purple-600"
                />
              </div>

              <div>
                <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Discussion Topic / Blockers *</label>
                <textarea
                  required
                  rows={3}
                  placeholder="e.g. Need assistance with multi-agent state rollback logic and latency optimization..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-purple-600"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setBookingMentor(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-purple-600 dark:hover:bg-purple-500 text-white font-medium"
                >
                  Confirm Reservation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Mentor Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-lg p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Add Staff AI Mentor</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Expand the technical faculty roster for apprentice pods.</p>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddMentor} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Mentor Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dr. Soren Larsen"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-purple-600"
                  />
                </div>
                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Role / Title *</label>
                  <input
                    type="text"
                    required
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-purple-600"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Organization / Lab</label>
                <input
                  type="text"
                  value={formData.organization}
                  onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-purple-600"
                />
              </div>

              <div>
                <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Specializations (comma-separated)</label>
                <input
                  type="text"
                  value={formData.expertiseInput}
                  onChange={(e) => setFormData({ ...formData, expertiseInput: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-purple-600"
                />
              </div>

              <div>
                <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Office Hours Schedule</label>
                <input
                  type="text"
                  value={formData.officeHours}
                  onChange={(e) => setFormData({ ...formData, officeHours: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-purple-600"
                />
              </div>

              <div>
                <label className="text-slate-700 dark:text-slate-300 font-medium block mb-1">Biographical Background *</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Detail industry background, research achievements, and mentoring style..."
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-purple-600"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-purple-600 dark:hover:bg-purple-500 text-white font-medium"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
