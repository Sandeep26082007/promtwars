import React from 'react';
import { ArrowRight, CheckCircle2, Clock, Compass, Layers } from 'lucide-react';
import {
  evaluateOpportunityEligibility,
  SHARED_OPPORTUNITIES,
  STAGE_LABELS,
} from '../shared/careerEngine.ts';
import type {
  ReadinessMetrics,
  StudentProfile,
  WorkspaceTab,
} from '../shared/careerSchema.ts';

interface OverviewPanelProps {
  profile: StudentProfile;
  metrics: ReadinessMetrics;
  onNavigateTab: (tab: WorkspaceTab) => void;
  onToggleMilestone: (milestoneId: string) => void;
}

export const OverviewPanel: React.FC<OverviewPanelProps> = ({
  profile,
  metrics,
  onNavigateTab,
  onToggleMilestone,
}) => {
  const nextMilestone = profile.roadmap.find(
    (m) => !profile.completedMilestoneIds.includes(m.id)
  );

  const prioritySkill = [...profile.skills].sort(
    (a, b) => a.currentLevel / Math.max(1, a.targetLevel) - b.currentLevel / Math.max(1, b.targetLevel)
  )[0];

  const topOpportunity = SHARED_OPPORTUNITIES.map((opp) => ({
    opp,
    elig: evaluateOpportunityEligibility(opp, profile, metrics.overallReadiness),
  }))
    .sort((a, b) => b.elig.matchScore - a.elig.matchScore)
    .find((entry) => entry.elig.eligible) ?? {
    opp: SHARED_OPPORTUNITIES[0],
    elig: evaluateOpportunityEligibility(SHARED_OPPORTUNITIES[0], profile, metrics.overallReadiness),
  };

  return (
    <div className="space-y-8">
      {/* Primary Hero Summary */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-blue-700">
              Personal Career Workspace <span aria-hidden="true">·</span> {STAGE_LABELS[profile.stage]}
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl [text-wrap:balance]">
              From career confusion to your next verified step
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
              {profile.currentAcademic}. Your roadmap, daily skill practice, portfolio projects, and
              eligible hackathons stay connected in one place.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('discover')}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-blue-800 whitespace-nowrap shrink-0 self-start"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>Run Career Diagnostic</span>
          </button>
        </div>

        {/* 4-column KPI strip */}
        <div className="mt-8 grid grid-cols-2 divide-y divide-slate-200 border-t border-slate-200 pt-6 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="pb-4 sm:pb-0 sm:pr-6">
            <p className="text-xs font-medium text-slate-500">Career Readiness</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
              {metrics.overallReadiness}%
            </p>
          </div>
          <div className="pb-4 sm:px-6 sm:pb-0">
            <p className="text-xs font-medium text-slate-500">Milestones Done</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
              {metrics.completedMilestones}/{metrics.totalMilestones}
            </p>
          </div>
          <div className="pt-4 sm:px-6 sm:pt-0">
            <p className="text-xs font-medium text-slate-500">Skill Coverage</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
              {metrics.skillCoverage}%
            </p>
          </div>
          <div className="pt-4 sm:pl-6 sm:pt-0">
            <p className="text-xs font-medium text-slate-500">Weekly Sprint</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
              {metrics.weeklyProgress}%
            </p>
          </div>
        </div>
      </section>

      {/* Connected 3-Step Action Grid */}
      <section aria-labelledby="connected-steps-heading" className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 id="connected-steps-heading" className="text-base font-bold text-slate-900">
            Connected Next Moves
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Each building block updates your readiness score and informs your Personal AI Career Agent.
          </p>
        </div>

        <div className="divide-y divide-slate-200">
          {/* 1. Next Roadmap Milestone */}
          <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">
                01. Next Roadmap Milestone <span aria-hidden="true">·</span>{' '}
                {nextMilestone ? `${nextMilestone.estimatedWeeks} weeks` : 'All completed'}
              </p>
              <h3 className="mt-1 text-base font-semibold text-slate-900">
                {nextMilestone ? nextMilestone.title : 'All current milestones completed'}
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                {nextMilestone
                  ? `Deliverable: ${nextMilestone.deliverable}`
                  : 'Generate your next-stage roadmap to keep progressing.'}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {nextMilestone && (
                <button
                  type="button"
                  onClick={() => onToggleMilestone(nextMilestone.id)}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                >
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  <span>Mark Complete</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigateTab('roadmap')}
                className="inline-flex min-h-[40px] items-center gap-1.5 px-2 py-2 text-sm font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
              >
                <span>Open Roadmap</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* 2. Top Skill Gap + Project */}
          <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-slate-500">
                02. Priority Skill & Build Target <span aria-hidden="true">·</span>{' '}
                {profile.activeProject.difficulty}
              </p>
              <h3 className="mt-1 text-base font-semibold text-slate-900">
                {prioritySkill ? `${prioritySkill.name} (${prioritySkill.currentLevel}% -> ${prioritySkill.targetLevel}%)` : 'Core Portfolio Build'}
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Active project: {profile.activeProject.title}
              </p>
            </div>
            <div className="shrink-0">
              <button
                type="button"
                onClick={() => onNavigateTab('build')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
              >
                <Layers className="h-4 w-4 text-blue-700" aria-hidden="true" />
                <span>Plan Project & Skills</span>
              </button>
            </div>
          </div>

          {/* 3. Closest Eligible Opportunity */}
          <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">
                03. Closest Matched Opportunity <span aria-hidden="true">·</span>{' '}
                <span className="font-mono tabular-nums">{topOpportunity.opp.deadlineDays} days left</span>{' '}
                <span aria-hidden="true">·</span> {topOpportunity.elig.statusLabel}
              </p>
              <h3 className="mt-1 text-base font-semibold text-slate-900">
                {topOpportunity.opp.title}
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                {topOpportunity.opp.organizer} <span aria-hidden="true">·</span> {topOpportunity.opp.reward}
              </p>
            </div>
            <div className="shrink-0">
              <button
                type="button"
                onClick={() => onNavigateTab('opportunities')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
              >
                <Clock className="h-4 w-4 text-amber-700" aria-hidden="true" />
                <span>View Opportunities</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
