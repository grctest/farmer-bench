import { Elysia } from 'elysia';
import type { ServerContext } from './context.ts';
import { errorEnvelope, toApiError } from './errors.ts';
import type { ErrorContext, HandleContext, RequestContext } from './http.ts';
import { ensureRequestId, requestIdFor } from './ids.ts';
import { SECURITY_HEADERS, securityPlugin } from './plugins/security.ts';
import { staticRoutes } from './plugins/static.ts';
import { createConfigRoutes } from './routes/config.ts';
import { createJobRoutes } from './routes/jobs.ts';
import { createLensRoutes } from './routes/lenses.ts';
import { createModelRoutes } from './routes/models.ts';
import { createRunRoutes } from './routes/runs.ts';
import { createSeasonRoutes } from './routes/seasons.ts';
import { createSessionRoutes } from './routes/sessions.ts';

// @lat: [[operator-dashboard#Server composition#App and context]]
export interface ServerAppOptions {
  readonly tokenSecret?: string;
}

function applySecurityHeaders(headers: Record<string, string | number>): void {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    headers[name] = value;
  }
}

export async function createServerApp(
  context: ServerContext,
  options: ServerAppOptions = {},
): Promise<Elysia> {
  let app = new Elysia({ name: 'farmbench-server' })
    .onRequest(({ request }: RequestContext) => {
      ensureRequestId(request);
    })
    .use(
      securityPlugin({
        host: context.host,
        port: context.port,
        dev: context.dev,
        ...(options.tokenSecret === undefined
          ? {}
          : { tokenSecret: options.tokenSecret }),
      }),
    )
    .use(createConfigRoutes(context))
    .use(createModelRoutes(context))
    .use(createLensRoutes(context))
    .use(createRunRoutes(context))
    .use(createSeasonRoutes(context))
    .use(createJobRoutes(context))
    .use(createSessionRoutes(context))
    .onAfterHandle(({ request, set }: HandleContext) => {
      const url = new URL(request.url);
      if (!url.pathname.startsWith('/api')) {
        set.headers['cache-control'] = url.pathname.startsWith('/_astro/')
          ? 'public, max-age=31536000, immutable'
          : 'no-store';
      }
      context.logger.log(
        'info',
        `api_request ${request.method} ${url.pathname} ${String(set.status ?? 200)}`,
        { request_id: requestIdFor(request) },
      );
    })
    .onError(({ error, request, set }: ErrorContext) => {
      const apiError = toApiError(error);
      set.status = apiError.status;
      applySecurityHeaders(set.headers);
      if (apiError.code === 'INTERNAL') {
        context.logger.log(
          'error',
          error instanceof Error ? error.message : 'internal server error',
          { request_id: requestIdFor(request) },
        );
      }
      return errorEnvelope(request, apiError);
    });

  if (!context.apiOnly) {
    app = app.use(await staticRoutes(context.webDistDir));
  }
  return app;
}
