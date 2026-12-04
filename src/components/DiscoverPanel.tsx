import React, { useState } from 'react';
import { ArrowUpRight, CheckCircle2, Compass, Loader2 } from 'lucide-react';
import { requestCareerDiscovery } from '../lib/apiClient.ts';
import { scoreCareerStreams, STAGE_LABELS } from '../shared/careerEngine.ts';
import type {
  AssessmentProfileInput,
  CareerPathRecommendation,
  StudentProfile,
} from '../shared/careerSchema.ts';

interface DiscoverPanelProps {
  profile: StudentProfile;
  onApplyCareerGoal: (careerTitle: string) => void;
}

export const DiscoverPanel: React.FC<DiscoverPanelProps> = ({ profile, onApplyCareerGoal }) => {
  const [assessment, setAssessment] = useState<AssessmentProfileInput>({
    analyticalInterest: 4,
    buildingInterest: 5,
    creativeDesignInterest: 3,
    biologyHealthInterest: 2,
    businessFinanceInterest: 3,
    preferredWorkStyle: 'systems',
    mathComfort: 'high',
  });
  const [interestsText, setInterestsText] = useState(
    profile.interests.join(', ') || 'Enjoy solving practical problems and building digital tools'
  );
  const [aiSummary, setAiSummary] = useState<string>('');
  const [recommendations, setRecommendations] = useState<CareerPathRecommendation[]>(() =>
    scoreCareerStreams(
      {
        analyticalInterest: 4,
        buildingInterest: 5,
        creativeDesignInterest: 3,
        biologyHealthInterest: 2,
        businessFinanceInterest: 3,
        preferredWorkStyle: 'systems',
        mathComfort: 'high',
      },
      profile.stage
    )
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [appliedId, setAppliedId] = useState<string | null>(null);

  const handleInstantPreview = (next: AssessmentProfileInput) => {
    setAssessment(next);
    setRecommendations(scoreCareerStreams(next, profile.stage));
  };

  const handleAiDiscover = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const result = await requestCareerDiscovery({
        stage: profile.stage,
        interestsText,
        currentAcademic: profile.currentAcademic,
        assessment,
      });
      setAiSummary(result.summary);
      if (result.recommendations.length > 0) {
        setRecommendations(result.recommendations);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not run AI discovery.');
    } finally {
      setLoading(false);
    }
  };

  const sliders: Array<{
    key: keyof Pick<
      AssessmentProfileInput,
      | 'analyticalInterest'
      | 'buildingInterest'
      | 'creativeDesignInterest'
      | 'biologyHealthInterest'
      | 'businessFinanceInterest'
    >;
    label: string;
  }> = [
    { key: 'analyticalInterest', label: 'Logic, Math & Puzzle Solving' },
    { key: 'buildingInterest', label: 'Building Apps, Hardware or Systems' },
    { key: 'creativeDesignInterest', label: 'Visual Design & User Experience' },
    { key: 'biologyHealthInterest', label: 'Biology, Medicine & Life Sciences' },
    { key: 'businessFinanceInterest', label: 'Economics, Finance & Entrepreneurship' },
  ];

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="border-b border-slate-200 pb-4">
          <p className="text-xs font-medium text-blue-700">
            Block 1 <span aria-hidden="true">·</span> Discover Your Career
          </p>
          <h1 className="mt-1 text-xl font-bold text-slate-900">
            Stream & Career Aptitude Diagnostic
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Tailored for {STAGE_LABELS[profile.stage]}. Adjust your curiosity ratings for instant
            stream matching, or run Gemini AI synthesis for deeper advice.
          </p>
        </div>

        <form onSubmit={handleAiDiscover} className="mt-6 space-y-6">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {sliders.map((item) => (
              <div key={item.key}>
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor={`slider-${item.key}`} className="font-medium text-slate-800">
                    {item.label}
                  </label>
                  <span className="font-mono text-xs font-semibold tabular-nums text-blue-700">
                    {assessment[item.key]} / 5
                  </span>
                </div>
                <input
                  id={`slider-${item.key}`}
                  type="range"
                  min={1}
                  max={5}
                  step={1}
                  value={assessment[item.key]}
                  onChange={(e) =>
                    handleInstantPreview({
                      ...assessment,
                      [item.key]: Number(e.target.value),
                    })
                  }
                  className="mt-2 h-2 w-full cursor-pointer accent-blue-700"
                />
              </div>
            ))}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="math-comfort" className="block text-sm font-medium text-slate-800">
                  Math Comfort
                </label>
                <select
                  id="math-comfort"
                  value={assessment.mathComfort}
                  onChange={(e) =>
                    handleInstantPreview({
                      ...assessment,
                      mathComfort: e.target.value as AssessmentProfileInput['mathComfort'],
                    })
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="high">High (Enjoy Calculus/Algebra)</option>
                  <option value="moderate">Moderate (Steady)</option>
                  <option value="building">Still Building</option>
                </select>
              </div>

              <div>
                <label htmlFor="work-style" className="block text-sm font-medium text-slate-800">
                  Work Style
                </label>
                <select
                  id="work-style"
                  value={assessment.preferredWorkStyle}
                  onChange={(e) =>
                    handleInstantPreview({
                      ...assessment,
                      preferredWorkStyle:
                        e.target.value as AssessmentProfileInput['preferredWorkStyle'],
                    })
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="systems">Systems & Code</option>
                  <option value="product">Design & Products</option>
                  <option value="research">Lab & Research</option>
                  <option value="people">Business & People</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="interests-notes" className="block text-sm font-medium text-slate-800">
              What excites or confuses you right now?
            </label>
            <textarea
              id="interests-notes"
              rows={2}
              maxLength={400}
              value={interestsText}
              onChange={(e) => setInterestsText(e.target.value)}
              placeholder="Example: Just finished Class 10, confused between MPC and Design, love robotics..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700"
            />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {errorMsg}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Scores update live below as you move sliders. Use AI synthesis for custom stream comparison.
            </p>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Compass className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{loading ? 'Analyzing Fit...' : 'Synthesize AI Career Matches'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Recommendations List */}
      <section aria-label="Matched career pathways" className="space-y-4">
        {aiSummary && (
          <div className="rounded-xl border border-blue-200 bg-blue-50/60 px-5 py-4 text-sm text-slate-800">
            <span className="font-semibold text-blue-900">AI Advisor Synthesis: </span>
            {aiSummary}
          </div>
        )}

        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {recommendations.map((rec) => {
            const isApplied = appliedId === rec.id || profile.targetCareer === rec.title;
            return (
              <article key={rec.id} className="p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      {rec.streamOrTrack} <span aria-hidden="true">·</span>{' '}
                      <span className="font-mono font-semibold tabular-nums text-blue-700">
                        {rec.matchScore}% match
                      </span>
                    </p>
                    <h2 className="mt-1 text-lg font-bold text-slate-900">{rec.title}</h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onApplyCareerGoal(rec.title);
                      setAppliedId(rec.id);
                    }}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isApplied
                        ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    {isApplied ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                        <span>Active Goal</span>
                      </>
                    ) : (
                      <>
                        <span>Set as Target Career</span>
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </>
                    )}
                  </button>
                </div>

                <p className="mt-2 text-sm text-slate-700">{rec.whyItFits}</p>
                <p className="mt-1.5 text-xs text-slate-500">Outlook: {rec.emergingOutlook}</p>

                <ul className="mt-4 grid grid-cols-1 gap-2 border-t border-slate-100 pt-4 sm:grid-cols-3">
                  {rec.nextThreeActions.map((act, idx) => (
                    <li key={idx} className="text-xs leading-relaxed text-slate-700">
                      <span className="font-mono font-semibold text-slate-900">0{idx + 1}.</span> {act}
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
