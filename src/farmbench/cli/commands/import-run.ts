/** Imports a portable run archive into the local run store. */
import { importRunBundle } from '../../persistence/archive.ts';
import { verificationFor } from './export-run.ts';

// @lat: [[cli-and-operations#CLI and operations#Archive and verification commands]]
/** Imports a portable run archive into the local run store. */
export async function runImportRun(
  bundlePath: string,
  destination: string,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  try {
    const archive = await importRunBundle(bundlePath, destination);
    writeOutput(
      JSON.stringify(
        {
          kind: 'import_run',
          runId: archive.runId,
          entries: archive.entries.length,
          rootHash: archive.rootHash,
          destination,
          verification: await verificationFor(destination, archive),
        },
        null,
        2,
      ),
    );
    return 0;
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Run bundle import failed.',
    );
    return 1;
  }
}
