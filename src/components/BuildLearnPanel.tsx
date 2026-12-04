import React, { useState } from 'react';
import { ExternalLink, Hammer, Loader2, Plus } from 'lucide-react';
import { requestProjectBlueprint } from '../lib/apiClient.ts';
import { isSafeHttpUrl } from '../shared/careerEngine.ts';
import type { ProjectBlueprint, StudentProfile } from '../shared/careerSchema.ts';

interface BuildLearnPanelProps {
  profile: StudentProfile;
  onBoostSkill: (skillId: string, delta: number) => void;
  onUpdateProject: (project: ProjectBlueprint) => void;
}

export const BuildLearnPanel: React.FC<BuildLearnPanelProps> = ({
  profile,
  onBoostSkill,
  onUpdateProject,
}) => {
  const [selectedSkillId, setSelectedSkillId] = useState<string>(
    profile.skills[0]?.id ?? ''
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const chosenSkill =
    profile.skills.find((s) => s.id === selectedSkillId) ?? profile.skills[0];

  const handleGenerateProject = async () => {
    if (!chosenSkill) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const blueprint = await requestProjectBlueprint({
        stage: profile.stage,
        targetCareer: profile.targetCareer,
        focusSkill: chosenSkill.name,
        availableSkills: profile.skills.map((s) => s.name),
        weeklyHours: profile.weeklyHours,
      });
      onUpdateProject(blueprint);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to generate project plan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Block 3: Learn & Upskill */}
      <section aria-labelledby="skills-heading" className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <p className="text-xs font-medium text-blue-700">
            Block 3 <span aria-hidden="true">·</span> Learn & Upskill
          </p>
          <h1 id="skills-heading" className="mt-1 text-xl font-bold text-slate-900">
            Skill-Gap Tracker & Daily Practice Plan
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Focus on the largest gap between current proficiency and target readiness. Log daily
            practice to advance your career readiness.
          </p>
        </div>

        <ul className="divide-y divide-slate-200">
          {profile.skills.map((skill) => {
            const pct = Math.min(100, Math.round((skill.currentLevel / Math.max(1, skill.targetLevel)) * 100));
            const safeUrl = isSafeHttpUrl(skill.resourceUrl);

            return (
              <li key={skill.id} className="p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      {skill.category} <span aria-hidden="true">·</span> Target{' '}
                      <span className="font-mono tabular-nums">{skill.targetLevel}%</span>
                    </p>
                    <h2 className="mt-0.5 text-base font-semibold text-slate-900">{skill.name}</h2>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                      {skill.currentLevel}%
                    </span>
                    <button
                      type="button"
                      disabled={skill.currentLevel >= 100}
                      onClick={() => onBoostSkill(skill.id, 5)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Log +5% Practice</span>
                    </button>
                  </div>
                </div>

                <div
                  role="progressbar"
                  aria-label={`${skill.name} progress toward target`}
                  aria-valuenow={skill.currentLevel}
                  aria-valuemin={0}
                  aria-valuemax={skill.targetLevel}
                  className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100"
                >
                  <div
                    className="h-full rounded-full bg-blue-700 transition-transform duration-200"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="mt-3 flex flex-col gap-2 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between">
                  <p>
                    <span className="font-medium text-slate-800">Today&apos;s practice:</span>{' '}
                    {skill.dailyTask}
                  </p>
                  {safeUrl && (
                    <a
                      href={skill.resourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
                    >
                      <span>{skill.resourceTitle}</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Block 4: Build & Showcase */}
      <section aria-labelledby="project-heading" className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-blue-700">
              Block 4 <span aria-hidden="true">·</span> Build & Showcase
            </p>
            <h2 id="project-heading" className="mt-1 text-xl font-bold text-slate-900">
              AI-Assisted Project & Portfolio Planner
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Turn theory into proof. Generate a scoped GitHub project blueprint targeting a specific
              skill gap.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <label htmlFor="focus-skill-select" className="sr-only">
              Select priority skill for project
            </label>
            <select
              id="focus-skill-select"
              value={chosenSkill?.id ?? ''}
              onChange={(e) => setSelectedSkillId(e.target.value)}
              className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              {profile.skills.map((s) => (
                <option key={s.id} value={s.id}>
                  Focus: {s.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={loading}
              onClick={handleGenerateProject}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Hammer className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{loading ? 'Planning...' : 'Generate Project Blueprint'}</span>
            </button>
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {errorMsg}
          </div>
        )}

        <div className="mt-6 space-y-5">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {profile.activeProject.difficulty} <span aria-hidden="true">·</span>{' '}
              <span className="font-mono tabular-nums">
                Est. {profile.activeProject.estimatedHours} hours
              </span>{' '}
              <span aria-hidden="true">·</span> {profile.activeProject.techStack.join(' / ')}
            </p>
            <h3 className="mt-1 text-lg font-bold text-slate-900">
              {profile.activeProject.title}
            </h3>
            <p className="mt-1.5 text-sm text-slate-700">
              {profile.activeProject.problemStatement}
            </p>
          </div>

          <div className="border-t border-slate-200 pt-4">
            <h4 className="text-sm font-semibold text-slate-900">4-Step Build Plan</h4>
            <ol className="mt-3 space-y-2.5">
              {profile.activeProject.steps.map((step, index) => (
                <li key={index} className="flex items-start gap-3 text-sm text-slate-700">
                  <span className="font-mono text-xs font-semibold text-blue-700 pt-0.5">
                    0{index + 1}.
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <p className="border-t border-slate-200 pt-4 text-xs text-slate-600">
            <span className="font-semibold text-slate-900">GitHub Showcase Tip: </span>
            {profile.activeProject.githubShowcaseTip}
          </p>
        </div>
      </section>
    </div>
  );
};
