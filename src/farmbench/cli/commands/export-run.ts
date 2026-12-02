/** Exports a saved run to a portable archive file. */
import { canonicalHash } from '../../core/canonical.ts';
import {
  exportRunBundle,
  type RunArchive,
  verifyRunArchive,
  verifyRunArchiveManifest,
} from '../../persistence/archive.ts';

export interface RunBundleVerification {
  readonly manifestVerified: boolean;
  readonly archiveVerified: boolean;
  readonly roundTripDigest: string;
}

export function roundTripDigestFor(archive: RunArchive): string {
  return canonicalHash({
    runId: archive.runId,
    entries: archive.entries.map((entry) => ({
      path: entry.path,
      size: entry.size,
      hash: entry.hash,
    })),
    rootHash: archive.rootHash,
  });
}

export async function verificationFor(
  directory: string,
  archive: RunArchive,
): Promise<RunBundleVerification> {
  const manifestVerified = await verifyRunArchiveManifest(
    directory,
    archive.runId,
  );
  const archiveVerified = await verifyRunArchive(directory, archive);
  return {
    manifestVerified,
    archiveVerified,
    roundTripDigest: roundTripDigestFor(archive),
  };
}

// @lat: [[cli-and-operations#CLI and operations#Archive and verification commands]]
/** Exports a saved run to a portable archive file. */
export async function runExportRun(
  dir: string,
  bundlePath: string,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  try {
    const archive = await exportRunBundle(dir, bundlePath);
    writeOutput(
      JSON.stringify(
        {
          kind: 'export_run',
          runId: archive.runId,
          entries: archive.entries.length,
          rootHash: archive.rootHash,
          bundlePath,
          verification: await verificationFor(dir, archive),
        },
        null,
        2,
      ),
    );
    return 0;
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Run bundle export failed.',
    );
    return 1;
  }
}
