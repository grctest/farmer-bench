import { randomUUID } from 'node:crypto';
import { jwt } from '@elysia/jwt';
import { Elysia } from 'elysia';
import { forbidden, unauthorized } from '../errors.ts';
import type { AuthContext, HttpSet, RequestContext } from '../http.ts';

// @lat: [[operator-dashboard#Server composition#Security and static serving]]
export interface SecurityOptions {
  readonly host: string;
  readonly port: number;
  readonly tokenSecret?: string;
  readonly dev: boolean;
}

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '::1']);
const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; font-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

interface HostParts {
  readonly hostname: string;
  readonly port?: string;
}

export function parseHostHeader(header: string): HostParts | undefined {
  if (header.length === 0 || header.length > 255) return undefined;
  if (header.startsWith('[')) {
    const end = header.indexOf(']');
    if (end < 0) return undefined;
    const hostname = header.slice(1, end);
    const rest = header.slice(end + 1);
    if (rest.length === 0) return { hostname };
    if (!rest.startsWith(':')) return undefined;
    return { hostname, port: rest.slice(1) };
  }
  const lastColon = header.lastIndexOf(':');
  if (lastColon > 0 && /^[0-9]+$/.test(header.slice(lastColon + 1))) {
    return {
      hostname: header.slice(0, lastColon),
      port: header.slice(lastColon + 1),
    };
  }
  return { hostname: header };
}

function isAllowedHostname(
  hostname: string,
  options: SecurityOptions,
): boolean {
  return LOOPBACK_HOSTS.has(hostname) || hostname === options.host;
}

function isAllowedPort(
  hostname: string,
  port: string | undefined,
  options: SecurityOptions,
): boolean {
  if (port === undefined) return true;
  if (options.dev && LOOPBACK_HOSTS.has(hostname)) return true;
  return port === String(options.port);
}

function validateHost(request: Request, options: SecurityOptions): void {
  const header = request.headers.get('host');
  if (header === null) throw forbidden('Missing Host header');
  const parts = parseHostHeader(header);
  if (
    parts === undefined ||
    !isAllowedHostname(parts.hostname, options) ||
    !isAllowedPort(parts.hostname, parts.port, options)
  ) {
    throw forbidden('Host header is not allowed');
  }
}

export function validateOrigin(
  request: Request,
  options: SecurityOptions,
): void {
  const origin = request.headers.get('origin');
  if (origin !== null) {
    let parsed: URL;
    try {
      parsed = new URL(origin);
    } catch {
      throw forbidden('Origin header is not a valid URL');
    }
    if (
      (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') ||
      !isAllowedHostname(parsed.hostname, options) ||
      !isAllowedPort(
        parsed.hostname,
        parsed.port.length === 0 ? undefined : parsed.port,
        options,
      )
    ) {
      throw forbidden('Origin header is not allowed');
    }
  }
  const fetchSite = request.headers.get('sec-fetch-site');
  if (
    fetchSite !== null &&
    fetchSite !== 'same-origin' &&
    fetchSite !== 'none'
  ) {
    throw forbidden('Cross-site request rejected');
  }
}

function isAuthorizedPath(url: URL): boolean {
  return !url.pathname.startsWith('/api') || url.pathname === '/api/health';
}

export function securityPlugin(options: SecurityOptions) {
  return new Elysia({ name: 'security' })
    .use(
      jwt({
        name: 'operatorJwt',
        secret: options.tokenSecret ?? randomUUID(),
      }),
    )
    .onRequest(({ request }: RequestContext) => {
      validateHost(request, options);
      if (MUTATION_METHODS.has(request.method)) {
        validateOrigin(request, options);
      }
    })
    .onBeforeHandle(async ({ request, operatorJwt }: AuthContext) => {
      if (options.tokenSecret === undefined) return;
      const url = new URL(request.url);
      if (isAuthorizedPath(url)) return;
      const header = request.headers.get('authorization') ?? '';
      const [scheme, token] = header.split(' ');
      if (scheme !== 'Bearer' || token === undefined || token.length === 0) {
        throw unauthorized();
      }
      try {
        const payload = await operatorJwt.verify(token);
        if (payload === false) {
          throw unauthorized('Bearer token is invalid or expired');
        }
      } catch {
        throw unauthorized('Bearer token is invalid or expired');
      }
    })
    .onAfterHandle(({ set }: { set: HttpSet }) => {
      for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
        set.headers[name] = value;
      }
    });
}
