/** Creates and resolves managed run directories and their filesystem artifacts. */
import { randomUUID } from 'node:crypto';
import {
  type FileHandle,
  mkdir,
  open,
  readFile,
  unlink,
} from 'node:fs/promises';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';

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

/** Acquires an exclusive writer lock and returns its explicit release operation. */
export async function acquireRunLock(runDirectory: string): Promise<RunLock> {
  const lockPath = join(runDirectory, 'run.lock');
  const token = randomUUID();
  const contents = JSON.stringify({
    pid: process.pid,
    acquiredAt: new Date().toISOString(),
    token,
  });

  let file: FileHandle;
  try {
    file = await open(lockPath, 'wx', 0o600);
  } catch (error) {
    if (isErrnoException(error) && error.code === 'EEXIST') {
      throw new Error(`Run is already locked: ${runDirectory}`, {
        cause: error,
      });
    }
    throw error;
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
      const currentContents = await readFile(lockPath, 'utf8');
      if (currentContents !== contents) {
        throw new Error(`Run lock ownership changed: ${lockPath}`);
      }
      if (!closed) {
        await file.close();
        closed = true;
      }
      await unlink(lockPath);
      released = true;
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
