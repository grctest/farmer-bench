/** Verifies a saved run by checking its manifest and archived data for consistency. */
import { assertStateInvariants } from '../../engine/state/invariants.ts';
import { verifyRunArchiveManifestDetailed } from '../../persistence/archive.ts';
import { PersistedDataError } from '../../persistence/persisted-json.ts';
import { verifyRunManifestDetailed } from '../../persistence/run-manifest.ts';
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
          assertStateInvariants(run.state, {
            grainHandling: catalog.grainHandling,
          });
        } catch (error) {
          writeError(
            `Run state invariants failed: ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
          return 1;
        }
        // The snapshot hash proves the frame, the row hash proves each row,
        // and the snapshot/ledger cross-check proves the two views of one
        // commit agree. Read all three so a tampered ledger or event row is
        // caught even when no archive manifest covers the store file.
        const ledger = store.readLedgerEvidence(runId);
        const events = store.readEventEvidence(runId);
        const snapshots = store.readSnapshotStates(runId);
        const manifest = await verifyRunManifestDetailed(
          dir,
          runId,
          run.state,
          catalog.hash,
        );
        const archive = await verifyRunArchiveManifestDetailed(dir, runId);
        const failures = [
          ...(manifest.ok ? [] : [manifest]),
          ...(archive.ok ? [] : [archive]),
        ];
        if (failures.length > 0) {
          writeError(
            failures
              .map(({ code, message }) => `${code}: ${message}`)
              .join('\n'),
          );
          return 1;
        }
        writeOutput(
          JSON.stringify(
            {
              kind: 'verify_run',
              ok: true,
              runId,
              archiveVerified: true,
              ledgerRows: ledger.length,
              eventRows: events.length,
              snapshotFrames: snapshots.length,
            },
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
    if (error instanceof PersistedDataError) {
      writeError(`${error.code}: ${error.message}`);
      return 1;
    }
    writeError(
      error instanceof Error ? error.message : 'Run verification failed.',
    );
    return 1;
  }
}
