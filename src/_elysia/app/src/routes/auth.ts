import { Elysia } from 'elysia';
import {
  clearedOperatorCookie,
  OPERATOR_COOKIE,
  operatorCookie,
  parseCookieHeader,
} from '../auth/cookies.ts';
import type { OperatorSessionStore } from '../auth/operator-sessions.ts';
import { ok, unauthorized } from '../errors.ts';
import type { HandleContext, RequestContext } from '../http.ts';
import {
  ApiOkEnvelopeSchema,
  type AuthSessionView,
  AuthSessionViewSchema,
} from '../protocol.ts';

// @lat: [[operator-dashboard#Operator dashboard#Server composition#Operator sessions]]
export interface AuthRouteOptions {
  readonly sessions: OperatorSessionStore;
  readonly tokenEnabled: boolean;
  readonly idleTimeoutMs: number;
  readonly secureCookies: boolean;
}

/**
 * Exchanges the printed bearer token for an HttpOnly cookie session.
 *
 * The browser never keeps the bearer token: it is used once for this
 * exchange, then discarded. Subsequent requests authenticate with the
 * opaque cookie.
 */
export function createAuthRoutes(options: AuthRouteOptions) {
  const idleTimeoutSeconds = Math.max(
    1,
    Math.floor(options.idleTimeoutMs / 1_000),
  );

  const sessionResponse = {
    response: { 200: ApiOkEnvelopeSchema(AuthSessionViewSchema) },
  };

  return new Elysia({ name: 'auth-routes' })
    .post(
      '/api/auth/session',
      ({ request, set }: HandleContext) => {
        if (!options.tokenEnabled) {
          const view: AuthSessionView = {
            authenticated: true,
            tokenRequired: false,
            idleTimeoutSeconds,
          };
          return ok(request, view);
        }
        const header = request.headers.get('authorization') ?? '';
        const [scheme, token] = header.split(' ');
        if (scheme !== 'Bearer' || token === undefined || token.length === 0) {
          throw unauthorized('Bearer token required to create a session');
        }
        const existing = parseCookieHeader(request.headers.get('cookie'))[
          OPERATOR_COOKIE
        ];
        if (existing !== undefined) options.sessions.delete(existing);
        const created = options.sessions.create();
        set.headers['set-cookie'] = operatorCookie(created.id, {
          secure: options.secureCookies,
        });
        const view: AuthSessionView = {
          authenticated: true,
          tokenRequired: true,
          idleTimeoutSeconds,
        };
        return ok(request, view);
      },
      sessionResponse,
    )
    .get(
      '/api/auth/session',
      ({ request }: RequestContext) => {
        const view: AuthSessionView = {
          authenticated: true,
          tokenRequired: options.tokenEnabled,
          idleTimeoutSeconds,
        };
        return ok(request, view);
      },
      sessionResponse,
    )
    .delete(
      '/api/auth/session',
      ({ request, set }: HandleContext) => {
        const existing = parseCookieHeader(request.headers.get('cookie'))[
          OPERATOR_COOKIE
        ];
        if (existing !== undefined) options.sessions.delete(existing);
        set.headers['set-cookie'] = clearedOperatorCookie(
          options.secureCookies,
        );
        const view: AuthSessionView = {
          authenticated: false,
          tokenRequired: options.tokenEnabled,
        };
        return ok(request, view);
      },
      sessionResponse,
    );
}
