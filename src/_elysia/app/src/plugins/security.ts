import { createHash, randomUUID } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { jwt } from '@elysia/jwt';
import { Elysia } from 'elysia';
import {
  clearedOperatorCookie,
  OPERATOR_COOKIE,
  parseCookieHeader,
} from '../auth/cookies.ts';
import type { ConsumedTokenStore } from '../auth/consumed-tokens.ts';
import type { OperatorSessionStore } from '../auth/operator-sessions.ts';
import { forbidden, unauthorized } from '../errors.ts';
import type { AuthContext, HttpSet, RequestContext } from '../http.ts';

// @lat: [[operator-dashboard#Operator dashboard#Server composition#Security and static serving]]
export interface SecurityOptions {
  readonly host: string;
  readonly port: number;
  readonly tokenSecret?: string;
  readonly dev: boolean;
  readonly sessions?: OperatorSessionStore;
  /**
   * Durable single-use ledger for exchange JWT ids. When omitted, a
   * process-local map is used (kept for callers without a data dir).
   */
  readonly consumedTokens?: ConsumedTokenStore;
  readonly secureCookies?: boolean;
  readonly headers?: Readonly<Record<string, string>>;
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

export interface InlineHashes {
  readonly scripts: readonly string[];
  readonly styles: readonly string[];
}

const JS_TYPES = new Set([
  'module',
  'text/javascript',
  'application/javascript',
]);

function hashOf(content: string): string {
  return `sha256-${createHash('sha256').update(content).digest('base64')}`;
}

function isExecutableScript(attrs: string): boolean {
  if (/\bsrc\s*=/.test(attrs)) return false;
  const type = /\btype\s*=\s*["']?([^"'\s>]+)/.exec(attrs)?.[1];
  return type === undefined || JS_TYPES.has(type);
}

/**
 * Hashes the inline scripts and styles of one HTML document so the strict CSP
 * can allow exactly those blocks. Astro emits its island runtime inline, so a
 * `script-src 'self'` policy without them blocks hydration entirely.
 */
export function inlineContentHashes(html: string): InlineHashes {
  const scripts: string[] = [];
  const styles: string[] = [];
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (match[2]?.trim() && isExecutableScript(match[1] ?? '')) {
      scripts.push(hashOf(match[2]));
    }
  }
  for (const match of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
    if (match[1]?.trim()) styles.push(hashOf(match[1]));
  }
  return { scripts: [...new Set(scripts)], styles: [...new Set(styles)] };
}

/** Every HTML file under the built web client, so all pages share one CSP. */
export async function inlineHashesForDist(directory: string): Promise<InlineHashes> {
  const entries = await readdir(directory, {
    recursive: true,
    withFileTypes: true,
  });
  const scripts = new Set<string>();
  const styles = new Set<string>();
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.html')) continue;
    const html = await readFile(join(entry.parentPath, entry.name), 'utf8');
    const hashes = inlineContentHashes(html);
    for (const hash of hashes.scripts) scripts.add(hash);
    for (const hash of hashes.styles) styles.add(hash);
  }
  return { scripts: [...scripts], styles: [...styles] };
}

/**
 * The security headers with the CSP extended by the inline hashes. Without
 * hashes (a fresh checkout before the web client is built) the base policy is
 * kept: pages still load, hydration is simply blocked until a build exists.
 */
export function securityHeaders(
  hashes?: InlineHashes,
): Readonly<Record<string, string>> {
  if (hashes === undefined) return SECURITY_HEADERS;
  const scripts = ['\'self\'', ...hashes.scripts.map((h) => `'${h}'`)].join(' ');
  const styles = ['\'self\'', ...hashes.styles.map((h) => `'${h}'`)].join(' ');
  return {
    ...SECURITY_HEADERS,
    'Content-Security-Policy': `default-src 'self'; script-src ${scripts}; style-src ${styles}; img-src 'self' data:; connect-src 'self'; font-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`,
  };
}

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
  if (options.dev && LOOPBACK_HOSTS.has(hostname)) return true;
  return port !== undefined && port === String(options.port);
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
  // Process-local fallback for callers that provide no data dir. The durable
  // store is preferred: a consumed id must stay consumed across a restart and
  // across instances sharing the data dir. Both ledgers share one interface so
  // the pruner and the public token format stay unchanged.
  const fallbackTokens = new Map<string, number>();
  const pruneFallback = (nowSeconds: number): void => {
    for (const [tokenId, expiresAt] of fallbackTokens) {
      if (expiresAt <= nowSeconds) fallbackTokens.delete(tokenId);
    }
  };
  const durable = options.consumedTokens;
  const consumedTokens = {
    has(tokenId: string): boolean {
      if (durable !== undefined) return durable.has(tokenId);
      pruneFallback(Math.floor(Date.now() / 1_000));
      return fallbackTokens.has(tokenId);
    },
    consume(tokenId: string, expiresAtSeconds: number): boolean {
      if (durable !== undefined) return durable.consume(tokenId, expiresAtSeconds);
      pruneFallback(Math.floor(Date.now() / 1_000));
      if (fallbackTokens.has(tokenId)) return false;
      fallbackTokens.set(tokenId, expiresAtSeconds);
      return true;
    },
  };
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
    .onBeforeHandle(
      { as: 'global' },
      async ({ request, operatorJwt, set }: AuthContext) => {
        if (options.tokenSecret === undefined) return;
        const url = new URL(request.url);
        if (isAuthorizedPath(url)) return;
        const header = request.headers.get('authorization') ?? '';
        if (header.length > 0) {
          const [scheme, token] = header.split(' ');
          if (
            scheme !== 'Bearer' ||
            token === undefined ||
            token.length === 0
          ) {
            throw unauthorized();
          }
          let payload: unknown;
          try {
            payload = await operatorJwt.verify(token);
          } catch {
            payload = false;
          }
          if (
            payload === false ||
            payload === null ||
            typeof payload !== 'object'
          ) {
            throw unauthorized('Bearer token is invalid or expired');
          }
          const claims = payload as Record<string, unknown>;
          const tokenId = claims['jti'];
          const expiresAt = claims['exp'];
          const nowSeconds = Math.floor(Date.now() / 1000);
          if (typeof tokenId !== 'string' || tokenId.length === 0) {
            throw unauthorized('Bearer token is invalid or expired');
          }
          if (consumedTokens.has(tokenId)) {
            throw unauthorized('Bearer token was already used');
          }
          if (
            request.method === 'POST' &&
            url.pathname === '/api/auth/session'
          ) {
            const expiresAtSeconds =
              typeof expiresAt === 'number' ? expiresAt : nowSeconds + 3_600;
            // Fail closed: if the id cannot be durably recorded, the exchange
            // is refused rather than granting a token we cannot track.
            if (!consumedTokens.consume(tokenId, expiresAtSeconds)) {
              throw unauthorized('Bearer token was already used');
            }
          }
          return;
        }
        const sessionId = parseCookieHeader(request.headers.get('cookie'))[
          OPERATOR_COOKIE
        ];
        if (
          sessionId !== undefined &&
          options.sessions?.touch(sessionId) !== undefined
        ) {
          return;
        }
        set.headers['set-cookie'] = clearedOperatorCookie(
          options.secureCookies === true,
        );
        throw unauthorized('Operator session is invalid or expired');
      },
    )
    .onAfterHandle({ as: 'global' }, ({ set }: { set: HttpSet }) => {
      for (const [name, value] of Object.entries(
        options.headers ?? SECURITY_HEADERS,
      )) {
        set.headers[name] = value;
      }
    });
}
