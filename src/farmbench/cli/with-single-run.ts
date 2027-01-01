/** Single-run store guard shared by every command that opens a run directory.
 *
 * Purpose: the open → list → exactly-one-run → close lifecycle in one place,
 * so a leak fix or an access-mode change is edited once. Read paths open
 * read-only (verifying must never create a database as a side effect).
 * Owner: cli/with-single-run.ts.
 */
import { isAbsolute, join, resolve } from 'node:path';
import type { RunStore, RunStoreReader } from '../persistence/run-store.ts';

// @lat: [[cli-commands#CLI commands#Single-run helper]]
/** Resolves the run database path, refusing to escape the run directory. */
export function resolveRunDbPath(dir: string): string {
  const root = isAbsolute(dir) ? dir : resolve(dir);
  return joinRunDb(root);
}

/** Joins the database file onto an already-resolved run directory. */
function joinRunDb(root: string): string {
  return join(root, 'run.sqlite');
}

/** Opens the single run in a directory, runs fn, and always closes the store.
 *
 * A missing database reports 'No run found.' like the historical writable
 * open did — but without creating an empty database as a read side effect.
 * Wrong-run-count failures throw SingleRunError for the caller to report.
 */
export async function withSingleRun<T>(
  dir: string,
  options: { readonly readonly: boolean },
  label: string,
  fn: (store: RunStore | RunStoreReader, runId: string) => Promise<T>,
): Promise<T> {
  const dbPath = resolveRunDbPath(dir);
  if (options.readonly && !(await Bun.file(dbPath).exists())) {
    throw new SingleRunError('No run found.');
  }
  // Dynamic import keeps bun:sqlite off the CLI startup path until a run
  // directory is actually opened.
  const { openRunStore } = await import('../persistence/run-store.ts');
  const store = options.readonly
    ? openRunStore(dbPath, { readonly: true })
    : openRunStore(dbPath);
  try {
    const runIds = store.listRunIds();
    if (runIds.length !== 1) {
      throw new SingleRunError(
        runIds.length === 0
          ? 'No run found.'
          : `${label} expects a directory containing exactly one run.`,
      );
    }
    const runId = runIds[0];
    if (runId === undefined) {
      throw new Error('run ID listing returned an invalid empty result');
    }
    return await fn(store, runId);
  } finally {
    store.close();
  }
}

/** Wrong-run-count guard failure; callers report the message and exit 1. */
export class SingleRunError extends Error {}
