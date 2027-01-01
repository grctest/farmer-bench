/**
 * Durable record of consumed one-time operator exchange JWT ids.
 *
 * The exchange token is a bearer JWT with a `jti` (see `auth/token.ts`). It is
 * single-use: the first `POST /api/auth/session` that presents it records the
 * id and every later request presenting the same id is refused. Keeping that
 * record only in a process-local `Map` makes a used token replayable after a
 * restart or from a second dashboard instance pointed at the same data dir,
 * so the ledger lives on disk next to the other durable operator state.
 *
 * Entries are `jti -> expiry (unix seconds)`. They are pruned at the token's
 * own expiry, which is the same TTL the JWT verifier enforces. A corrupt or
 * unreadable ledger fails closed: a token is treated as already consumed
 * rather than granting a session whose single-use guarantee cannot be proven.
 */
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';

// @lat: [[operator-dashboard#Operator dashboard#Server composition#Operator sessions]]
export const CONSUMED_TOKENS_FILE = 'operator-consumed-tokens.json';

/** Generous disk guard; the real bound is each token's own expiry. */
const MAX_ENTRIES = 20_000;

export interface ConsumedTokenStoreOptions {
  /** Injectable clock, in unix seconds (tests only). */
  readonly now?: () => number;
}

function ledgerPath(dataDir: string): string {
  return join(dataDir, CONSUMED_TOKENS_FILE);
}

/** Directory holding the per-id claim files. */
function claimsDir(ledger: string): string {
  return join(dirname(ledger), `${CONSUMED_TOKENS_FILE}.claims`);
}

/** Per-id claim file: O_EXCL creation serialises writers across processes. */
function claimPath(ledger: string, tokenId: string): string {
  return join(claimsDir(ledger), `${encodeURIComponent(tokenId)}.claim`);
}

function asEntries(value: unknown): Map<string, number> {
  const out = new Map<string, number>();
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return out;
  }
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (
      key.length === 0 ||
      typeof entry !== 'number' ||
      !Number.isFinite(entry)
    ) {
      continue;
    }
    out.set(key, entry);
  }
  return out;
}

export class ConsumedTokenStore {
  private readonly path: string;
  private readonly now: () => number;
  private entries: Map<string, number> = new Map();
  private failed = false;

  constructor(dataDir: string, options: ConsumedTokenStoreOptions = {}) {
    this.path = ledgerPath(dataDir);
    this.now = options.now ?? (() => Math.floor(Date.now() / 1_000));
    this.reload();
  }

  /**
   * True when `tokenId` has already been consumed (or the ledger is unusable).
   * Callers deny the request on true, so a broken ledger cannot grant access.
   */
  has(tokenId: string): boolean {
    if (this.failed) return true;
    if (tokenId.length === 0) return true;
    this.reload();
    if (this.failed) return true;
    this.prune();
    // A claim created by another process is visible before its ledger write.
    return (
      this.entries.has(tokenId) || existsSync(claimPath(this.path, tokenId))
    );
  }

  /**
   * Records `tokenId` as consumed. Rejects (returns false) when it was already
   * consumed, including by another process that wrote the ledger first.
   */
  consume(tokenId: string, expiresAtSeconds: number): boolean {
    if (this.failed || tokenId.length === 0) return false;
    this.reload();
    if (this.failed) return false;
    this.prune();
    if (this.entries.has(tokenId)) return false;
    const claim = claimPath(this.path, tokenId);
    mkdirSync(dirname(claim), { recursive: true });
    let handle: number;
    try {
      // Exclusive create is the cross-process compare-and-swap: only one
      // instance can claim a given jti, even with a shared data dir.
      handle = openSync(claim, 'wx');
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === 'EEXIST') {
        this.reload();
        return false;
      }
      this.failed = true;
      return false;
    }
    try {
      writeFileSync(handle, JSON.stringify({ expiresAtSeconds }));
    } finally {
      closeSync(handle);
    }
    this.entries.set(tokenId, expiresAtSeconds);
    this.persist();
    return true;
  }

  /** Drops entries at or past their token expiry, persisting the new state. */
  prune(): void {
    if (this.failed) return;
    const now = this.now();
    let removed = false;
    for (const [tokenId, expiresAt] of this.entries) {
      if (expiresAt <= now) {
        this.entries.delete(tokenId);
        removed = true;
      }
    }
    if (this.entries.size > MAX_ENTRIES) {
      // Keep the entries that expire soonest: dropping the longest-lived ones
      // would extend the replay window for the tokens least able to tolerate it.
      const surplus = [...this.entries.entries()]
        .sort((left, right) => left[1] - right[1])
        .slice(0, this.entries.size - MAX_ENTRIES);
      for (const [tokenId] of surplus) this.entries.delete(tokenId);
      removed = true;
    }
    if (removed) this.persist();
    this.sweepClaims(now);
  }

  /**
   * Removes per-id claim files once their token has expired. The claim file
   * carries the same expiry as the ledger entry, so an orphaned claim (for
   * example from a process that crashed before persisting the ledger) is also
   * collected. Live claims are never touched, keeping the single-use guard
   * intact; an unreadable claim is left in place and revisited on the next
   * sweep.
   */
  private sweepClaims(now: number): void {
    const dir = claimsDir(this.path);
    let names: string[];
    try {
      names = readdirSync(dir);
    } catch {
      return;
    }
    for (const name of names) {
      if (!name.endsWith('.claim')) continue;
      const file = join(dir, name);
      try {
        const raw = readFileSync(file, 'utf8');
        const parsed: unknown = JSON.parse(raw);
        const expiresAt =
          typeof parsed === 'object' && parsed !== null
            ? (parsed as Record<string, unknown>)['expiresAtSeconds']
            : undefined;
        if (typeof expiresAt !== 'number' || !Number.isFinite(expiresAt)) {
          continue;
        }
        if (expiresAt <= now) unlinkSync(file);
      } catch {
        // Leave an unreadable or racing claim file for the next sweep.
      }
    }
  }

  /** Number of live consumed ids after pruning. */
  size(): number {
    if (this.failed) return 0;
    this.reload();
    if (this.failed) return 0;
    this.prune();
    return this.entries.size;
  }

  private reload(): void {
    let raw: string;
    try {
      raw = readFileSync(this.path, 'utf8');
    } catch (error) {
      // A missing ledger is a fresh install; anything else is untrustworthy.
      const code = (error as { code?: string }).code;
      if (code === 'ENOENT') {
        this.entries = new Map();
        this.failed = false;
      } else {
        this.failed = true;
      }
      return;
    }
    try {
      const parsed: unknown = JSON.parse(raw);
      const stored =
        typeof parsed === 'object' && parsed !== null
          ? (parsed as Record<string, unknown>)['consumed']
          : undefined;
      this.entries = asEntries(stored);
      this.failed = false;
    } catch {
      this.failed = true;
    }
  }

  private persist(): void {
    const temp = `${this.path}.${process.pid}.tmp`;
    const payload = `${JSON.stringify(
      { schemaVersion: 1, consumed: Object.fromEntries(this.entries) },
      null,
      2,
    )}\n`;
    try {
      mkdirSync(dirname(this.path), { recursive: true });
      writeFileSync(temp, payload);
      renameSync(temp, this.path);
    } catch {
      this.failed = true;
      throw new Error('Could not record one-time token consumption');
    }
  }
}
