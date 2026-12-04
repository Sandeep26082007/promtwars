// @vitest-environment node
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';
import type { AiClientLike } from '../server/aiService.ts';
import { createApiApp } from '../server/app.ts';

async function startTestServer(aiClient: AiClientLike | null, rateLimitMax = 20) {
  const app = createApiApp({ aiClient, rateLimitMax, rateLimitWindowMs: 60_000 });
  const server = await new Promise<Server>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port = (server.address() as AddressInfo).port;
  return { server, baseUrl: `http://127.0.0.1:${port}` };
}

describe('Express API routes & security', () => {
  let activeServer: Server | null = null;

  afterEach(async () => {
    if (activeServer) {
      await new Promise<void>((resolve) => activeServer!.close(() => resolve()));
      activeServer = null;
    }
  });

  it('returns health status and security headers', async () => {
    const { server, baseUrl } = await startTestServer(null);
    activeServer = server;

    const res = await fetch(`${baseUrl}/api/health`);
    const body = (await res.json()) as { status: string; aiConfigured: boolean };

    expect(res.status).toBe(200);
    expect(body.status).toBe('ok');
    expect(body.aiConfigured).toBe(false);
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
    expect(res.headers.get('x-powered-by')).toBeNull();
  });

  it('rejects invalid input with 400 and missing API key with 503', async () => {
    const { server, baseUrl } = await startTestServer(null);
    activeServer = server;

    const badRes = await fetch(`${baseUrl}/api/ai/discover`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: 'bad', interestsText: '' }),
    });
    expect(badRes.status).toBe(400);

    const noKeyRes = await fetch(`${baseUrl}/api/ai/discover`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stage: 'class10',
        interestsText: 'Robotics and coding',
        currentAcademic: 'Class 10',
      }),
    });
    expect(noKeyRes.status).toBe(503);
  });

  it('returns structured AI responses from discover, roadmap, project-plan, and agent routes', async () => {
    const mockAiClient: AiClientLike = {
      models: {
        async generateContent({ contents }) {
          if (contents.includes('Recommend 3 realistic')) {
            return {
              text: JSON.stringify({
                summary: 'Strong fit for engineering and systems thinking.',
                recommendations: [
                  {
                    id: 'rec-1',
                    title: 'MPC + AI Engineering',
                    streamOrTrack: 'Class 11 MPC',
                    matchScore: 94,
                    whyItFits: 'Matches math and building scores.',
                    nextThreeActions: ['Pick MPC', 'Learn Python', 'Build 1 CLI tool'],
                    emergingOutlook: 'High growth',
                  },
                ],
              }),
            };
          }
          if (contents.includes('Generate 5 connected milestones')) {
            return {
              text: JSON.stringify({
                roadmapNote: 'Balanced 10 hr/week plan.',
                milestones: [
                  {
                    id: 'm-ai-1',
                    title: 'Ship Python CLI',
                    description: 'Build a daily tracker.',
                    timeframe: 'short_term',
                    estimatedWeeks: 2,
                    linkedSkillIds: ['sk-python'],
                    deliverable: 'GitHub repo',
                  },
                ],
              }),
            };
          }
          if (contents.includes('portfolio-worthy project')) {
            return {
              text: JSON.stringify({
                id: 'proj-ai-1',
                title: 'Study Habit Tracker',
                problemStatement: 'Students lose track of daily revision.',
                techStack: ['Python', 'JSON'],
                difficulty: 'Starter',
                estimatedHours: 8,
                steps: ['Step 1', 'Step 2', 'Step 3', 'Step 4'],
                githubShowcaseTip: 'Add sample screenshots.',
              }),
            };
          }
          return {
            text: JSON.stringify({
              agentHeadline: 'Focus on Python & Buildathon prep',
              proactiveNudge: 'Submit before Friday.',
              weeklyActions: [
                {
                  id: 'w-ai-1',
                  pillar: 'Build',
                  title: 'Finish CLI prototype',
                  minutes: 90,
                  reason: 'Closes skill gap',
                  completed: false,
                },
              ],
              proposedChange: {
                id: 'prop-1',
                summary: 'Add GitHub README milestone',
                rationale: 'Improves showcase readiness.',
                milestoneToAdd: {
                  id: 'm-prop-1',
                  title: 'Polish GitHub README',
                  description: 'Document setup and tests.',
                  timeframe: 'short_term',
                  estimatedWeeks: 1,
                  linkedSkillIds: ['sk-comm'],
                  deliverable: 'Updated README.md',
                },
              },
            }),
          };
        },
      },
    };

    const { server, baseUrl } = await startTestServer(mockAiClient);
    activeServer = server;

    const discoverRes = await fetch(`${baseUrl}/api/ai/discover`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stage: 'class10',
        interestsText: 'Coding and electronics',
      }),
    });
    expect(discoverRes.status).toBe(200);
    const discoverJson = (await discoverRes.json()) as { recommendations: Array<{ id: string }> };
    expect(discoverJson.recommendations[0].id).toBe('rec-1');

    const roadmapRes = await fetch(`${baseUrl}/api/ai/roadmap`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stage: 'class10',
        targetCareer: 'AI Engineer',
        weeklyHours: 10,
      }),
    });
    expect(roadmapRes.status).toBe(200);

    const projectRes = await fetch(`${baseUrl}/api/ai/project-plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stage: 'class10',
        targetCareer: 'AI Engineer',
        focusSkill: 'Python Basics',
      }),
    });
    expect(projectRes.status).toBe(200);

    const agentRes = await fetch(`${baseUrl}/api/ai/agent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stage: 'class10',
        studentName: 'Aarav',
        targetCareer: 'AI Engineer',
        weeklyHours: 8,
        readinessPercent: 45,
        completedMilestones: 1,
        totalMilestones: 5,
        weakestSkills: ['Python Basics'],
        upcomingOpportunities: [],
        question: 'What should I do first?',
      }),
    });
    expect(agentRes.status).toBe(200);
    const agentJson = (await agentRes.json()) as { weeklyActions: Array<{ pillar: string }> };
    expect(agentJson.weeklyActions[0].pillar).toBe('Build');
  });

  it('enforces sliding-window rate limiting on /api/ai routes', async () => {
    const { server, baseUrl } = await startTestServer(null, 2);
    activeServer = server;

    const payload = { stage: 'class10', interestsText: 'Math' };
    const r1 = await fetch(`${baseUrl}/api/ai/discover`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const r2 = await fetch(`${baseUrl}/api/ai/discover`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const r3 = await fetch(`${baseUrl}/api/ai/discover`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    expect(r1.status).toBe(503);
    expect(r2.status).toBe(503);
    expect(r3.status).toBe(429);
  });
});
