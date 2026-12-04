import { describe, expect, it } from 'vitest';
import {
  validateAgentRequest,
  validateDiscoverRequest,
  validateProjectPlanRequest,
  validateRoadmapRequest,
} from '../server/validation.ts';

describe('server payload validation', () => {
  it('validates and sanitizes discover requests', () => {
    const valid = validateDiscoverRequest({
      stage: 'class10',
      interestsText: '  Robotics and Python programming  ',
      currentAcademic: 'Class 10 CBSE',
      assessment: {
        analyticalInterest: 5,
        buildingInterest: 4,
        creativeDesignInterest: 3,
        biologyHealthInterest: 1,
        businessFinanceInterest: 2,
        preferredWorkStyle: 'systems',
        mathComfort: 'high',
      },
    });

    expect(valid.ok).toBe(true);
    expect(valid.data?.interestsText).toBe('Robotics and Python programming');

    const invalidStage = validateDiscoverRequest({
      stage: 'invalid_stage',
      interestsText: 'Robotics',
    });
    expect(invalidStage.ok).toBe(false);

    const outOfRange = validateDiscoverRequest({
      stage: 'class10',
      interestsText: 'Robotics',
      assessment: { analyticalInterest: 99 },
    });
    expect(outOfRange.ok).toBe(false);
  });

  it('validates roadmap requests and weekly hours bounds', () => {
    const valid = validateRoadmapRequest({
      stage: 'undergrad',
      targetCareer: 'Full-Stack Software Engineer',
      currentAcademic: 'B.Tech CSE Year 2',
      weeklyHours: 14,
      currentSkillNames: ['TypeScript', 'Git'],
    });
    expect(valid.ok).toBe(true);

    const tooManyHours = validateRoadmapRequest({
      stage: 'undergrad',
      targetCareer: 'Software Engineer',
      weeklyHours: 200,
    });
    expect(tooManyHours.ok).toBe(false);
  });

  it('validates project plan requests', () => {
    const invalid = validateProjectPlanRequest({
      stage: 'intermediate',
      targetCareer: '',
      focusSkill: 'Python',
    });
    expect(invalid.ok).toBe(false);

    const valid = validateProjectPlanRequest({
      stage: 'intermediate',
      targetCareer: 'Software Developer',
      focusSkill: 'Python Basics',
      availableSkills: ['Logic'],
      weeklyHours: 10,
    });
    expect(valid.ok).toBe(true);
  });

  it('validates agent requests safely', () => {
    const valid = validateAgentRequest({
      stage: 'final_year',
      studentName: 'Aarav',
      targetCareer: 'Backend Engineer',
      weeklyHours: 16,
      readinessPercent: 78,
      completedMilestones: 3,
      totalMilestones: 5,
      weakestSkills: ['Data Structures'],
      upcomingOpportunities: [{ title: 'Buildathon', deadlineDays: 5, statusLabel: 'Eligible Now' }],
      question: 'What should I prioritize this week?',
    });
    expect(valid.ok).toBe(true);
    expect(valid.data?.readinessPercent).toBe(78);

    const missingGoal = validateAgentRequest({
      stage: 'final_year',
      targetCareer: '',
    });
    expect(missingGoal.ok).toBe(false);
  });
});
