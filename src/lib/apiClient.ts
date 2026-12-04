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
} from '../server/validation.ts';

async function postJson<TResponse>(url: string, payload: unknown): Promise<TResponse> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as { error?: string } & TResponse;
  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }
  return data;
}

export function requestCareerDiscovery(
  payload: DiscoverRequest
): Promise<{ summary: string; recommendations: CareerPathRecommendation[] }> {
  return postJson('/api/ai/discover', payload);
}

export function requestCareerRoadmap(
  payload: RoadmapRequest
): Promise<{ roadmapNote: string; milestones: RoadmapMilestone[] }> {
  return postJson('/api/ai/roadmap', payload);
}

export function requestProjectBlueprint(payload: ProjectPlanRequest): Promise<ProjectBlueprint> {
  return postJson('/api/ai/project-plan', payload);
}

export function requestAgentPlan(payload: AgentRequest): Promise<AgentPlanResponse> {
  return postJson('/api/ai/agent', payload);
}
