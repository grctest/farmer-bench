import { readdir, stat } from 'node:fs/promises';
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

/** Builds an archive manifest for a run directory. */
export async function buildRunArchive(
  runDirectory: string,
  runId: string,
): Promise<RunArchive> {
  const entries: ArchiveEntry[] = [];
  await walk(runDirectory, runDirectory, entries);
  const rootHash = canonicalHash(
    entries.map((e) => ({ path: e.path, hash: e.hash })),
  );
  return { runId, entries, rootHash };
}

async function walk(
  root: string,
  dir: string,
  entries: ArchiveEntry[],
): Promise<void> {
  const items = await readdir(dir, { withFileTypes: true });
  for (const item of items) {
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

/** Verifies an archive manifest against the directory. */
export async function verifyRunArchive(
  runDirectory: string,
  archive: RunArchive,
): Promise<boolean> {
  const rebuilt = await buildRunArchive(runDirectory, archive.runId);
  return rebuilt.rootHash === archive.rootHash;
}
