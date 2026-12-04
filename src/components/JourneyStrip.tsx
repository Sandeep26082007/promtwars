import React from 'react';
import { STAGE_LABELS } from '../shared/careerEngine.ts';
import type { StudentProfile, StudentStage } from '../shared/careerSchema.ts';

interface JourneyStripProps {
  profile: StudentProfile;
  onSelectStage: (stage: StudentStage) => void;
}

const ORDERED_STAGES: Array<{ id: StudentStage; shortLabel: string }> = [
  { id: 'class10', shortLabel: '1. Class 10 Graduate' },
  { id: 'intermediate', shortLabel: '2. Intermediate (11–12)' },
  { id: 'undergrad', shortLabel: '3. College Builder' },
  { id: 'final_year', shortLabel: '4. Final Year Ready' },
];

export const JourneyStrip: React.FC<JourneyStripProps> = ({ profile, onSelectStage }) => {
  return (
    <section
      aria-label="Student journey stage selector"
      className="border-b border-slate-200 bg-slate-50"
    >
      <div className="mx-auto flex max-w-[1400px] flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500">
            Live Student Journey <span aria-hidden="true">·</span> {profile.name}{' '}
            <span aria-hidden="true">·</span> {profile.location}{' '}
            <span aria-hidden="true">·</span>{' '}
            <span className="font-mono tabular-nums">{profile.weeklyHours} hrs/week</span>
          </p>
          <p className="mt-0.5 truncate text-sm font-semibold text-slate-900">
            {STAGE_LABELS[profile.stage]} <span aria-hidden="true">/</span> {profile.targetCareer}
          </p>
        </div>

        <div
          role="group"
          aria-label="Switch student lifecycle stage"
          className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1"
        >
          {ORDERED_STAGES.map((stageItem) => {
            const isActive = profile.stage === stageItem.id;
            return (
              <button
                key={stageItem.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onSelectStage(stageItem.id)}
                className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {stageItem.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
