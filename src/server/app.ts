import express from 'express';
import type { Express, NextFunction, Request, Response } from 'express';
import {
  AiServiceError,
  createGeminiClient,
  generateAgentWeeklyPlan,
  generateCareerDiscovery,
  generateCareerRoadmap,
  generateProjectBlueprint,
  type AiClientLike,
} from './aiService.ts';
import {
  validateAgentRequest,
  validateDiscoverRequest,
  validateProjectPlanRequest,
  validateRoadmapRequest,
} from './validation.ts';

export interface CreateAppOptions {
  aiClient?: AiClientLike | null;
  rateLimitMax?: number;
  rateLimitWindowMs?: number;
}

interface RateBucket {
  count: number;
  resetAt: number;
}

export function createRateLimiter(maxRequests = 30, windowMs = 60_000) {
  const buckets = new Map<string, RateBucket>();

  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    const existing = buckets.get(key);

    if (!existing || now >= existing.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (existing.count >= maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      return res.status(429).json({
        error: `Too many AI requests. Please wait ${retryAfterSeconds} seconds and try again.`,
      });
    }

    existing.count += 1;
    return next();
  };
}

export function createApiApp(options: CreateAppOptions = {}): Express {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Security headers compatible with AI Studio iframe embedding
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    next();
  });

  app.use(express.json({ limit: '64kb' }));

  const aiClient = options.aiClient !== undefined ? options.aiClient : createGeminiClient();
  const aiRateLimiter = createRateLimiter(
    options.rateLimitMax ?? 30,
    options.rateLimitWindowMs ?? 60_000
  );

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      aiConfigured: Boolean(aiClient),
    });
  });

  app.use('/api/ai', aiRateLimiter);

  app.post('/api/ai/discover', async (req, res) => {
    const validated = validateDiscoverRequest(req.body);
    if (!validated.ok || !validated.data) {
      return res.status(400).json({ error: validated.error });
    }

    try {
      const result = await generateCareerDiscovery(aiClient, validated.data);
      return res.json(result);
    } catch (err) {
      const status = err instanceof AiServiceError ? err.statusCode : 500;
      const message = err instanceof Error ? err.message : 'Unable to analyze career discovery right now.';
      return res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/roadmap', async (req, res) => {
    const validated = validateRoadmapRequest(req.body);
    if (!validated.ok || !validated.data) {
      return res.status(400).json({ error: validated.error });
    }

    try {
      const result = await generateCareerRoadmap(aiClient, validated.data);
      return res.json(result);
    } catch (err) {
      const status = err instanceof AiServiceError ? err.statusCode : 500;
      const message = err instanceof Error ? err.message : 'Unable to generate roadmap right now.';
      return res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/project-plan', async (req, res) => {
    const validated = validateProjectPlanRequest(req.body);
    if (!validated.ok || !validated.data) {
      return res.status(400).json({ error: validated.error });
    }

    try {
      const result = await generateProjectBlueprint(aiClient, validated.data);
      return res.json(result);
    } catch (err) {
      const status = err instanceof AiServiceError ? err.statusCode : 500;
      const message = err instanceof Error ? err.message : 'Unable to generate project blueprint right now.';
      return res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/agent', async (req, res) => {
    const validated = validateAgentRequest(req.body);
    if (!validated.ok || !validated.data) {
      return res.status(400).json({ error: validated.error });
    }

    try {
      const result = await generateAgentWeeklyPlan(aiClient, validated.data);
      return res.json(result);
    } catch (err) {
      const status = err instanceof AiServiceError ? err.statusCode : 500;
      const message = err instanceof Error ? err.message : 'Unable to run Career Agent right now.';
      return res.status(status).json({ error: message });
    }
  });

  // Safe JSON error handler (handles malformed JSON bodies without leaking stack traces)
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      return res.status(400).json({ error: 'Malformed JSON request body.' });
    }
    return res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}
