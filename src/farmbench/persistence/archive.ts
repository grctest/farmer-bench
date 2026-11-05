import { readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { canonicalHash } from '../core/canonical.ts';

export interface ArchiveEntry {
  readonly path: string;
  readonly size: number;
  readonly hash: string;
}

export interface RunArchive {
  readonly runId: string;
  readonly entries: readonly ArchiveEntry[];
  readonly rootHash: string;
}

const ARCHIVE_FILENAME = 'archive.json';

/** Builds an archive manifest for a run directory. */
export async function buildRunArchive(
  runDirectory: string,
  runId: string,
): Promise<RunArchive> {
  const entries: ArchiveEntry[] = [];
  await walk(runDirectory, runDirectory, entries);
  entries.sort((left, right) =>
    left.path < right.path ? -1 : left.path > right.path ? 1 : 0,
  );
  const rootHash = canonicalHash({
    runId,
    entries: entries.map((entry) => ({
      path: entry.path,
      size: entry.size,
      hash: entry.hash,
    })),
  });
  return { runId, entries, rootHash };
}

async function walk(
  root: string,
  dir: string,
  entries: ArchiveEntry[],
): Promise<void> {
  const items = await readdir(dir, { withFileTypes: true });
  for (const item of items) {
    if (
      dir === root &&
      (item.name === ARCHIVE_FILENAME ||
        item.name === 'run.sqlite-wal' ||
        item.name === 'run.sqlite-shm')
    ) {
      continue;
    }
    const full = join(dir, item.name);
    if (item.isDirectory()) {
      await walk(root, full, entries);
    } else {
      const info = await stat(full);
      const bytes = await Bun.file(full).arrayBuffer();
      const hash = canonicalHash(Array.from(new Uint8Array(bytes)));
      entries.push({
        path: full.slice(root.length + 1),
        size: info.size,
        hash,
      });
    }
  }
}

/** Writes a checksum manifest for a finalized run directory. */
export async function writeRunArchiveManifest(
  runDirectory: string,
  runId: string,
): Promise<RunArchive> {
  const archive = await buildRunArchive(runDirectory, runId);
  await writeFile(
    join(runDirectory, ARCHIVE_FILENAME),
    JSON.stringify(archive, null, 2),
    'utf8',
  );
  return archive;
}

/** Verifies the saved archive manifest and every recorded file. */
export async function verifyRunArchiveManifest(
  runDirectory: string,
  expectedRunId: string,
): Promise<boolean> {
  let raw: string;
  try {
    raw = await readFile(join(runDirectory, ARCHIVE_FILENAME), 'utf8');
  } catch (error) {
    if (isErrnoException(error) && error.code === 'ENOENT') return false;
    throw error;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    if (error instanceof SyntaxError) return false;
    throw error;
  }
  if (!isRunArchive(parsed) || parsed.runId !== expectedRunId) return false;
  return verifyRunArchive(runDirectory, parsed);
}

/** Verifies an archive manifest against the directory. */
export async function verifyRunArchive(
  runDirectory: string,
  archive: RunArchive,
): Promise<boolean> {
  const rebuilt = await buildRunArchive(runDirectory, archive.runId);
  return canonicalHash(rebuilt) === canonicalHash(archive);
}

function isRunArchive(value: unknown): value is RunArchive {
  if (typeof value !== 'object' || value === null) return false;
  const archive = value as Partial<RunArchive>;
  return (
    typeof archive.runId === 'string' &&
    typeof archive.rootHash === 'string' &&
    Array.isArray(archive.entries) &&
    archive.entries.every(
      (entry) =>
        typeof entry === 'object' &&
        entry !== null &&
        typeof entry.path === 'string' &&
        Number.isSafeInteger(entry.size) &&
        entry.size >= 0 &&
        typeof entry.hash === 'string',
    )
  );
}

function isErrnoException(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && 'code' in error;
}
