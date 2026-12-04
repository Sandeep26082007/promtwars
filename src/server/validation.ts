import { sanitizeTextInput } from '../shared/careerEngine.ts';
import type { AssessmentProfileInput, StudentStage } from '../shared/careerSchema.ts';

const VALID_STAGES: ReadonlySet<StudentStage> = new Set([
  'class10',
  'intermediate',
  'undergrad',
  'final_year',
]);

const VALID_WORK_STYLES: ReadonlySet<AssessmentProfileInput['preferredWorkStyle']> = new Set([
  'systems',
  'people',
  'research',
  'product',
]);

const VALID_MATH_COMFORT: ReadonlySet<AssessmentProfileInput['mathComfort']> = new Set([
  'high',
  'moderate',
  'building',
]);

export interface ValidationResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

export interface DiscoverRequest {
  stage: StudentStage;
  interestsText: string;
  currentAcademic: string;
  assessment: AssessmentProfileInput;
}

export interface RoadmapRequest {
  stage: StudentStage;
  targetCareer: string;
  currentAcademic: string;
  weeklyHours: number;
  currentSkillNames: string[];
}

export interface ProjectPlanRequest {
  stage: StudentStage;
  targetCareer: string;
  focusSkill: string;
  availableSkills: string[];
  weeklyHours: number;
}

export interface AgentRequest {
  stage: StudentStage;
  studentName: string;
  targetCareer: string;
  weeklyHours: number;
  readinessPercent: number;
  completedMilestones: number;
  totalMilestones: number;
  weakestSkills: string[];
  upcomingOpportunities: Array<{ title: string; deadlineDays: number; statusLabel: string }>;
  question: string;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseRating(value: unknown, fallback = 3): number | null {
  if (value === undefined) return fallback;
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  if (value < 1 || value > 5) return null;
  return Math.round(value);
}

export function validateDiscoverRequest(body: unknown): ValidationResult<DiscoverRequest> {
  if (!isPlainObject(body)) {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }

  const stage = body.stage;
  if (typeof stage !== 'string' || !VALID_STAGES.has(stage as StudentStage)) {
    return { ok: false, error: 'Invalid or missing student stage.' };
  }

  const interestsText = sanitizeTextInput(body.interestsText, 400);
  const currentAcademic = sanitizeTextInput(body.currentAcademic, 240);
  if (interestsText.length < 3) {
    return { ok: false, error: 'Please share at least a brief note about your interests.' };
  }

  const rawAssessment = isPlainObject(body.assessment) ? body.assessment : {};
  const analyticalInterest = parseRating(rawAssessment.analyticalInterest, 4);
  const buildingInterest = parseRating(rawAssessment.buildingInterest, 4);
  const creativeDesignInterest = parseRating(rawAssessment.creativeDesignInterest, 3);
  const biologyHealthInterest = parseRating(rawAssessment.biologyHealthInterest, 2);
  const businessFinanceInterest = parseRating(rawAssessment.businessFinanceInterest, 3);

  if (
    analyticalInterest === null ||
    buildingInterest === null ||
    creativeDesignInterest === null ||
    biologyHealthInterest === null ||
    businessFinanceInterest === null
  ) {
    return { ok: false, error: 'Assessment ratings must be numbers between 1 and 5.' };
  }

  const workStyleRaw =
    typeof rawAssessment.preferredWorkStyle === 'string' &&
    VALID_WORK_STYLES.has(rawAssessment.preferredWorkStyle as AssessmentProfileInput['preferredWorkStyle'])
      ? (rawAssessment.preferredWorkStyle as AssessmentProfileInput['preferredWorkStyle'])
      : 'systems';

  const mathComfortRaw =
    typeof rawAssessment.mathComfort === 'string' &&
    VALID_MATH_COMFORT.has(rawAssessment.mathComfort as AssessmentProfileInput['mathComfort'])
      ? (rawAssessment.mathComfort as AssessmentProfileInput['mathComfort'])
      : 'moderate';

  return {
    ok: true,
    data: {
      stage: stage as StudentStage,
      interestsText,
      currentAcademic: currentAcademic || 'Student exploring next pathway',
      assessment: {
        analyticalInterest,
        buildingInterest,
        creativeDesignInterest,
        biologyHealthInterest,
        businessFinanceInterest,
        preferredWorkStyle: workStyleRaw,
        mathComfort: mathComfortRaw,
      },
    },
  };
}

export function validateRoadmapRequest(body: unknown): ValidationResult<RoadmapRequest> {
  if (!isPlainObject(body)) {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }

  const stage = body.stage;
  if (typeof stage !== 'string' || !VALID_STAGES.has(stage as StudentStage)) {
    return { ok: false, error: 'Invalid or missing student stage.' };
  }

  const targetCareer = sanitizeTextInput(body.targetCareer, 160);
  if (targetCareer.length < 3) {
    return { ok: false, error: 'Target career goal must be at least 3 characters.' };
  }

  const currentAcademic = sanitizeTextInput(body.currentAcademic, 200) || 'Active student';
  const weeklyHoursRaw = typeof body.weeklyHours === 'number' ? body.weeklyHours : 10;
  if (!Number.isFinite(weeklyHoursRaw) || weeklyHoursRaw < 2 || weeklyHoursRaw > 60) {
    return { ok: false, error: 'Weekly study hours must be between 2 and 60.' };
  }

  const currentSkillNames = Array.isArray(body.currentSkillNames)
    ? body.currentSkillNames
        .filter((s): s is string => typeof s === 'string')
        .map((s) => sanitizeTextInput(s, 60))
        .filter(Boolean)
        .slice(0, 12)
    : [];

  return {
    ok: true,
    data: {
      stage: stage as StudentStage,
      targetCareer,
      currentAcademic,
      weeklyHours: Math.round(weeklyHoursRaw),
      currentSkillNames,
    },
  };
}

export function validateProjectPlanRequest(body: unknown): ValidationResult<ProjectPlanRequest> {
  if (!isPlainObject(body)) {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }

  const stage = body.stage;
  if (typeof stage !== 'string' || !VALID_STAGES.has(stage as StudentStage)) {
    return { ok: false, error: 'Invalid or missing student stage.' };
  }

  const targetCareer = sanitizeTextInput(body.targetCareer, 160);
  const focusSkill = sanitizeTextInput(body.focusSkill, 80);
  if (targetCareer.length < 2 || focusSkill.length < 2) {
    return { ok: false, error: 'Target career and focus skill are required.' };
  }

  const weeklyHoursRaw = typeof body.weeklyHours === 'number' ? body.weeklyHours : 10;
  const weeklyHours = Number.isFinite(weeklyHoursRaw)
    ? Math.max(2, Math.min(60, Math.round(weeklyHoursRaw)))
    : 10;

  const availableSkills = Array.isArray(body.availableSkills)
    ? body.availableSkills
        .filter((s): s is string => typeof s === 'string')
        .map((s) => sanitizeTextInput(s, 60))
        .filter(Boolean)
        .slice(0, 10)
    : [];

  return {
    ok: true,
    data: {
      stage: stage as StudentStage,
      targetCareer,
      focusSkill,
      availableSkills,
      weeklyHours,
    },
  };
}

export function validateAgentRequest(body: unknown): ValidationResult<AgentRequest> {
  if (!isPlainObject(body)) {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }

  const stage = body.stage;
  if (typeof stage !== 'string' || !VALID_STAGES.has(stage as StudentStage)) {
    return { ok: false, error: 'Invalid or missing student stage.' };
  }

  const studentName = sanitizeTextInput(body.studentName, 80) || 'Student';
  const targetCareer = sanitizeTextInput(body.targetCareer, 160);
  if (targetCareer.length < 2) {
    return { ok: false, error: 'Target career is required for your career agent.' };
  }

  const weeklyHoursRaw = typeof body.weeklyHours === 'number' ? body.weeklyHours : 10;
  const weeklyHours = Number.isFinite(weeklyHoursRaw)
    ? Math.max(2, Math.min(60, Math.round(weeklyHoursRaw)))
    : 10;

  const readinessPercent =
    typeof body.readinessPercent === 'number' && Number.isFinite(body.readinessPercent)
      ? Math.max(0, Math.min(100, Math.round(body.readinessPercent)))
      : 0;

  const completedMilestones =
    typeof body.completedMilestones === 'number' && Number.isFinite(body.completedMilestones)
      ? Math.max(0, Math.round(body.completedMilestones))
      : 0;

  const totalMilestones =
    typeof body.totalMilestones === 'number' && Number.isFinite(body.totalMilestones)
      ? Math.max(0, Math.round(body.totalMilestones))
      : 0;

  const weakestSkills = Array.isArray(body.weakestSkills)
    ? body.weakestSkills
        .filter((s): s is string => typeof s === 'string')
        .map((s) => sanitizeTextInput(s, 80))
        .filter(Boolean)
        .slice(0, 5)
    : [];

  const upcomingOpportunities = Array.isArray(body.upcomingOpportunities)
    ? body.upcomingOpportunities
        .filter(isPlainObject)
        .slice(0, 5)
        .map((opp) => ({
          title: sanitizeTextInput(opp.title, 100) || 'Upcoming Opportunity',
          deadlineDays:
            typeof opp.deadlineDays === 'number' && Number.isFinite(opp.deadlineDays)
              ? Math.max(0, Math.round(opp.deadlineDays))
              : 14,
          statusLabel: sanitizeTextInput(opp.statusLabel, 40) || 'Open',
        }))
    : [];

  const question = sanitizeTextInput(body.question, 400);

  return {
    ok: true,
    data: {
      stage: stage as StudentStage,
      studentName,
      targetCareer,
      weeklyHours,
      readinessPercent,
      completedMilestones,
      totalMilestones,
      weakestSkills,
      upcomingOpportunities,
      question,
    },
  };
}
