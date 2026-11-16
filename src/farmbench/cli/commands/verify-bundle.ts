/** Verifies a portable run bundle from saved checksums without extracting it. */
import { verifyRunBundle } from '../../persistence/archive.ts';

// @lat: [[cli-and-operations#CLI and operations#Archive and verification commands]]
/** Verifies a portable run bundle from saved checksums without extracting it. */
export async function runVerifyBundleCommand(
  bundlePath: string,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  try {
    const archive = await verifyRunBundle(bundlePath);
    writeOutput(
      JSON.stringify(
        {
          kind: 'verify_bundle',
          ok: true,
          runId: archive.runId,
          files: archive.entries.length,
          rootHash: archive.rootHash,
        },
        null,
        2,
      ),
    );
    return 0;
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Bundle verification failed.',
    );
    return 1;
  }
}
