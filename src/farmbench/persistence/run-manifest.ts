/** Reads, validates, and writes versioned metadata manifests for persisted runs. */
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { canonicalHash } from '../core/canonical.ts';
import type { FarmState } from '../engine/state/types.ts';

export interface RunManifest {
  readonly runId: string;
  readonly stateHash: string;
  readonly catalogHash: string;
  readonly createdAt: string;
}

/** Writes a manifest with the current state hash. */
export async function writeRunManifest(
  runDirectory: string,
  runId: string,
  state: FarmState,
  catalogHash: string,
): Promise<void> {
  const manifest: RunManifest = {
    runId,
    stateHash: canonicalHash(state),
    catalogHash,
    createdAt: new Date().toISOString(),
  };
  await writeFile(
    join(runDirectory, 'manifest.json'),
    JSON.stringify(manifest, null, 2),
    'utf8',
  );
}

/** Verifies the manifest matches the current state. Returns false on tampering. */
export async function verifyRunManifest(
  runDirectory: string,
  expectedRunId: string,
  state: FarmState,
  catalogHash: string,
): Promise<boolean> {
  try {
    const raw = await readFile(join(runDirectory, 'manifest.json'), 'utf8');
    const manifest = JSON.parse(raw) as RunManifest;
    return (
      manifest.runId === expectedRunId &&
      manifest.stateHash === canonicalHash(state) &&
      manifest.catalogHash === catalogHash
    );
  } catch {
    return false;
  }
}
