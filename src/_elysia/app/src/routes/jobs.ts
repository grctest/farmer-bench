import { Elysia } from 'elysia';
import { match } from 'ts-pattern';
import type { ServerContext } from '../context.ts';
import { badRequest, notFound, ok } from '../errors.ts';
import type { HandleContext, RequestContext, RouteContext } from '../http.ts';
import { routeParam } from '../http.ts';
import {
  JobIdParamsSchema,
  type JobRequest,
  JobRequestSchema,
  type JobStatus,
  JobsQuerySchema,
} from '../protocol.ts';
import { jsonBodyTransform, queryString } from '../request.ts';
import { parseLastEventId, SseStream } from '../sse.ts';

// @lat: [[operator-dashboard#Operator dashboard#Jobs and live events#Job routes]]
const JOB_STATUSES: readonly JobStatus[] = [
  'queued',
  'running',
  'completed',
  'failed',
  'canceled',
];
const TERMINAL_JOB_STATUSES: ReadonlySet<JobStatus> = new Set([
  'completed',
  'failed',
  'canceled',
]);

function statusFilter(value: string | undefined): JobStatus | undefined {
  if (value === undefined) return undefined;
  return JOB_STATUSES.includes(value as JobStatus)
    ? (value as JobStatus)
    : undefined;
}

/** Rejects jobs for key-backed providers that have no stored credential. */
function requireProviderKey(
  context: ServerContext,
  provider: string | undefined,
): void {
  if (
    (provider === 'openrouter' || provider === 'opencode') &&
    context.providerKeys.get(provider) === undefined
  ) {
    throw badRequest(`${provider} requires a configured provider key`);
  }
}

export function createJobRoutes(context: ServerContext) {
  return new Elysia({ name: 'job-routes' })
    .post(
      '/api/jobs',
      ({ request, body, set }: HandleContext & { body: JobRequest }) => {
        match(body)
          .with({ kind: 'run', driver: 'ai' }, (submitted) => {
            if (
              submitted.provider === undefined ||
              submitted.model === undefined
            ) {
              throw badRequest('The ai driver requires provider and model');
            }
            requireProviderKey(context, submitted.provider);
          })
          .with({ kind: 'season' }, (submitted) => {
            requireProviderKey(context, submitted.provider);
          })
          .otherwise(() => undefined);
        const job = context.jobs.start(body);
        set.status = 202;
        return ok(request, { job });
      },
      {
        body: JobRequestSchema,
        transform: jsonBodyTransform(JobRequestSchema, 'job request'),
      },
    )
    .get(
      '/api/jobs',
      ({ request }: RequestContext) => {
        const url = new URL(request.url);
        const status = statusFilter(
          queryString(url, 'status', { maxLength: 32 }),
        );
        return ok(request, { jobs: context.jobs.jobs.list(status) });
      },
      { query: JobsQuerySchema },
    )
    .get(
      '/api/jobs/:jobId',
      ({ request, params }: RouteContext) => {
        const record = context.jobs.jobs.get(routeParam(params, 'jobId'));
        if (record === undefined) throw notFound('Job not found');
        return ok(request, {
          job: context.jobs.jobs.view(record),
          logs: context.jobs.jobs.logs(routeParam(params, 'jobId')),
        });
      },
      { params: JobIdParamsSchema },
    )
    .delete(
      '/api/jobs/:jobId',
      ({ request, params }: RouteContext) => {
        const record = context.jobs.jobs.get(routeParam(params, 'jobId'));
        if (record === undefined) throw notFound('Job not found');
        return ok(request, {
          job: context.jobs.cancel(routeParam(params, 'jobId')),
        });
      },
      { params: JobIdParamsSchema },
    )
    .get(
      '/api/jobs/:jobId/events',
      ({ request, params }: RouteContext) => {
        const record = context.jobs.jobs.get(routeParam(params, 'jobId'));
        if (record === undefined) throw notFound('Job not found');
        const url = new URL(request.url);
        const lastEventId = parseLastEventId(request, url);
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
        for (const entry of context.jobs.jobs.replayAfter(
          routeParam(params, 'jobId'),
          lastEventId,
        )) {
          stream.send(entry.event.kind, entry.event, entry.id);
        }
        if (TERMINAL_JOB_STATUSES.has(record.status)) {
          stream.close();
        } else {
          unsubscribe = context.jobs.jobs.subscribe(
            routeParam(params, 'jobId'),
            (entry) => {
              stream.send(entry.event.kind, entry.event, entry.id);
            },
          );
        }
        return stream.response;
      },
      { params: JobIdParamsSchema },
    );
}
