/** Append-only season attempt progress for crash recovery and operator audit. */
import { access, mkdir, open, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { SetOptional } from 'type-fest';
import { attemptContentHash, seasonManifestPath } from './manifests.ts';
import type { AttemptManifest } from './orchestration.ts';

/** Terminal/non-terminal states recorded for one season attempt. */
export type SeasonProgressStatus =
  | 'started'
  | 'completed'
  | 'failed'
  | 'interrupted';

/** One durable progress record. Terminal records may carry the full manifest. */
export interface SeasonProgressEvent {
  readonly schemaVersion: 1;
  readonly seasonId: string;
  readonly runId: string;
  readonly status: SeasonProgressStatus;
  readonly at: string;
  readonly provider?: string;
  readonly modelKey?: string;
  readonly failureClass?: string | null;
  readonly archivePath?: string;
  readonly message?: string;
  readonly manifest?: AttemptManifest;
}

/** Path of the append-only progress journal for a season. */
export function seasonProgressPath(dataDir: string, seasonId: string): string {
  return join(dirname(seasonManifestPath(dataDir, seasonId)), 'progress.jsonl');
}

// @lat: [[season-workflows#Season workflows#Progress and resume]]
/** Appends one JSONL progress record with a durable sync. */
export async function appendSeasonProgress(
  dataDir: string,
  event: SetOptional<SeasonProgressEvent, 'schemaVersion' | 'at'>,
): Promise<void> {
  const path = seasonProgressPath(dataDir, event.seasonId);
  await mkdir(dirname(path), { recursive: true });
  const record: SeasonProgressEvent = {
    schemaVersion: 1,
    ...event,
    at: event.at ?? new Date().toISOString(),
  };
  const handle = await open(path, 'a', 0o600);
  try {
    await handle.writeFile(`${JSON.stringify(record)}\n`, 'utf8');
    await handle.sync();
  } finally {
    await handle.close();
  }
}

/** Reads and shape-checks the progress journal, ignoring blank lines. */
export async function readSeasonProgress(
  dataDir: string,
  seasonId: string,
): Promise<SeasonProgressEvent[]> {
  const path = seasonProgressPath(dataDir, seasonId);
  let raw: string;
  try {
    raw = await readFile(path, 'utf8');
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return [];
    }
    throw error;
  }
  const events: SeasonProgressEvent[] = [];
  for (const [index, line] of raw.split('\n').entries()) {
    if (line.trim().length === 0) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(line);
    } catch (cause) {
      throw new SyntaxError(
        `Invalid season progress JSON at line ${index + 1}`,
        {
          cause,
        },
      );
    }
    if (!isSeasonProgressEvent(parsed) || parsed.seasonId !== seasonId) {
      throw new TypeError(
        `Invalid season progress record at line ${index + 1}`,
      );
    }
    events.push(parsed);
  }
  return events;
}

/** Loads terminal manifests from a progress journal for `--resume`.
 *
 * Only complete/failed entries with a valid content-hashed manifest are
 * reusable. Invalid or unsealed records fail closed so a resume cannot silently
 * publish different evidence from the original attempt.
 */
export async function readResumableManifests(
  dataDir: string,
  seasonId: string,
  options?: { requireSealed?: boolean },
): Promise<Map<string, AttemptManifest>> {
  const requireSealed = options?.requireSealed === true;
  const events = await readSeasonProgress(dataDir, seasonId);
  const manifests = new Map<string, AttemptManifest>();
  const terminalHashes = new Map<string, string>();
  for (const event of events) {
    if (
      (event.status !== 'completed' && event.status !== 'failed') ||
      event.manifest === undefined
    ) {
      continue;
    }
    const manifest = event.manifest;
    if (manifest.runId !== event.runId) {
      throw new TypeError(
        `Season progress manifest run id does not match its event for ${event.runId}`,
      );
    }
    if (manifest.seasonId !== seasonId) {
      throw new TypeError(
        `Season progress manifest for ${event.runId} belongs to another season`,
      );
    }
    const contentHash = manifest.contentHash;
    if (typeof contentHash !== 'string' || contentHash.length === 0) {
      throw new TypeError(`Missing content hash for ${event.runId}`);
    }
    if (attemptContentHash(manifest) !== contentHash) {
      throw new TypeError(
        `Invalid season progress manifest for ${event.runId}`,
      );
    }
    const seenHash = terminalHashes.get(event.runId);
    if (seenHash !== undefined && seenHash !== contentHash) {
      throw new TypeError(
        `Conflicting duplicate terminal progress record for ${event.runId}`,
      );
    }
    terminalHashes.set(event.runId, contentHash);
    if (requireSealed) {
      const archivePath = manifest.archivePath;
      if (typeof archivePath !== 'string' || archivePath.length === 0) {
        throw new TypeError(`Resumable archive is missing for ${event.runId}`);
      }
      try {
        await access(archivePath);
      } catch (cause) {
        throw new TypeError(
          `Resumable archive is missing for ${event.runId}: ${archivePath}`,
          { cause },
        );
      }
    } else if (manifest.archivePath !== undefined) {
      try {
        await access(manifest.archivePath);
      } catch (cause) {
        throw new TypeError(
          `Resumable archive is missing for ${event.runId}: ${manifest.archivePath}`,
          { cause },
        );
      }
    }
    manifests.set(event.runId, manifest);
  }
  return manifests;
}

function isSeasonProgressEvent(value: unknown): value is SeasonProgressEvent {
  if (value === null || typeof value !== 'object') return false;
  const record = value as Partial<SeasonProgressEvent>;
  return (
    record.schemaVersion === 1 &&
    typeof record.seasonId === 'string' &&
    typeof record.runId === 'string' &&
    typeof record.status === 'string' &&
    ['started', 'completed', 'failed', 'interrupted'].includes(record.status) &&
    typeof record.at === 'string'
  );
}
