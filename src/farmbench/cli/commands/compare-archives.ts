/** Compares two portable run bundles by their verified archive manifests. */
import { verifyRunBundle } from '../../persistence/archive.ts';
import { compareRunArchives } from '../../validity/bundles.ts';

// @lat: [[cli-and-operations#CLI and operations#Archive and verification commands]]
/** Compares two portable run bundles by their verified archive manifests. */
export async function runCompareArchivesCommand(
  officialBundlePath: string,
  candidateBundlePath: string,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  try {
    const official = await verifyRunBundle(officialBundlePath);
    const candidate = await verifyRunBundle(candidateBundlePath);
    const comparison = compareRunArchives(official, candidate);
    writeOutput(
      JSON.stringify(
        {
          kind: 'compare_archives',
          ok: comparison.identical,
          ...comparison,
        },
        null,
        2,
      ),
    );
    return comparison.identical ? 0 : 1;
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Archive comparison failed.',
    );
    return 1;
  }
}
