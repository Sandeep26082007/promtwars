import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { STAGE_LABELS } from '../shared/careerEngine.ts';
import type {
  AgentPlanResponse,
  CareerPathRecommendation,
  ProjectBlueprint,
  RoadmapMilestone,
} from '../shared/careerSchema.ts';
import type {
  AgentRequest,
  DiscoverRequest,
  ProjectPlanRequest,
  RoadmapRequest,
} from './validation.ts';

export interface AiClientLike {
  models: {
    generateContent: (params: {
      model: string;
      contents: string;
      config?: Record<string, unknown>;
    }) => Promise<{ text?: string | undefined }>;
  };
}

export class AiServiceError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 502) {
    super(message);
    this.name = 'AiServiceError';
    this.statusCode = statusCode;
  }
}

export function createGeminiClient(apiKey = process.env.GEMINI_API_KEY): AiClientLike | null {
  if (!apiKey || !apiKey.trim()) {
    return null;
  }
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateJsonWithRetry<T>(
  client: AiClientLike | null,
  prompt: string,
  systemInstruction: string,
  responseSchema: Record<string, unknown>
): Promise<T> {
  if (!client) {
    throw new AiServiceError(
      'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to run live AI synthesis.',
      503
    );
  }

  let lastError: unknown;
  const maxAttempts = 2;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await client.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError('AI model returned an empty response.', 502);
      }

      return JSON.parse(rawText) as T;
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
      }
    }
  }

  const message =
    lastError instanceof AiServiceError
      ? lastError.message
      : lastError instanceof Error
        ? `AI request failed: ${lastError.message}`
        : 'AI request failed unexpectedly.';
  throw new AiServiceError(message, lastError instanceof AiServiceError ? lastError.statusCode : 502);
}

export async function generateCareerDiscovery(
  client: AiClientLike | null,
  input: DiscoverRequest
): Promise<{ summary: string; recommendations: CareerPathRecommendation[] }> {
  const prompt = [
    `Student Stage: ${STAGE_LABELS[input.stage]}`,
    `Current Academic Context: ${input.currentAcademic}`,
    `Interests & Questions: ${input.interestsText}`,
    `Aptitude Profile (1-5): Analytical=${input.assessment.analyticalInterest}, Building=${input.assessment.buildingInterest}, CreativeDesign=${input.assessment.creativeDesignInterest}, BioHealth=${input.assessment.biologyHealthInterest}, BusinessFinance=${input.assessment.businessFinanceInterest}`,
    `Work Style: ${input.assessment.preferredWorkStyle}, Math Comfort: ${input.assessment.mathComfort}`,
    'Recommend 3 realistic, concrete career & stream pathways tailored specifically to this Indian/global student stage.',
  ].join('\n');

  const schema = {
    type: Type.OBJECT,
    properties: {
      summary: {
        type: Type.STRING,
        description: '2 concise sentences synthesizing why these pathways match the student right now.',
      },
      recommendations: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            title: { type: Type.STRING },
            streamOrTrack: { type: Type.STRING },
            matchScore: { type: Type.INTEGER },
            whyItFits: { type: Type.STRING },
            nextThreeActions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            emergingOutlook: { type: Type.STRING },
          },
          required: [
            'id',
            'title',
            'streamOrTrack',
            'matchScore',
            'whyItFits',
            'nextThreeActions',
            'emergingOutlook',
          ],
        },
      },
    },
    required: ['summary', 'recommendations'],
  };

  return generateJsonWithRetry(
    client,
    prompt,
    'You are Pathcraft, a practical, empathetic student career advisor. Avoid hype. Give concrete stream choices (MPC/BiPC/MEC/Design for school; engineering/product tracks for college) and actionable next steps.',
    schema
  );
}

export async function generateCareerRoadmap(
  client: AiClientLike | null,
  input: RoadmapRequest
): Promise<{ roadmapNote: string; milestones: RoadmapMilestone[] }> {
  const prompt = [
    `Student Stage: ${STAGE_LABELS[input.stage]}`,
    `Current Academic Context: ${input.currentAcademic}`,
    `Target Career Goal: ${input.targetCareer}`,
    `Weekly Available Hours: ${input.weeklyHours} hrs/week`,
    `Existing Skills: ${input.currentSkillNames.join(', ') || 'Beginner starting fresh'}`,
    'Generate 5 connected milestones: 2 short_term, 1 mid_term, 1 long_term, and 1 alternative pathway milestone.',
  ].join('\n');

  const schema = {
    type: Type.OBJECT,
    properties: {
      roadmapNote: { type: Type.STRING },
      milestones: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            timeframe: {
              type: Type.STRING,
              description: 'One of: short_term, mid_term, long_term, alternative',
            },
            estimatedWeeks: { type: Type.INTEGER },
            linkedSkillIds: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            deliverable: { type: Type.STRING },
          },
          required: [
            'id',
            'title',
            'description',
            'timeframe',
            'estimatedWeeks',
            'linkedSkillIds',
            'deliverable',
          ],
        },
      },
    },
    required: ['roadmapNote', 'milestones'],
  };

  const result = await generateJsonWithRetry<{
    roadmapNote: string;
    milestones: RoadmapMilestone[];
  }>(
    client,
    prompt,
    'You design realistic, milestone-based career roadmaps for students. Each milestone must have a tangible deliverable.',
    schema
  );

  const validTimeframes = new Set(['short_term', 'mid_term', 'long_term', 'alternative']);
  result.milestones = result.milestones.map((m, idx) => ({
    ...m,
    id: m.id || `ai-m-${Date.now()}-${idx}`,
    timeframe: validTimeframes.has(m.timeframe) ? m.timeframe : 'mid_term',
    estimatedWeeks: Math.max(1, Math.min(52, Number(m.estimatedWeeks) || 3)),
  }));

  return result;
}

export async function generateProjectBlueprint(
  client: AiClientLike | null,
  input: ProjectPlanRequest
): Promise<ProjectBlueprint> {
  const prompt = [
    `Student Stage: ${STAGE_LABELS[input.stage]}`,
    `Target Career: ${input.targetCareer}`,
    `Priority Skill to Build: ${input.focusSkill}`,
    `Current Skills: ${input.availableSkills.join(', ') || 'Fundamentals'}`,
    `Weekly Hours: ${input.weeklyHours} hrs/week`,
    'Design 1 realistic, portfolio-worthy project the student can build in 1-2 weeks with 4 clear build steps.',
  ].join('\n');

  const schema = {
    type: Type.OBJECT,
    properties: {
      id: { type: Type.STRING },
      title: { type: Type.STRING },
      problemStatement: { type: Type.STRING },
      techStack: { type: Type.ARRAY, items: { type: Type.STRING } },
      difficulty: { type: Type.STRING, description: 'Starter, Intermediate, or Capstone' },
      estimatedHours: { type: Type.INTEGER },
      steps: { type: Type.ARRAY, items: { type: Type.STRING } },
      githubShowcaseTip: { type: Type.STRING },
    },
    required: [
      'id',
      'title',
      'problemStatement',
      'techStack',
      'difficulty',
      'estimatedHours',
      'steps',
      'githubShowcaseTip',
    ],
  };

  return generateJsonWithRetry<ProjectBlueprint>(
    client,
    prompt,
    'You are an engineering mentor designing practical student portfolio projects that solve real problems and look great on GitHub.',
    schema
  );
}

export async function generateAgentWeeklyPlan(
  client: AiClientLike | null,
  input: AgentRequest
): Promise<AgentPlanResponse> {
  const oppSummary =
    input.upcomingOpportunities.length > 0
      ? input.upcomingOpportunities
          .map((o) => `${o.title} (${o.deadlineDays}d left, ${o.statusLabel})`)
          .join('; ')
      : 'None tracked yet';

  const prompt = [
    `Student: ${input.studentName} (${STAGE_LABELS[input.stage]})`,
    `Target Goal: ${input.targetCareer}`,
    `Weekly Budget: ${input.weeklyHours} hrs/week`,
    `Current Readiness: ${input.readinessPercent}% (${input.completedMilestones}/${input.totalMilestones} milestones done)`,
    `Weakest Skills to Prioritize: ${input.weakestSkills.join(', ') || 'None identified'}`,
    `Upcoming Opportunities: ${oppSummary}`,
    input.question
      ? `Student's Direct Question: "${input.question}"`
      : 'Generate a proactive weekly action plan connecting learning, building, and applying.',
  ].join('\n');

  const schema = {
    type: Type.OBJECT,
    properties: {
      agentHeadline: { type: Type.STRING },
      proactiveNudge: { type: Type.STRING },
      weeklyActions: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            pillar: { type: Type.STRING, description: 'One of: Learn, Build, Apply' },
            title: { type: Type.STRING },
            minutes: { type: Type.INTEGER },
            reason: { type: Type.STRING },
            completed: { type: Type.BOOLEAN },
          },
          required: ['id', 'pillar', 'title', 'minutes', 'reason', 'completed'],
        },
      },
      proposedChange: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          summary: { type: Type.STRING },
          rationale: { type: Type.STRING },
          milestoneToAdd: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              timeframe: { type: Type.STRING },
              estimatedWeeks: { type: Type.INTEGER },
              linkedSkillIds: { type: Type.ARRAY, items: { type: Type.STRING } },
              deliverable: { type: Type.STRING },
            },
            required: [
              'id',
              'title',
              'description',
              'timeframe',
              'estimatedWeeks',
              'linkedSkillIds',
              'deliverable',
            ],
          },
        },
        required: ['id', 'summary', 'rationale', 'milestoneToAdd'],
      },
    },
    required: ['agentHeadline', 'proactiveNudge', 'weeklyActions', 'proposedChange'],
  };

  const result = await generateJsonWithRetry<AgentPlanResponse>(
    client,
    prompt,
    'You are Pathcraft Personal AI Career Agent. Connect the student stage, skill gaps, project building, and upcoming hackathon/internship deadlines into 3-4 concrete weekly tasks fitting within their weekly hours. Also suggest 1 optional milestone the student can choose to approve or dismiss.',
    schema
  );

  const validPillars = new Set(['Learn', 'Build', 'Apply']);
  result.weeklyActions = result.weeklyActions.slice(0, 5).map((item, idx) => ({
    ...item,
    id: item.id || `ai-act-${Date.now()}-${idx}`,
    pillar: validPillars.has(item.pillar) ? item.pillar : 'Learn',
    minutes: Math.max(15, Math.min(360, Number(item.minutes) || 60)),
    completed: false,
  }));

  return result;
}
