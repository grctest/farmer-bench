import { Value } from '@sinclair/typebox/value';
import { Elysia } from 'elysia';
import type { ServerContext } from '../context.ts';
import { badRequest, ok } from '../errors.ts';
import {
  type HandleContext,
  type RequestContext,
  type RouteContext,
  routeParam,
} from '../http.ts';
import {
  AdvanceRequestSchema,
  AdvisorRequestSchema,
  type AdvisorView,
  type AutonomyMode,
  type BatchCall,
  type CreateSessionRequest,
  CreateSessionRequestSchema,
  ModeRequestSchema,
  PreviewRequestSchema,
  type TurnSubmission,
  TurnSubmissionSchema,
} from '../protocol.ts';
import { queryInt, queryString, readJsonBody } from '../request.ts';
import { buildHumanLeaderboard } from '../sessions/leaderboard.ts';
import { parseLastEventId, SseStream } from '../sse.ts';

function assertSchema(
  schema: Parameters<typeof Value.Check>[0],
  body: unknown,
  label: string,
): void {
  if (Value.Check(schema, body)) return;
  throw badRequest(`Invalid ${label}`, {
    fields: [...Value.Errors(schema, body)].slice(0, 10).map((error) => ({
      path: error.path,
      message: error.message,
    })),
  });
}

export function createSessionRoutes(context: ServerContext) {
  return new Elysia({ name: 'session-routes' })
    .post('/api/sessions', async ({ request, set }: HandleContext) => {
      const body = await readJsonBody(request);
      assertSchema(CreateSessionRequestSchema, body, 'session request');
      const session = await context.sessions.create(
        body as CreateSessionRequest,
      );
      context.metrics.sessions = context.sessions.list().length;
      set.status = 201;
      return ok(request, { session });
    })
    .get('/api/sessions', ({ request }: RequestContext) => {
      const url = new URL(request.url);
      const status = queryString(url, 'status', { maxLength: 32 });
      return ok(request, { sessions: context.sessions.list(status) });
    })
    .get('/api/sessions/:sessionId', ({ request, params }: RouteContext) => {
      const session = context.sessions.get(routeParam(params, 'sessionId'));
      const turnContext = session.latestTurnContext();
      return ok(request, {
        session: session.view(),
        ...(turnContext === undefined ? {} : { context: turnContext }),
      });
    })
    .delete(
      '/api/sessions/:sessionId',
      async ({ request, params }: RouteContext) => {
        const session = await context.sessions.stop(
          routeParam(params, 'sessionId'),
        );
        context.metrics.sessions = context.sessions.list().length;
        return ok(request, { session });
      },
    )
    .post(
      '/api/sessions/:sessionId/resume',
      async ({ request, params }: RouteContext) => {
        const session = await context.sessions.resume(
          routeParam(params, 'sessionId'),
        );
        context.metrics.sessions = context.sessions.list().length;
        return ok(request, { session });
      },
    )
    .post(
      '/api/sessions/:sessionId/turn',
      async ({ request, params }: RouteContext) => {
        const body = await readJsonBody(request);
        assertSchema(TurnSubmissionSchema, body, 'turn submission');
        return ok(
          request,
          context.sessions.submitTurn(
            routeParam(params, 'sessionId'),
            body as TurnSubmission,
          ),
        );
      },
    )
    .post(
      '/api/sessions/:sessionId/advance',
      async ({ request, params }: RouteContext) => {
        const body = await readJsonBody(request);
        assertSchema(AdvanceRequestSchema, body, 'advance request');
        const to = (body as { to: 'phase' | 'day' | 'reflection' }).to;
        return ok(
          request,
          context.sessions.advance(routeParam(params, 'sessionId'), to),
        );
      },
    )
    .post(
      '/api/sessions/:sessionId/mode',
      async ({ request, params }: RouteContext) => {
        const body = await readJsonBody(request);
        assertSchema(ModeRequestSchema, body, 'mode request');
        const mode = (body as { mode: AutonomyMode }).mode;
        return ok(request, {
          session: context.sessions.setMode(
            routeParam(params, 'sessionId'),
            mode,
          ),
        });
      },
    )
    .post(
      '/api/sessions/:sessionId/preview',
      async ({ request, params }: RouteContext) => {
        const body = await readJsonBody(request);
        assertSchema(PreviewRequestSchema, body, 'preview request');
        const calls = (body as { calls: BatchCall[] }).calls;
        return ok(request, {
          results: context.sessions.preview(
            routeParam(params, 'sessionId'),
            calls,
          ),
        });
      },
    )
    .get(
      '/api/sessions/:sessionId/tools',
      ({ request, params }: RouteContext) => {
        const url = new URL(request.url);
        const domain = queryString(url, 'domain', { maxLength: 128 });
        const phase = queryString(url, 'phase', { maxLength: 64 });
        const availableRaw = queryString(url, 'available', { maxLength: 8 });
        const available =
          availableRaw === undefined ? undefined : availableRaw === 'true';
        return ok(request, {
          tools: context.sessions.tools(routeParam(params, 'sessionId'), {
            ...(domain === undefined ? {} : { domain }),
            ...(phase === undefined ? {} : { phase }),
            ...(available === undefined ? {} : { available }),
          }),
        });
      },
    )
    .get(
      '/api/sessions/:sessionId/history',
      ({ request, params }: RouteContext) => {
        const url = new URL(request.url);
        const offset = queryInt(url, 'offset', {
          min: 0,
          max: Number.MAX_SAFE_INTEGER,
          fallback: 0,
        });
        const limit = queryInt(url, 'limit', {
          min: 1,
          max: 100,
          fallback: 100,
        });
        return ok(request, {
          turns: context.sessions.history(
            routeParam(params, 'sessionId'),
            offset,
            limit,
          ),
        });
      },
    )
    .post(
      '/api/sessions/:sessionId/advisor',
      async ({ request, params }: RouteContext) => {
        const body = await readJsonBody(request);
        assertSchema(AdvisorRequestSchema, body, 'advisor request');
        const question = (body as { question?: string }).question;
        const advice: AdvisorView = await context.sessions.advisor(
          routeParam(params, 'sessionId'),
          question,
        );
        return ok(request, { advice });
      },
    )
    .get(
      '/api/sessions/:sessionId/events',
      ({ request, params }: RouteContext) => {
        const session = context.sessions.get(routeParam(params, 'sessionId'));
        const lastEventId = parseLastEventId(request, new URL(request.url));
        context.metrics.sseClients += 1;
        let released = false;
        let unsubscribe: (() => void) | undefined;
        const release = () => {
          if (released) return;
          released = true;
          unsubscribe?.();
          context.metrics.sseClients = Math.max(
            0,
            context.metrics.sseClients - 1,
          );
        };
        const stream = new SseStream({ onClose: release });
        const forward = (entry: {
          id: number;
          event: { kind: string };
        }): void => {
          stream.send(entry.event.kind, entry.event, entry.id);
          if (entry.event.kind === 'stream_closed') stream.end();
        };
        for (const entry of session.eventsAfter(lastEventId)) forward(entry);
        unsubscribe = session.subscribe(forward);
        return stream.response;
      },
    )
    .get('/api/human/leaderboard', async ({ request }: RequestContext) =>
      ok(request, await buildHumanLeaderboard(context.dataDir)),
    );
}
