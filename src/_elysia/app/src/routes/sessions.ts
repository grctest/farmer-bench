import { Elysia } from 'elysia';
import { match } from 'ts-pattern';
import type { ServerContext } from '../context.ts';
import { ok } from '../errors.ts';
import type { HandleContext, RequestContext, RouteContext } from '../http.ts';
import { routeParam } from '../http.ts';
import {
  type AdvanceRequest,
  AdvanceRequestSchema,
  type CreateSessionRequest,
  CreateSessionRequestSchema,
  type PreviewRequest,
  PreviewRequestSchema,
  SessionHistoryQuerySchema,
  SessionIdParamsSchema,
  SessionsQuerySchema,
  SessionToolsQuerySchema,
  type TurnSubmission,
  TurnSubmissionSchema,
} from '../protocol.ts';
import { jsonBodyTransform, queryInt, queryString } from '../request.ts';
import { buildHumanLeaderboard } from '../sessions/leaderboard.ts';
import { parseLastEventId, SseStream } from '../sse.ts';

// @lat: [[operator-dashboard#Operator dashboard#Human sessions and autonomy#Session routes]]
export function createSessionRoutes(context: ServerContext) {
  return new Elysia({ name: 'session-routes' })
    .post(
      '/api/sessions',
      async ({
        request,
        body,
        set,
      }: HandleContext & { body: CreateSessionRequest }) => {
        const session = await context.sessions.create(body);
        context.metrics.sessions = context.sessions.list().length;
        set.status = 201;
        return ok(request, { session });
      },
      {
        body: CreateSessionRequestSchema,
        transform: jsonBodyTransform(
          CreateSessionRequestSchema,
          'session request',
        ),
      },
    )
    .get(
      '/api/sessions',
      ({ request }: RequestContext) => {
        const url = new URL(request.url);
        const status = queryString(url, 'status', { maxLength: 32 });
        return ok(request, { sessions: context.sessions.list(status) });
      },
      { query: SessionsQuerySchema },
    )
    .get(
      '/api/sessions/:sessionId',
      ({ request, params }: RouteContext) => {
        const session = context.sessions.get(routeParam(params, 'sessionId'));
        const turnContext = session.latestTurnContext();
        const inbox = session.currentInbox();
        return ok(request, {
          session: session.view(),
          ...(turnContext === undefined ? {} : { context: turnContext }),
          ...(inbox.length === 0 ? {} : { inbox }),
          console: session.consoleView(),
        });
      },
      { params: SessionIdParamsSchema },
    )
    .delete(
      '/api/sessions/:sessionId',
      async ({ request, params }: RouteContext) => {
        const session = await context.sessions.stop(
          routeParam(params, 'sessionId'),
        );
        context.metrics.sessions = context.sessions.list().length;
        return ok(request, { session });
      },
      { params: SessionIdParamsSchema },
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
      { params: SessionIdParamsSchema },
    )
    .post(
      '/api/sessions/:sessionId/branch',
      async ({ request, params }: RouteContext) =>
        ok(request, {
          session: await context.sessions.branch(
            routeParam(params, 'sessionId'),
          ),
        }),
      { params: SessionIdParamsSchema },
    )
    .post(
      '/api/sessions/:sessionId/turn',
      async ({
        request,
        params,
        body,
      }: RouteContext & { body: TurnSubmission }) =>
        ok(
          request,
          await context.sessions.submitTurn(
            routeParam(params, 'sessionId'),
            body,
          ),
        ),
      {
        params: SessionIdParamsSchema,
        body: TurnSubmissionSchema,
        transform: jsonBodyTransform(TurnSubmissionSchema, 'turn submission'),
      },
    )
    .post(
      '/api/sessions/:sessionId/advance',
      async ({
        request,
        params,
        body,
      }: RouteContext & { body: AdvanceRequest }) =>
        ok(
          request,
          await context.sessions.advance(
            routeParam(params, 'sessionId'),
            body.to,
          ),
        ),
      {
        params: SessionIdParamsSchema,
        body: AdvanceRequestSchema,
        transform: jsonBodyTransform(AdvanceRequestSchema, 'advance request'),
      },
    )
    .post(
      '/api/sessions/:sessionId/preview',
      async ({
        request,
        params,
        body,
      }: RouteContext & { body: PreviewRequest }) =>
        ok(request, {
          results: context.sessions.preview(
            routeParam(params, 'sessionId'),
            body.calls,
          ),
        }),
      {
        params: SessionIdParamsSchema,
        body: PreviewRequestSchema,
        transform: jsonBodyTransform(PreviewRequestSchema, 'preview request'),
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
      { params: SessionIdParamsSchema, query: SessionToolsQuerySchema },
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
      { params: SessionIdParamsSchema, query: SessionHistoryQuerySchema },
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
          match(entry.event)
            .with({ kind: 'stream_closed' }, () => stream.end())
            .otherwise(() => {});
        };
        for (const entry of session.eventsAfter(lastEventId)) forward(entry);
        unsubscribe = session.subscribe(forward);
        return stream.response;
      },
      { params: SessionIdParamsSchema },
    )
    .get('/api/human/leaderboard', async ({ request }: RequestContext) =>
      ok(request, await buildHumanLeaderboard(context.dataDir)),
    );
}
