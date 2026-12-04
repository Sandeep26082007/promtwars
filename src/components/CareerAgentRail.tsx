import React, { useState } from 'react';
import { Check, Loader2, Send, Sparkles } from 'lucide-react';
import { requestAgentPlan } from '../lib/apiClient.ts';
import {
  evaluateOpportunityEligibility,
  SHARED_OPPORTUNITIES,
} from '../shared/careerEngine.ts';
import type {
  AgentPlanResponse,
  ReadinessMetrics,
  RoadmapMilestone,
  StudentProfile,
} from '../shared/careerSchema.ts';

interface CareerAgentRailProps {
  profile: StudentProfile;
  metrics: ReadinessMetrics;
  onToggleWeeklyAction: (actionId: string) => void;
  onUpdateWeeklyPlan: (plan: AgentPlanResponse) => void;
  onApproveProposedMilestone: (milestone: RoadmapMilestone) => void;
  onDismissProposal: () => void;
}

export const CareerAgentRail: React.FC<CareerAgentRailProps> = ({
  profile,
  metrics,
  onToggleWeeklyAction,
  onUpdateWeeklyPlan,
  onApproveProposedMilestone,
  onDismissProposal,
}) => {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleRunAgent = async (customQuestion = question) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const weakestSkills = [...profile.skills]
        .sort(
          (a, b) =>
            a.currentLevel / Math.max(1, a.targetLevel) -
            b.currentLevel / Math.max(1, b.targetLevel)
        )
        .slice(0, 3)
        .map((s) => `${s.name} (${s.currentLevel}%/${s.targetLevel}%)`);

      const upcomingOpportunities = SHARED_OPPORTUNITIES.map((opp) => {
        const elig = evaluateOpportunityEligibility(opp, profile, metrics.overallReadiness);
        return {
          title: opp.title,
          deadlineDays: opp.deadlineDays,
          statusLabel: elig.statusLabel,
        };
      }).slice(0, 3);

      const nextPlan = await requestAgentPlan({
        stage: profile.stage,
        studentName: profile.name,
        targetCareer: profile.targetCareer,
        weeklyHours: profile.weeklyHours,
        readinessPercent: metrics.overallReadiness,
        completedMilestones: metrics.completedMilestones,
        totalMilestones: metrics.totalMilestones,
        weakestSkills,
        upcomingOpportunities,
        question: customQuestion,
      });

      onUpdateWeeklyPlan(nextPlan);
      setQuestion('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach Career Agent.');
    } finally {
      setLoading(false);
    }
  };

  const completedActionSet = new Set(profile.completedActionIds);
  const totalWeeklyMinutes = profile.weeklyPlan.weeklyActions.reduce(
    (acc, item) => acc + item.minutes,
    0
  );

  return (
    <aside
      aria-label="Personal AI Career Agent"
      className="rounded-xl border border-slate-200 bg-white"
    >
      <div className="border-b border-slate-200 px-5 py-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-blue-700">
              Block 8 <span aria-hidden="true">·</span> Personal Career Agent
            </p>
            <h2 className="mt-0.5 text-base font-bold text-slate-900">
              Weekly Action Companion
            </h2>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-500">
            {Math.round(totalWeeklyMinutes / 60)}h / {profile.weeklyHours}h budget
          </span>
        </div>
      </div>

      <div className="space-y-5 p-5">
        {/* Proactive Brief */}
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-slate-900">
            {profile.weeklyPlan.agentHeadline}
          </h3>
          <p className="text-xs leading-relaxed text-slate-600">
            {profile.weeklyPlan.proactiveNudge}
          </p>
        </div>

        {/* Connected Weekly Action Plan */}
        <div className="border-t border-slate-200 pt-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              This Week&apos;s Connected Plan
            </h3>
            <span className="font-mono text-xs tabular-nums text-slate-500">
              {metrics.weeklyProgress}% done
            </span>
          </div>

          <ul className="mt-3 divide-y divide-slate-100">
            {profile.weeklyPlan.weeklyActions.map((action) => {
              const isDone = action.completed || completedActionSet.has(action.id);
              return (
                <li key={action.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={isDone}
                      aria-label={`Mark weekly task "${action.title}" as ${isDone ? 'incomplete' : 'complete'}`}
                      onClick={() => onToggleWeeklyAction(action.id)}
                      className={`mt-0.5 flex h-5 w-5 min-h-[20px] min-w-[20px] shrink-0 items-center justify-center rounded border transition-colors ${
                        isDone
                          ? 'border-emerald-700 bg-emerald-700 text-white'
                          : 'border-slate-300 bg-white text-transparent hover:border-blue-700'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-medium ${
                          isDone ? 'text-slate-400 line-through' : 'text-slate-900'
                        }`}
                      >
                        {action.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {action.pillar} <span aria-hidden="true">·</span>{' '}
                        <span className="font-mono tabular-nums">{action.minutes}m</span>{' '}
                        <span aria-hidden="true">·</span> {action.reason}
                      </p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Human-in-the-loop Suggested Roadmap Change */}
        {profile.weeklyPlan.proposedChange && (
          <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-4">
            <p className="text-xs font-semibold text-blue-900">
              Suggested Roadmap Update (You Decide)
            </p>
            <p className="mt-1 text-sm font-medium text-slate-900">
              {profile.weeklyPlan.proposedChange.summary}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              {profile.weeklyPlan.proposedChange.rationale}
            </p>
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onApproveProposedMilestone(
                    profile.weeklyPlan.proposedChange!.milestoneToAdd
                  )
                }
                className="min-h-[36px] rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
              >
                Approve & Add
              </button>
              <button
                type="button"
                onClick={onDismissProposal}
                className="min-h-[36px] rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Contextual Agent Prompt */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleRunAgent();
          }}
          className="border-t border-slate-200 pt-4 space-y-3"
        >
          <label htmlFor="agent-question" className="block text-xs font-semibold text-slate-800">
            Ask Your Career Agent or Refresh Plan
          </label>
          <div className="flex gap-2">
            <input
              id="agent-question"
              type="text"
              maxLength={350}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. How do I balance exams with coding?"
              className="min-h-[40px] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
            />
            <button
              type="submit"
              disabled={loading}
              aria-label="Send prompt to Career Agent"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg bg-slate-900 px-3 text-white hover:bg-slate-800 disabled:opacity-60 shrink-0"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void handleRunAgent('Re-generate my weekly plan based on my latest progress')}
            className="inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-60"
          >
            <Sparkles className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
            <span>{loading ? 'Updating Weekly Plan...' : 'Sync New Weekly Action Plan'}</span>
          </button>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
            >
              {errorMsg}
            </div>
          )}
        </form>
      </div>
    </aside>
  );
};
