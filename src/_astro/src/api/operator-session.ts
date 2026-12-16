// @lat: [[operator-dashboard#Operator dashboard#Server composition#Operator sessions]]
/** One-time exchange of the URL token for an HttpOnly operator cookie. */

const MAX_KEEPALIVE_MS = 6 * 60 * 60 * 1_000;

export type OperatorFetch = (
  input: string,
  init?: RequestInit,
) => Promise<Response>;

export interface OperatorLocation {
  readonly hash: string;
  readonly pathname: string;
  readonly search: string;
}

export interface OperatorSessionDependencies {
  readonly fetch: OperatorFetch;
  readonly location: OperatorLocation;
  readonly replaceUrl: (url: string) => void;
  readonly setInterval?: (handler: () => void, ms: number) => unknown;
  readonly clearInterval?: (handle: unknown) => void;
}

/** Raised when the printed token cannot be exchanged for a session. */
export class OperatorSessionError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'OperatorSessionError';
    this.status = status;
  }
}

/** Extracts a token from a URL fragment without exposing other parameters. */
export function fragmentToken(hash: string): string | undefined {
  if (hash.length === 0) return undefined;
  const token = new URLSearchParams(hash.replace(/^#/, '')).get('token');
  return token !== null && token.length > 0 ? token : undefined;
}

/**
 * Captures the fragment token once, exchanges it for a cookie, and keeps the
 * server-side session alive while the tab stays open.
 *
 * The token never reaches storage: it lives in this closure only until the
 * exchange settles.
 */
export function createOperatorSession(deps: OperatorSessionDependencies): {
  ensure(): Promise<void>;
  end(): Promise<void>;
} {
  let pending: Promise<void> | undefined;
  let keepalive: unknown;
  const schedule =
    deps.setInterval ??
    ((handler: () => void, ms: number) => globalThis.setInterval(handler, ms));
  const cancel =
    deps.clearInterval ??
    ((handle: unknown) =>
      globalThis.clearInterval(handle as ReturnType<typeof setInterval>));

  const exchange = async (): Promise<void> => {
    const token = fragmentToken(deps.location.hash);
    if (token === undefined) return;
    deps.replaceUrl(deps.location.pathname + deps.location.search);
    const response = await deps.fetch('/api/auth/session', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      credentials: 'same-origin',
    });
    if (!response.ok) {
      throw new OperatorSessionError(
        `Operator token exchange failed (${response.status})`,
        response.status,
      );
    }
    const envelope = (await response.json()) as {
      data?: { idleTimeoutSeconds?: unknown };
    };
    const idle = envelope.data?.idleTimeoutSeconds;
    if (typeof idle === 'number' && Number.isFinite(idle) && idle > 0) {
      const intervalMs = Math.min((idle * 1_000) / 3, MAX_KEEPALIVE_MS);
      if (intervalMs >= 1_000) {
        keepalive = schedule(() => {
          void deps
            .fetch('/api/auth/session', { credentials: 'same-origin' })
            .catch(() => undefined);
        }, intervalMs);
      }
    }
  };

  return {
    ensure(): Promise<void> {
      pending ??= exchange().catch((error: unknown) => {
        pending = undefined;
        throw error;
      });
      return pending;
    },
    async end(): Promise<void> {
      if (keepalive !== undefined) {
        cancel(keepalive);
        keepalive = undefined;
      }
      pending = undefined;
      await deps.fetch('/api/auth/session', {
        method: 'DELETE',
        credentials: 'same-origin',
      });
    },
  };
}
