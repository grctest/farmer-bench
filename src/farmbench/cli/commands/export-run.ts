/** Exports a saved run to a portable archive file. */
import { exportRunBundle } from '../../persistence/archive.ts';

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
