import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { Elysia } from 'elysia';
import { match } from 'ts-pattern';
import type { UnknownRecord } from 'type-fest';
import {
  buildSeasonLeaderboard,
  buildSeasonReport,
  readSeasonManifest,
  seasonManifestPath,
} from '../benchmark.ts';
import type { ServerContext } from '../context.ts';
import { notFound, ok } from '../errors.ts';
import type { RequestContext, RouteContext } from '../http.ts';
import { routeParam } from '../http.ts';
import { assertSeasonId, listSeasonIds } from '../paths.ts';
import {
  type LeaderboardView,
  type SeasonDetail,
  SeasonIdParamsSchema,
  type SeasonListItem,
  type SeasonProgressEventView,
  SeasonProgressQuerySchema,
} from '../protocol.ts';
import {
  leaderboardView,
  seasonAttemptView,
  seasonListItem,
  sharedSessionSpanDays,
} from '../redact.ts';
import { queryInt } from '../request.ts';
import { parseLastEventId, SseStream } from '../sse.ts';

// @lat: [[operator-dashboard#Operator dashboard#Read-only evidence routes#Run, season and lens routes]]
function progressEventView(
  value: unknown,
): SeasonProgressEventView | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const record = value as UnknownRecord;
  const status = match(record['status'])
    .with('started', 'completed', 'failed', 'interrupted', (matched) => matched)
    .otherwise(() => undefined);
  if (
    typeof record['seasonId'] !== 'string' ||
    typeof record['runId'] !== 'string' ||
    typeof record['at'] !== 'string' ||
    status === undefined
  ) {
    return undefined;
  }
  return {
    seasonId: record['seasonId'],
    runId: record['runId'],
    status,
    at: record['at'],
    ...(typeof record['provider'] === 'string'
      ? { provider: record['provider'] }
      : {}),
    ...(typeof record['modelKey'] === 'string'
      ? { modelKey: record['modelKey'] }
      : {}),
    ...(record['failureClass'] === null ||
    typeof record['failureClass'] === 'string'
      ? { failureClass: record['failureClass'] as string | null }
      : {}),
    ...(typeof record['message'] === 'string'
      ? { message: record['message'].slice(0, 500) }
      : {}),
  };
}

async function readProgressViews(
  context: ServerContext,
  seasonId: string,
): Promise<SeasonProgressEventView[]> {
  const path = join(
    dirname(seasonManifestPath(context.dataDir, seasonId)),
    'progress.jsonl',
  );
  let raw: string;
  try {
    raw = await readFile(path, 'utf8');
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return [];
    }
    throw error;
  }
  const events: SeasonProgressEventView[] = [];
  for (const line of raw.split('\n')) {
    if (line.trim().length === 0) continue;
    try {
      const view = progressEventView(JSON.parse(line));
      if (view !== undefined) events.push(view);
    } catch {
      // tolerate a partially written trailing line
    }
  }
  return events;
}

async function manifestFor(context: ServerContext, seasonId: string) {
  assertSeasonId(seasonId);
  return readSeasonManifest(context.dataDir, seasonId, {
    allowUnsealed: true,
    verifyArchives: false,
  });
}

async function seasonListItemFor(
  context: ServerContext,
  seasonId: string,
): Promise<SeasonListItem | undefined> {
  try {
    const bundle = await manifestFor(context, seasonId);
    return seasonListItem({
      seasonId,
      attempts: bundle.attempts,
      generatedAt: bundle.generatedAt,
      sealStatus: bundle.sealStatus ?? 'legacyUnsealed',
    });
  } catch {
    return undefined;
  }
}

function safeLeaderboard(
  seasonId: string,
  attempts: Parameters<typeof buildSeasonLeaderboard>[0],
): LeaderboardView {
  const aiAttempts = attempts.filter((attempt) => attempt.provider !== 'human');
  if (aiAttempts.length === 0) {
    return {
      available: false,
      seasonId,
      reason: 'No AI attempts in this season',
      entries: [],
    };
  }
  try {
    return leaderboardView(
      seasonId,
      buildSeasonLeaderboard(aiAttempts),
      sharedSessionSpanDays(aiAttempts),
    );
  } catch (error) {
    return {
      available: false,
      seasonId,
      reason:
        error instanceof Error ? error.message : 'leaderboard unavailable',
      entries: [],
    };
  }
}

export function createSeasonRoutes(context: ServerContext) {
  return new Elysia({ name: 'season-routes' })
    .get('/api/seasons', async ({ request }: RequestContext) => {
      const items: SeasonListItem[] = [];
      for (const seasonId of await listSeasonIds(context.dataDir)) {
        const item = await seasonListItemFor(context, seasonId);
        if (item !== undefined) items.push(item);
      }
      return ok(request, { items });
    })
    .get(
      '/api/seasons/:seasonId',
      async ({ request, params }: RouteContext) => {
        const seasonId = assertSeasonId(routeParam(params, 'seasonId'));
        let bundle: Awaited<ReturnType<typeof manifestFor>>;
        try {
          bundle = await manifestFor(context, seasonId);
        } catch {
          throw notFound('Season not found');
        }
        const item = seasonListItem({
          seasonId,
          attempts: bundle.attempts,
          generatedAt: bundle.generatedAt,
          sealStatus: bundle.sealStatus ?? 'legacyUnsealed',
        });
        const detail: SeasonDetail = {
          ...item,
          attemptsList: bundle.attempts.map(seasonAttemptView),
        };
        return ok(request, detail);
      },
      { params: SeasonIdParamsSchema },
    )
    .get(
      '/api/seasons/:seasonId/leaderboard',
      async ({ request, params }: RouteContext) => {
        const seasonId = assertSeasonId(routeParam(params, 'seasonId'));
        let bundle: Awaited<ReturnType<typeof manifestFor>>;
        try {
          bundle = await manifestFor(context, seasonId);
        } catch {
          throw notFound('Season not found');
        }
        return ok(request, safeLeaderboard(seasonId, bundle.attempts));
      },
      { params: SeasonIdParamsSchema },
    )
    .get(
      '/api/seasons/:seasonId/report',
      async ({ request, params }: RouteContext) => {
        const seasonId = assertSeasonId(routeParam(params, 'seasonId'));
        let bundle: Awaited<ReturnType<typeof manifestFor>>;
        try {
          bundle = await manifestFor(context, seasonId);
        } catch {
          throw notFound('Season not found');
        }
        let report: ReturnType<typeof buildSeasonReport> | undefined;
        try {
          report = buildSeasonReport(bundle.attempts);
        } catch {
          report = undefined;
        }
        const sessionSpanDays = sharedSessionSpanDays(bundle.attempts);
        return ok(request, {
          seasonId,
          generatedAt: bundle.generatedAt,
          sealStatus: bundle.sealStatus ?? 'legacyUnsealed',
          totals: report?.totals ?? null,
          failures: report?.failures ?? {},
          ...(sessionSpanDays === undefined ? {} : { sessionSpanDays }),
          leaderboard:
            report?.leaderboard == null
              ? safeLeaderboard(seasonId, bundle.attempts)
              : leaderboardView(seasonId, report.leaderboard, sessionSpanDays),
        });
      },
      { params: SeasonIdParamsSchema },
    )
    .get(
      '/api/seasons/:seasonId/progress',
      async ({ request, params }: RouteContext) => {
        const seasonId = assertSeasonId(routeParam(params, 'seasonId'));
        const url = new URL(request.url);
        const offset = queryInt(url, 'offset', {
          min: 0,
          max: Number.MAX_SAFE_INTEGER,
          fallback: 0,
        });
        const events = await readProgressViews(context, seasonId);
        return ok(request, { events: events.slice(offset) });
      },
      { params: SeasonIdParamsSchema, query: SeasonProgressQuerySchema },
    )
    .get(
      '/api/seasons/:seasonId/progress/stream',
      async ({ request, params }: RouteContext) => {
        const seasonId = assertSeasonId(routeParam(params, 'seasonId'));
        const url = new URL(request.url);
        const lastEventId = parseLastEventId(request, url);
        let sent = lastEventId ?? 0;
        let interval: ReturnType<typeof setInterval> | undefined;
        const stream = new SseStream({
          onClose: () => {
            if (interval !== undefined) clearInterval(interval);
          },
        });
        const poll = async () => {
          const events = await readProgressViews(context, seasonId);
          for (let index = sent; index < events.length; index += 1) {
            const event = events[index];
            if (event !== undefined) stream.send('progress', event, index + 1);
          }
          sent = Math.max(sent, events.length);
        };
        await poll();
        interval = setInterval(() => {
          void poll();
        }, 2_000);
        interval.unref?.();
        return stream.response;
      },
      { params: SeasonIdParamsSchema },
    );
}
