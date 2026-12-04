import { describe, expect, it } from 'vitest';
import {
  computeReadinessMetrics,
  evaluateOpportunityEligibility,
  isSafeHttpUrl,
  PRESET_JOURNEY_STAGES,
  sanitizeTextInput,
  scoreCareerStreams,
  SHARED_OPPORTUNITIES,
} from '../shared/careerEngine.ts';

describe('careerEngine domain logic', () => {
  it('computes bounded readiness metrics across student stages', () => {
    const class10Metrics = computeReadinessMetrics(PRESET_JOURNEY_STAGES.class10);
    const finalYearMetrics = computeReadinessMetrics(PRESET_JOURNEY_STAGES.final_year);

    expect(class10Metrics.overallReadiness).toBeGreaterThanOrEqual(0);
    expect(class10Metrics.overallReadiness).toBeLessThanOrEqual(100);
    expect(class10Metrics.completedMilestones).toBe(1);
    expect(finalYearMetrics.overallReadiness).toBeGreaterThan(class10Metrics.overallReadiness);
  });

  it('increases readiness when milestones are completed', () => {
    const base = PRESET_JOURNEY_STAGES.class10;
    const before = computeReadinessMetrics(base);

    const updated = {
      ...base,
      completedMilestoneIds: [...base.completedMilestoneIds, 'c10-m2', 'c10-m3'],
    };
    const after = computeReadinessMetrics(updated);

    expect(after.completedMilestones).toBe(3);
    expect(after.overallReadiness).toBeGreaterThan(before.overallReadiness);
  });

  it('evaluates opportunity eligibility based on stage, skills, and readiness', () => {
    const atlOpp = SHARED_OPPORTUNITIES.find((o) => o.id === 'opp-young-tinkerers')!;
    const internOpp = SHARED_OPPORTUNITIES.find((o) => o.id === 'opp-product-intern')!;

    const class10OnAtl = evaluateOpportunityEligibility(
      atlOpp,
      PRESET_JOURNEY_STAGES.class10
    );
    const class10OnIntern = evaluateOpportunityEligibility(
      internOpp,
      PRESET_JOURNEY_STAGES.class10
    );
    const finalYearOnIntern = evaluateOpportunityEligibility(
      internOpp,
      PRESET_JOURNEY_STAGES.final_year
    );

    expect(class10OnAtl.eligible).toBe(true);
    expect(class10OnIntern.eligible).toBe(false);
    expect(class10OnIntern.statusLabel).toBe('Build Foundation First');
    expect(finalYearOnIntern.eligible).toBe(true);
  });

  it('scores BiPC / Biotech highest when biology interest dominates', () => {
    const results = scoreCareerStreams(
      {
        analyticalInterest: 3,
        buildingInterest: 2,
        creativeDesignInterest: 2,
        biologyHealthInterest: 5,
        businessFinanceInterest: 1,
        preferredWorkStyle: 'research',
        mathComfort: 'moderate',
      },
      'class10'
    );

    expect(results[0].id).toBe('path-biotech');
    expect(results[0].streamOrTrack).toContain('BiPC');
  });

  it('blocks unsafe javascript: and data: URLs while allowing https links', () => {
    expect(isSafeHttpUrl('https://docs.python.org/3/tutorial/')).toBe(true);
    expect(isSafeHttpUrl('http://localhost:3000')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeHttpUrl('')).toBe(false);
  });

  it('sanitizes control characters and enforces max length', () => {
    const dirty = '  Hello\u0000World\u0007  ';
    expect(sanitizeTextInput(dirty, 20)).toBe('HelloWorld');
    expect(sanitizeTextInput('a'.repeat(50), 10)).toHaveLength(10);
    expect(sanitizeTextInput(12345 as unknown)).toBe('');
  });
});
