import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, ExternalLink, Lock, Search } from 'lucide-react';
import {
  evaluateOpportunityEligibility,
  isSafeHttpUrl,
  SHARED_OPPORTUNITIES,
} from '../shared/careerEngine.ts';
import type {
  ApplicationStatus,
  OpportunityCategory,
  ReadinessMetrics,
  StudentProfile,
} from '../shared/careerSchema.ts';

interface OpportunitiesPanelProps {
  profile: StudentProfile;
  metrics: ReadinessMetrics;
  onUpdateApplicationStatus: (opportunityId: string, status: ApplicationStatus) => void;
}

const CATEGORY_FILTERS: Array<{ id: 'all' | OpportunityCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'hackathon', label: 'Hackathons' },
  { id: 'internship', label: 'Internships' },
  { id: 'scholarship', label: 'Fellowships' },
  { id: 'competition', label: 'Competitions' },
];

export const OpportunitiesPanel: React.FC<OpportunitiesPanelProps> = ({
  profile,
  metrics,
  onUpdateApplicationStatus,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<'all' | OpportunityCategory>('all');
  const [eligibleOnly, setEligibleOnly] = useState(false);

  const enrichedOpportunities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SHARED_OPPORTUNITIES.map((opp) => ({
      opp,
      eligibility: evaluateOpportunityEligibility(opp, profile, metrics.overallReadiness),
    }))
      .filter(({ opp, eligibility }) => {
        if (category !== 'all' && opp.category !== category) return false;
        if (eligibleOnly && !eligibility.eligible) return false;
        if (q) {
          const haystack = `${opp.title} ${opp.organizer} ${opp.requiredSkills.join(' ')}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.eligibility.matchScore - a.eligibility.matchScore);
  }, [category, eligibleOnly, metrics.overallReadiness, profile, searchQuery]);

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <p className="text-xs font-medium text-blue-700">
          Blocks 5 & 7 <span aria-hidden="true">·</span> Discover Opportunities & Applications
        </p>
        <h1 className="mt-1 text-xl font-bold text-slate-900">
          Matched Hackathons, Fellowships & Internships
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Eligibility is checked live against your stage ({profile.stageLabel}), current skills, and{' '}
          <span className="font-mono tabular-nums">{metrics.overallReadiness}%</span> readiness.
        </p>

        <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
            {CATEGORY_FILTERS.map((item) => {
              const active = category === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategory(item.id)}
                  className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:w-60 sm:flex-none">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <label htmlFor="opportunity-search" className="sr-only">
                Search opportunities
              </label>
              <input
                id="opportunity-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title or skill..."
                className="min-h-[40px] w-full rounded-lg border border-slate-300 pl-9 pr-3 text-sm text-slate-900"
              />
            </div>

            <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 text-sm text-slate-700 whitespace-nowrap">
              <input
                type="checkbox"
                checked={eligibleOnly}
                onChange={(e) => setEligibleOnly(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-700"
              />
              <span>Eligible Now Only</span>
            </label>
          </div>
        </div>
      </section>

      {enrichedOpportunities.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm font-semibold text-slate-900">
            No opportunities match your current filter.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Clear the search query or disable the &ldquo;Eligible Now Only&rdquo; toggle to see
            upcoming tracks to prepare for.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory('all');
              setSearchQuery('');
              setEligibleOnly(false);
            }}
            className="mt-4 min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {enrichedOpportunities.map(({ opp, eligibility }) => {
            const currentStatus = profile.applicationStatuses[opp.id] ?? 'not_started';
            const safeUrl = isSafeHttpUrl(opp.url);

            return (
              <article key={opp.id} className="p-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                      <span className="capitalize">{opp.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{opp.mode}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-slate-700">
                        {opp.deadlineDays} days left
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-semibold tabular-nums text-blue-700">
                        {eligibility.matchScore}% match
                      </span>
                    </div>

                    <h2 className="mt-1 text-lg font-bold text-slate-900">{opp.title}</h2>
                    <p className="text-sm text-slate-600">
                      {opp.organizer} <span aria-hidden="true">·</span> {opp.reward}
                    </p>

                    <div className="mt-3 flex items-start gap-2 text-xs">
                      {eligibility.statusLabel === 'Eligible Now' ? (
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
                          aria-hidden="true"
                        />
                      ) : eligibility.statusLabel === 'Close Match' ? (
                        <AlertCircle
                          className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                          aria-hidden="true"
                        />
                      ) : (
                        <Lock
                          className="mt-0.5 h-4 w-4 shrink-0 text-slate-500"
                          aria-hidden="true"
                        />
                      )}
                      <p
                        className={
                          eligibility.statusLabel === 'Eligible Now'
                            ? 'text-emerald-800'
                            : eligibility.statusLabel === 'Close Match'
                              ? 'text-amber-900'
                              : 'text-slate-600'
                        }
                      >
                        <span className="font-semibold">{eligibility.statusLabel}:</span>{' '}
                        {eligibility.gapReason}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <div>
                      <label htmlFor={`status-${opp.id}`} className="sr-only">
                        Application status for {opp.title}
                      </label>
                      <select
                        id={`status-${opp.id}`}
                        value={currentStatus}
                        onChange={(e) =>
                          onUpdateApplicationStatus(opp.id, e.target.value as ApplicationStatus)
                        }
                        className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800"
                      >
                        <option value="not_started">Status: Not Started</option>
                        <option value="saved">Status: Saved</option>
                        <option value="preparing">Status: Preparing</option>
                        <option value="applied">Status: Applied</option>
                      </select>
                    </div>

                    {safeUrl && (
                      <a
                        href={opp.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                      >
                        <span>Official Portal</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
