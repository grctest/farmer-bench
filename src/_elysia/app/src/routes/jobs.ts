import { Value } from '@sinclair/typebox/value';
import { Elysia } from 'elysia';
import type { ServerContext } from '../context.ts';
import { badRequest, notFound, ok } from '../errors.ts';
import type { HandleContext, RequestContext, RouteContext } from '../http.ts';
import { routeParam } from '../http.ts';
import {
  type JobRequest,
  JobRequestSchema,
  type JobStatus,
} from '../protocol.ts';
import { queryString, readJsonBody } from '../request.ts';
import { parseLastEventId, SseStream } from '../sse.ts';

const JOB_STATUSES: readonly JobStatus[] = [
  'queued',
  'running',
  'completed',
  'failed',
  'canceled',
];

function statusFilter(value: string | undefined): JobStatus | undefined {
  if (value === undefined) return undefined;
  return JOB_STATUSES.includes(value as JobStatus)
    ? (value as JobStatus)
    : undefined;
}

export function createJobRoutes(context: ServerContext) {
  return new Elysia({ name: 'job-routes' })
    .post('/api/jobs', async ({ request, set }: HandleContext) => {
      const body = await readJsonBody(request);
      if (!Value.Check(JobRequestSchema, body)) {
        throw badRequest('Invalid job request', {
          fields: [...Value.Errors(JobRequestSchema, body)]
            .slice(0, 10)
            .map((error) => ({ path: error.path, message: error.message })),
        });
      }
      const jobRequest = body as JobRequest;
      if (
        jobRequest.kind === 'run' &&
        jobRequest.driver === 'ai' &&
        (jobRequest.provider === undefined || jobRequest.model === undefined)
      ) {
        throw badRequest('The ai driver requires provider and model');
      }
      if (
        jobRequest.kind === 'run' &&
        jobRequest.driver === 'ai' &&
        jobRequest.provider === 'openrouter' &&
        context.settings.openRouterApiKey === undefined
      ) {
        throw badRequest('openrouter requires a configured provider key');
      }
      if (
        jobRequest.kind === 'run' &&
        jobRequest.driver === 'ai' &&
        jobRequest.provider === 'opencode' &&
        context.settings.opencodeApiKey === undefined
      ) {
        throw badRequest('opencode requires a configured provider key');
      }
      if (
        jobRequest.kind === 'season' &&
        jobRequest.provider === 'openrouter' &&
        context.settings.openRouterApiKey === undefined
      ) {
        throw badRequest('openrouter requires a configured provider key');
      }
      if (
        jobRequest.kind === 'season' &&
        jobRequest.provider === 'opencode' &&
        context.settings.opencodeApiKey === undefined
      ) {
        throw badRequest('opencode requires a configured provider key');
      }
      const job = context.jobs.start(jobRequest);
      set.status = 202;
      return ok(request, { job });
    })
    .get('/api/jobs', ({ request }: RequestContext) => {
      const url = new URL(request.url);
      const status = statusFilter(
        queryString(url, 'status', { maxLength: 32 }),
      );
      return ok(request, { jobs: context.jobs.jobs.list(status) });
    })
    .get('/api/jobs/:jobId', ({ request, params }: RouteContext) => {
      const record = context.jobs.jobs.get(routeParam(params, 'jobId'));
      if (record === undefined) throw notFound('Job not found');
      return ok(request, {
        job: context.jobs.jobs.view(record),
        logs: context.jobs.jobs.logs(routeParam(params, 'jobId')),
      });
    })
    .delete('/api/jobs/:jobId', ({ request, params }: RouteContext) => {
      const record = context.jobs.jobs.get(routeParam(params, 'jobId'));
      if (record === undefined) throw notFound('Job not found');
      return ok(request, {
        job: context.jobs.cancel(routeParam(params, 'jobId')),
      });
    })
    .get('/api/jobs/:jobId/events', ({ request, params }: RouteContext) => {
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
      if (
        record.status === 'completed' ||
        record.status === 'failed' ||
        record.status === 'canceled'
      ) {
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
    });
}
