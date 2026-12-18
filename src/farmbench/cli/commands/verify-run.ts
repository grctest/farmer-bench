/** Verifies a saved run by checking its manifest and archived data for consistency. */
import { assertStateInvariants } from '../../engine/state/invariants.ts';
import { verifyRunArchiveManifest } from '../../persistence/archive.ts';
import { verifyRunManifest } from '../../persistence/run-manifest.ts';
import { SingleRunError, withSingleRun } from '../with-single-run.ts';

// @lat: [[cli-and-operations#CLI and operations#Archive and verification commands]]
/** Verifies a saved run by checking its manifest and archived data for consistency. */
export async function runVerifyRun(
  dir: string,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  try {
    const { loadCatalogBundle } = await import('../../catalog/loader.ts');
    const catalog = await loadCatalogBundle();
    return await withSingleRun(
      dir,
      { readonly: true },
      'verify-run',
      async (store, runId) => {
        const run = store.readRun(runId);
        if (run === null) {
          writeError('Run has no readable state snapshot.');
          return 1;
        }
        try {
          assertStateInvariants(run.state);
        } catch (error) {
          writeError(
            `Run state invariants failed: ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
          return 1;
        }
        const manifestOk = await verifyRunManifest(
          dir,
          runId,
          run.state,
          catalog.hash,
        );
        const archiveOk = await verifyRunArchiveManifest(dir, runId);
        if (!manifestOk || !archiveOk) {
          writeError('Run archive or state manifest verification failed.');
          return 1;
        }
        writeOutput(
          JSON.stringify(
            { kind: 'verify_run', ok: true, runId, archiveVerified: true },
            null,
            2,
          ),
        );
        return 0;
      },
    );
  } catch (error) {
    if (error instanceof SingleRunError) {
      writeError(error.message);
      return 1;
    }
    writeError(
      error instanceof Error ? error.message : 'Run verification failed.',
    );
    return 1;
  }
}
