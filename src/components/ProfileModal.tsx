import React, { useState } from 'react';
import { X } from 'lucide-react';
import { STAGE_LABELS } from '../shared/careerEngine.ts';
import type { StudentProfile, StudentStage } from '../shared/careerSchema.ts';

interface ProfileModalProps {
  profile: StudentProfile;
  isOpen: boolean;
  onClose: () => void;
  onSaveProfile: (updates: {
    name: string;
    location: string;
    stage: StudentStage;
    currentAcademic: string;
    targetCareer: string;
    weeklyHours: number;
  }) => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  profile,
  isOpen,
  onClose,
  onSaveProfile,
}) => {
  const [name, setName] = useState(profile.name);
  const [location, setLocation] = useState(profile.location);
  const [stage, setStage] = useState<StudentStage>(profile.stage);
  const [currentAcademic, setCurrentAcademic] = useState(profile.currentAcademic);
  const [targetCareer, setTargetCareer] = useState(profile.targetCareer);
  const [weeklyHours, setWeeklyHours] = useState(profile.weeklyHours);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({
      name: name.trim() || 'Student',
      location: location.trim() || 'India',
      stage,
      currentAcademic: currentAcademic.trim() || profile.currentAcademic,
      targetCareer: targetCareer.trim() || profile.targetCareer,
      weeklyHours: Math.max(2, Math.min(60, Number(weeklyHours) || 10)),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <h2 id="profile-modal-title" className="text-lg font-bold text-slate-900">
            Customize Student Profile
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile editor"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="student-name" className="block text-sm font-medium text-slate-700">
                Student Name
              </label>
              <input
                id="student-name"
                type="text"
                maxLength={80}
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700"
              />
            </div>

            <div>
              <label htmlFor="student-location" className="block text-sm font-medium text-slate-700">
                City / Campus
              </label>
              <input
                id="student-location"
                type="text"
                maxLength={80}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="student-stage" className="block text-sm font-medium text-slate-700">
                Current Academic Stage
              </label>
              <select
                id="student-stage"
                value={stage}
                onChange={(e) => setStage(e.target.value as StudentStage)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700"
              >
                {(Object.keys(STAGE_LABELS) as StudentStage[]).map((key) => (
                  <option key={key} value={key}>
                    {STAGE_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="weekly-hours" className="block text-sm font-medium text-slate-700">
                Weekly Study Hours ({weeklyHours} hrs)
              </label>
              <input
                id="weekly-hours"
                type="number"
                min={2}
                max={60}
                value={weeklyHours}
                onChange={(e) => setWeeklyHours(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-blue-700"
              />
            </div>
          </div>

          <div>
            <label htmlFor="current-academic" className="block text-sm font-medium text-slate-700">
              Current School / College Background
            </label>
            <input
              id="current-academic"
              type="text"
              maxLength={200}
              value={currentAcademic}
              onChange={(e) => setCurrentAcademic(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700"
            />
          </div>

          <div>
            <label htmlFor="target-career" className="block text-sm font-medium text-slate-700">
              Target Career or Stream Goal
            </label>
            <input
              id="target-career"
              type="text"
              maxLength={160}
              required
              value={targetCareer}
              onChange={(e) => setTargetCareer(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[40px] rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
