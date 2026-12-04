import React, { useState } from 'react';
import { Check, Loader2, RefreshCw } from 'lucide-react';
import { requestCareerRoadmap } from '../lib/apiClient.ts';
import { STAGE_LABELS } from '../shared/careerEngine.ts';
import type {
  MilestoneTimeframe,
  RoadmapMilestone,
  StudentProfile,
} from '../shared/careerSchema.ts';

interface RoadmapPanelProps {
  profile: StudentProfile;
  onToggleMilestone: (milestoneId: string) => void;
  onReplaceRoadmap: (milestones: RoadmapMilestone[]) => void;
}

const TIMEFRAME_ORDER: Array<{ key: MilestoneTimeframe; label: string; subtitle: string }> = [
  { key: 'short_term', label: 'Short-Term Steps', subtitle: 'Immediate 1–4 week priorities' },
  { key: 'mid_term', label: 'Mid-Term Execution', subtitle: 'Projects, certificates & exams' },
  { key: 'long_term', label: 'Long-Term Target', subtitle: 'Degree, internship or placement outcome' },
  { key: 'alternative', label: 'Alternative Pathway', subtitle: 'Parallel backup route if plans shift' },
];

export const RoadmapPanel: React.FC<RoadmapPanelProps> = ({
  profile,
  onToggleMilestone,
  onReplaceRoadmap,
}) => {
  const [loading, setLoading] = useState(false);
  const [roadmapNote, setRoadmapNote] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleRegenerateRoadmap = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const result = await requestCareerRoadmap({
        stage: profile.stage,
        targetCareer: profile.targetCareer,
        currentAcademic: profile.currentAcademic,
        weeklyHours: profile.weeklyHours,
        currentSkillNames: profile.skills.map((s) => `${s.name} (${s.currentLevel}%)`),
      });
      if (result.milestones.length > 0) {
        onReplaceRoadmap(result.milestones);
        setRoadmapNote(result.roadmapNote);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to adapt roadmap.');
    } finally {
      setLoading(false);
    }
  };

  const completedSet = new Set(profile.completedMilestoneIds);

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium text-blue-700">
              Block 2 <span aria-hidden="true">·</span> Build Your Career Roadmap
            </p>
            <h1 className="mt-1 text-xl font-bold text-slate-900">
              Step-by-Step Pathway for {profile.targetCareer}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Stage: {STAGE_LABELS[profile.stage]} <span aria-hidden="true">·</span> Check off
              milestones to update your readiness score and Career Agent plan.
            </p>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleRegenerateRoadmap}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{loading ? 'Adapting...' : 'Adapt Roadmap with AI'}</span>
          </button>
        </div>

        {roadmapNote && (
          <p className="mt-4 rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-3 text-sm text-slate-800">
            {roadmapNote}
          </p>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {errorMsg}
          </div>
        )}
      </section>

      {TIMEFRAME_ORDER.map((group) => {
        const items = profile.roadmap.filter((m) => m.timeframe === group.key);
        if (items.length === 0) return null;

        return (
          <section
            key={group.key}
            aria-labelledby={`group-${group.key}`}
            className="rounded-xl border border-slate-200 bg-white"
          >
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 id={`group-${group.key}`} className="text-base font-bold text-slate-900">
                {group.label}
              </h2>
              <p className="text-xs text-slate-500">{group.subtitle}</p>
            </div>

            <ul className="divide-y divide-slate-200">
              {items.map((milestone) => {
                const isDone = completedSet.has(milestone.id);
                return (
                  <li key={milestone.id} className="p-5 sm:px-6">
                    <div className="flex items-start gap-4">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isDone}
                        aria-label={`Mark milestone "${milestone.title}" as ${isDone ? 'incomplete' : 'complete'}`}
                        onClick={() => onToggleMilestone(milestone.id)}
                        className={`mt-0.5 flex h-6 w-6 min-h-[24px] min-w-[24px] shrink-0 items-center justify-center rounded-md border transition-colors ${
                          isDone
                            ? 'border-emerald-700 bg-emerald-700 text-white'
                            : 'border-slate-300 bg-white text-transparent hover:border-blue-700'
                        }`}
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3
                            className={`text-base font-semibold ${
                              isDone ? 'text-slate-500 line-through' : 'text-slate-900'
                            }`}
                          >
                            {milestone.title}
                          </h3>
                          <span className="font-mono text-xs tabular-nums text-slate-500">
                            {isDone ? 'Completed' : 'In Progress'} <span aria-hidden="true">·</span>{' '}
                            {milestone.estimatedWeeks}w
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-slate-600">{milestone.description}</p>
                        <p className="mt-2 text-xs font-medium text-slate-700">
                          Deliverable: <span className="font-normal text-slate-600">{milestone.deliverable}</span>
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
};
