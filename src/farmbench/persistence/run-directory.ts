/** Creates and resolves managed run directories and their filesystem artifacts. */
import { randomUUID } from 'node:crypto';
import {
  type FileHandle,
  link,
  mkdir,
  open,
  readFile,
  rm,
  unlink,
} from 'node:fs/promises';
import { hostname } from 'node:os';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { match } from 'ts-pattern';
import type { UnknownRecord } from 'type-fest';

// @lat: [[persistence-formats#Persistence formats#Run directories and locks]]
/** Structured run identity exchanged between run directory callers. */
export interface RunIdentity {
  readonly provider: string;
  readonly modelKey: string;
  readonly runId: string;
}

/** Structured run lock exchanged between run directory callers. */
export interface RunLock {
  readonly path: string;
  release(): Promise<void>;
}

/** Returns the root for score-card and leaderboard output. */
export function resultsDirectoryPath(dataDir: string): string {
  if (!isAbsolute(dataDir)) {
    throw new RangeError('run data directory must be an absolute path');
  }
  return resolve(dataDir, 'results');
}

/** Builds an identity-specific path while encoding all provider-controlled segments. */
export function runDirectoryPath(
  dataDir: string,
  identity: RunIdentity,
): string {
  if (!isAbsolute(dataDir)) {
    throw new RangeError('run data directory must be an absolute path');
  }

  const runsRoot = resolve(dataDir, 'runs');
  const runDirectory = resolve(
    runsRoot,
    safeSegment(identity.provider),
    safeSegment(identity.modelKey),
    safeSegment(identity.runId),
  );
  const pathFromRoot = relative(runsRoot, runDirectory);
  if (
    pathFromRoot.length === 0 ||
    pathFromRoot === '..' ||
    pathFromRoot.startsWith(`..${sep}`) ||
    isAbsolute(pathFromRoot)
  ) {
    throw new RangeError('run identity resolves outside the data directory');
  }
  return runDirectory;
}

/** Builds an identity-specific path for an append-only per-run score card. */
export function runResultFilePath(
  dataDir: string,
  identity: RunIdentity,
): string {
  const resultsRoot = resultsDirectoryPath(dataDir);
  const resultPath = resolve(
    resultsRoot,
    safeSegment(identity.provider),
    safeSegment(identity.modelKey),
    `${safeSegment(identity.runId)}.json`,
  );
  const pathFromRoot = relative(resultsRoot, resultPath);
  if (
    pathFromRoot.length === 0 ||
    pathFromRoot === '..' ||
    pathFromRoot.startsWith(`..${sep}`) ||
    isAbsolute(pathFromRoot)
  ) {
    throw new RangeError(
      'run result identity resolves outside the data directory',
    );
  }
  return resultPath;
}

/** Creates or reopens a run directory without replacing data already in it. */
export async function createRunDirectory(
  dataDir: string,
  identity: RunIdentity,
): Promise<string> {
  const directory = runDirectoryPath(dataDir, identity);
  await mkdir(directory, { recursive: true });
  return directory;
}

/** Structured lock record persisted alongside a run. */
export interface RunLockRecord {
  readonly pid: number;
  readonly acquiredAt: string;
  readonly token: string;
  readonly hostname?: string;
}

/** Parses a lock file, returning null when it is malformed. */
function parseLockRecord(raw: string): RunLockRecord | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null) return null;
  const record = parsed as UnknownRecord;
  if (
    typeof record['pid'] !== 'number' ||
    !Number.isSafeInteger(record['pid']) ||
    record['pid'] <= 0 ||
    typeof record['acquiredAt'] !== 'string' ||
    typeof record['token'] !== 'string'
  ) {
    return null;
  }
  return {
    pid: record['pid'],
    acquiredAt: record['acquiredAt'],
    token: record['token'],
    ...(typeof record['hostname'] === 'string'
      ? { hostname: record['hostname'] }
      : {}),
  };
}

/** True when a PID is provably dead on this host. */
function isProvablyDead(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return false;
  } catch (error) {
    return isErrnoException(error) && error.code === 'ESRCH';
  }
}

export function legacyLockReclaimDecision(
  lock: RunLockRecord,
  now: number,
): { readonly reclaimable: boolean; readonly reason: string } {
  const acquiredAtMs = Date.parse(lock.acquiredAt);
  const ageMs =
    Number.isFinite(acquiredAtMs) && Number.isFinite(now)
      ? Math.max(0, now - acquiredAtMs)
      : Number.NaN;
  const age = Number.isFinite(ageMs) ? `${ageMs}ms` : 'unknown';
  const hostState:
    | { readonly kind: 'hostless' }
    | { readonly kind: 'local' }
    | { readonly kind: 'foreign'; readonly host: string } =
    lock.hostname === undefined
      ? { kind: 'hostless' }
      : lock.hostname === hostname()
        ? { kind: 'local' }
        : { kind: 'foreign', host: lock.hostname };
  return match(hostState)
    .with({ kind: 'hostless' }, () => ({
      reclaimable: false,
      reason: `legacy lock has no hostname; pid ${lock.pid} acquired at ${lock.acquiredAt} (age ${age}) cannot be proven dead and requires explicit operator verification`,
    }))
    .with({ kind: 'foreign' }, ({ host }) => ({
      reclaimable: false,
      reason: `lock records host ${host}, not this host; remote liveness cannot be proven`,
    }))
    .with({ kind: 'local' }, () =>
      isProvablyDead(lock.pid)
        ? {
            reclaimable: true,
            reason: `lock records this host and pid ${lock.pid} acquired at ${lock.acquiredAt} (age ${age}) is provably dead`,
          }
        : {
            reclaimable: false,
            reason: `lock records this host and pid ${lock.pid} acquired at ${lock.acquiredAt} (age ${age}) is still alive`,
          },
    )
    .exhaustive();
}

export function formatLockReclaimEvidence(
  lock: RunLockRecord,
  decision: { readonly reclaimable: boolean; readonly reason: string },
): string {
  const operatorDiagnostic = 'describeLegacyLockRecovery';
  return [
    `hostname=${lock.hostname ?? 'absent'}`,
    `pid=${lock.pid}`,
    `acquiredAt=${lock.acquiredAt}`,
    `token=${lock.token}`,
    `reclaimable=${decision.reclaimable}`,
    `reason=${decision.reason}`,
    `operatorDiagnostic=${operatorDiagnostic}`,
    'automaticReclaim=never',
  ].join(' ');
}

/**
 * Reclaims a lock only when it is provably stale: same host (recorded by this
 * code path) and the owning PID no longer exists. Legacy locks without a host
 * are never reclaimed automatically — an operator can force-unlock instead.
 * The compare-and-unlink is made atomic with a hard-link claim on the exact
 * inode, so the lock cannot be swapped for a live one between check and removal.
 */
async function reclaimStaleLock(lockPath: string): Promise<boolean> {
  let raw: string;
  try {
    raw = await readFile(lockPath, 'utf8');
  } catch (error) {
    if (isErrnoException(error) && error.code === 'ENOENT') return true;
    throw error;
  }
  const record = parseLockRecord(raw);
  if (record === null || record.hostname !== hostname()) return false;
  if (!isProvablyDead(record.pid)) return false;

  // Claim the inode atomically; a replacement lock is a different inode.
  const claimPath = `${lockPath}.${randomUUID()}.claim`;
  try {
    await link(lockPath, claimPath);
  } catch (error) {
    if (isErrnoException(error) && error.code === 'ENOENT') return true;
    throw error;
  }
  try {
    const claimed = await readFile(claimPath, 'utf8');
    if (claimed !== raw) return false;
    try {
      await unlink(lockPath);
    } catch (error) {
      if (isErrnoException(error) && error.code === 'ENOENT') return true;
      throw error;
    }
    return true;
  } finally {
    await rm(claimPath, { force: true });
  }
}

/** Operator escape hatch: removes a lock regardless of liveness. */
export async function forceReleaseRunLock(runDirectory: string): Promise<void> {
  try {
    await unlink(join(runDirectory, 'run.lock'));
  } catch (error) {
    if (!isErrnoException(error) || error.code !== 'ENOENT') throw error;
  }
}

/** Acquires an exclusive writer lock and returns its explicit release operation. */
export async function acquireRunLock(runDirectory: string): Promise<RunLock> {
  const lockPath = join(runDirectory, 'run.lock');
  const token = randomUUID();
  const contents = JSON.stringify({
    pid: process.pid,
    acquiredAt: new Date().toISOString(),
    token,
    hostname: hostname(),
  } satisfies RunLockRecord);

  let file: FileHandle | undefined;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      file = await open(lockPath, 'wx', 0o600);
      break;
    } catch (error) {
      if (!isErrnoException(error) || error.code !== 'EEXIST') throw error;
      if (attempt === 0 && (await reclaimStaleLock(lockPath))) continue;
      throw new Error(
        `Run is already locked: ${runDirectory} (operator escape hatch: force release the malformed/stale lock)`,
        { cause: error },
      );
    }
  }
  if (file === undefined) {
    throw new Error(`Run is already locked: ${runDirectory}`);
  }

  try {
    await file.writeFile(contents, 'utf8');
    await file.sync();
  } catch (error) {
    const cleanupErrors: unknown[] = [];
    try {
      await file.close();
    } catch (cleanupError) {
      cleanupErrors.push(cleanupError);
    }
    try {
      await unlink(lockPath);
    } catch (cleanupError) {
      cleanupErrors.push(cleanupError);
    }
    if (cleanupErrors.length > 0) {
      throw new AggregateError(
        [error, ...cleanupErrors],
        `Could not initialize or clean up run lock: ${lockPath}`,
      );
    }
    throw error;
  }

  let closed = false;
  let released = false;
  return {
    path: lockPath,
    /** Releases the directory lock and removes its lock file. */
    async release() {
      if (released) {
        return;
      }
      try {
        const currentContents = await readFile(lockPath, 'utf8');
        if (currentContents !== contents) {
          throw new Error(`Run lock ownership changed: ${lockPath}`);
        }
        await unlink(lockPath);
        released = true;
      } finally {
        // Always close the handle, even when ownership changed or the lock
        // file vanished: leaking a file descriptor is never acceptable.
        if (!closed) {
          await file.close();
          closed = true;
        }
      }
    },
  };
}

/** Encodes an external identity as a bounded, single filesystem path segment. */
function safeSegment(value: string): string {
  if (value.length === 0) {
    throw new RangeError('run identity segments must not be empty');
  }
  let encoded: string;
  try {
    encoded = encodeURIComponent(value);
  } catch (cause) {
    throw new RangeError('run identity segments must contain valid Unicode', {
      cause,
    });
  }
  const segment = `~${encoded}`;
  if (segment.length > 180) {
    throw new RangeError(
      'encoded run identity segments must not exceed 180 characters',
    );
  }
  return segment;
}

/** Recognizes Node-style filesystem errors so lock conflicts can be reported clearly. */
function isErrnoException(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && 'code' in error;
}
