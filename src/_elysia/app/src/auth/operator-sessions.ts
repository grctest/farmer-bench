/** In-memory, revocable operator sessions for the local dashboard. */
import { createHash, randomBytes } from 'node:crypto';

// @lat: [[operator-dashboard#Operator dashboard#Server composition#Operator sessions]]
/** Default sliding idle timeout: seven days of dashboard use. */
export const DEFAULT_OPERATOR_SESSION_IDLE_MS = 7 * 24 * 60 * 60 * 1_000;

const MAX_SESSION_ID_LENGTH = 128;
const DEFAULT_MAX_SESSIONS = 8;

export interface OperatorSessionStoreOptions {
  readonly idleTimeoutMs: number;
  /** Optional hard cap from creation; omitted for nonstop multi-day runs. */
  readonly absoluteTimeoutMs?: number;
  readonly maxSessions?: number;
  readonly now?: () => number;
}

export interface CreatedOperatorSession {
  readonly id: string;
  readonly expiresAt: number;
}

export interface TouchedOperatorSession {
  readonly createdAt: number;
  readonly lastSeenAt: number;
  readonly expiresAt: number;
}

interface StoredSession {
  createdAt: number;
  lastSeenAt: number;
}

function hashSessionId(id: string): string {
  return createHash('sha256').update(id).digest('base64url');
}

function usableSessionId(id: string): boolean {
  return (
    id.length > 0 &&
    id.length <= MAX_SESSION_ID_LENGTH &&
    /^[A-Za-z0-9_-]+$/.test(id)
  );
}

/**
 * Holds hashed session ids in memory with sliding expiry.
 *
 * Sessions intentionally do not survive a server restart: restarting the
 * dashboard already stops its jobs, and losing sessions makes revocation and
 * cleanup trivial.
 */
export class OperatorSessionStore {
  private readonly sessions = new Map<string, StoredSession>();
  private readonly idleTimeoutMs: number;
  private readonly absoluteTimeoutMs: number | undefined;
  private readonly maxSessions: number;
  private readonly now: () => number;

  constructor(options: OperatorSessionStoreOptions) {
    if (
      !Number.isSafeInteger(options.idleTimeoutMs) ||
      options.idleTimeoutMs <= 0
    ) {
      throw new RangeError('idleTimeoutMs must be a positive integer');
    }
    this.idleTimeoutMs = options.idleTimeoutMs;
    this.absoluteTimeoutMs = options.absoluteTimeoutMs;
    this.maxSessions = options.maxSessions ?? DEFAULT_MAX_SESSIONS;
    this.now = options.now ?? (() => Date.now());
  }

  /** Creates a session and returns the only copy of its plaintext id. */
  create(): CreatedOperatorSession {
    this.prune();
    while (this.sessions.size >= this.maxSessions) {
      const oldest = this.oldestKey();
      if (oldest === undefined) break;
      this.sessions.delete(oldest);
    }
    const id = randomBytes(32).toString('base64url');
    const at = this.now();
    const stored: StoredSession = { createdAt: at, lastSeenAt: at };
    this.sessions.set(hashSessionId(id), stored);
    return { id, expiresAt: this.expiryOf(stored) };
  }

  /** Slides a valid session forward; unknown or expired ids return undefined. */
  touch(id: string): TouchedOperatorSession | undefined {
    if (!usableSessionId(id)) return undefined;
    const key = hashSessionId(id);
    const stored = this.sessions.get(key);
    if (stored === undefined) return undefined;
    const at = this.now();
    if (at >= this.expiryOf(stored)) {
      this.sessions.delete(key);
      return undefined;
    }
    stored.lastSeenAt = at;
    return {
      createdAt: stored.createdAt,
      lastSeenAt: at,
      expiresAt: this.expiryOf(stored),
    };
  }

  /** Revokes one session; unknown ids are ignored. */
  delete(id: string): void {
    if (!usableSessionId(id)) return;
    this.sessions.delete(hashSessionId(id));
  }

  /** Number of live sessions after pruning. */
  size(): number {
    this.prune();
    return this.sessions.size;
  }

  /** Drops every session (server shutdown or tests). */
  clear(): void {
    this.sessions.clear();
  }

  private expiryOf(session: StoredSession): number {
    const idleExpiry = session.lastSeenAt + this.idleTimeoutMs;
    if (this.absoluteTimeoutMs === undefined) return idleExpiry;
    return Math.min(idleExpiry, session.createdAt + this.absoluteTimeoutMs);
  }

  private prune(): void {
    const at = this.now();
    for (const [key, session] of this.sessions) {
      if (at >= this.expiryOf(session)) this.sessions.delete(key);
    }
  }

  private oldestKey(): string | undefined {
    let oldestKey: string | undefined;
    let oldestSeen = Number.POSITIVE_INFINITY;
    for (const [key, session] of this.sessions) {
      if (session.lastSeenAt < oldestSeen) {
        oldestSeen = session.lastSeenAt;
        oldestKey = key;
      }
    }
    return oldestKey;
  }
}
