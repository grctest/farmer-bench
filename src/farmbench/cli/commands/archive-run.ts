/** Creates an archive bundle for the selected completed run. */
import { writeRunArchiveManifest } from '../../persistence/archive.ts';
import { writeRunManifest } from '../../persistence/run-manifest.ts';
import { SingleRunError, withSingleRun } from '../with-single-run.ts';

// @lat: [[cli-and-operations#CLI and operations#Archive and verification commands]]
/** Creates an archive bundle for the selected completed run. */
export async function runArchiveRun(
  dir: string,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  try {
    return await withSingleRun(
      dir,
      { readonly: true },
      'archive-run',
      async (store, runId) => {
        const run = store.readRun(runId);
        if (run === null) {
          writeError('Run has no readable state snapshot.');
          return 1;
        }
        if (
          run.meta.status === 'running' ||
          store.readRunScore(runId) === null
        ) {
          writeError('Only score-finalized runs can be archived.');
          return 1;
        }
        await writeRunManifest(dir, runId, run.state, run.meta.catalogHash);
        const archive = await writeRunArchiveManifest(dir, runId);
        writeOutput(
          JSON.stringify(
            {
              kind: 'archive_run',
              runId,
              entries: archive.entries.length,
              rootHash: archive.rootHash,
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
    writeError(
      error instanceof Error ? error.message : 'Run archive creation failed.',
    );
    return 1;
  }
}
