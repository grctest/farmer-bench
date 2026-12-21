import { openapi } from '@elysia/openapi';
import { Elysia } from 'elysia';
import { ConsumedTokenStore } from './auth/consumed-tokens.ts';
import {
  DEFAULT_OPERATOR_SESSION_IDLE_MS,
  OperatorSessionStore,
} from './auth/operator-sessions.ts';
import type { ServerContext } from './context.ts';
import { errorEnvelope, toApiError } from './errors.ts';
import type { ErrorContext, HandleContext, RequestContext } from './http.ts';
import { ensureRequestId, requestIdFor } from './ids.ts';
import {
  inlineHashesForDist,
  SECURITY_HEADERS,
  securityHeaders,
  securityPlugin,
} from './plugins/security.ts';
import { staticRoutes } from './plugins/static.ts';
import { MAX_BODY_BYTES } from './request.ts';
import { createAuthRoutes } from './routes/auth.ts';
import { createConfigRoutes } from './routes/config.ts';
import { createJobRoutes } from './routes/jobs.ts';
import { createLensRoutes } from './routes/lenses.ts';
import { createModelRoutes } from './routes/models.ts';
import { createRunRoutes } from './routes/runs.ts';
import { createSeasonRoutes } from './routes/seasons.ts';
import { createSessionRoutes } from './routes/sessions.ts';

// @lat: [[operator-dashboard#Operator dashboard#Server composition#App and context]]
export interface ServerAppOptions {
  readonly tokenSecret?: string;
  readonly sessionIdleTimeoutMs?: number;
  readonly secureCookies?: boolean;
}

function applySecurityHeaders(
  headers: Record<string, string | number>,
  source: Readonly<Record<string, string>> = SECURITY_HEADERS,
): void {
  for (const [name, value] of Object.entries(source)) {
    headers[name] = value;
  }
}

export async function createServerApp(
  context: ServerContext,
  options: ServerAppOptions = {},
): Promise<Elysia> {
  const sessionIdleTimeoutMs =
    options.sessionIdleTimeoutMs ?? DEFAULT_OPERATOR_SESSION_IDLE_MS;
  const operatorSessions = new OperatorSessionStore({
    idleTimeoutMs: sessionIdleTimeoutMs,
  });
  // The web client ships inline scripts (Astro's island runtime), so the
  // strict CSP only works when it carries their hashes.
  const headers = securityHeaders(
    await inlineHashesForDist(context.webDistDir).catch(() => undefined),
  );
  let app = new Elysia({
    name: 'farmbench-server',
    serve: { maxRequestBodySize: MAX_BODY_BYTES },
  })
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
          : {
              tokenSecret: options.tokenSecret,
              // Exchange ids must remain consumed across restarts and across
              // instances pointed at the same data dir.
              consumedTokens: new ConsumedTokenStore(context.dataDir),
            }),
        sessions: operatorSessions,
        secureCookies: options.secureCookies === true,
        headers,
      }),
    )
    // Registered before the routes: Elysia scopes an onError handler to the
    // routes composed after it, so a handler attached at the end would never
    // see an API throw.
    .onError(({ error, request, set }: ErrorContext) => {
      const apiError = toApiError(error);
      set.status = apiError.status;
      applySecurityHeaders(set.headers, headers);
      if (apiError.code === 'INTERNAL') {
        context.logger.log(
          'error',
          error instanceof Error ? error.message : 'internal server error',
          { request_id: requestIdFor(request) },
        );
      }
      return errorEnvelope(request, apiError);
    })
    // Spec JSON only: the CSP allows no third-party script for a docs UI.
    .use(
      openapi({
        path: '/api/openapi',
        provider: null,
        documentation: {
          info: { title: 'FarmBench dashboard API', version: context.version },
        },
      }),
    )
    .use(
      createAuthRoutes({
        sessions: operatorSessions,
        tokenEnabled: options.tokenSecret !== undefined,
        idleTimeoutMs: sessionIdleTimeoutMs,
        secureCookies: options.secureCookies === true,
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
    });

  if (!context.apiOnly) {
    app = app.use(await staticRoutes(context.webDistDir));
  }
  return app;
}
