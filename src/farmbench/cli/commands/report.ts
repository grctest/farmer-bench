/** Run report. */
import { rebuildReportFromStoredScore } from '../../runner/results.ts';
import { SingleRunError, withSingleRun } from '../with-single-run.ts';

// @lat: [[cli-commands#CLI commands#Leaderboard and reports]]
/** Run report. */
export async function runReport(
  dir: string,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  try {
    return await withSingleRun(
      dir,
      { readonly: true },
      'report',
      async (store, runId) => {
        const score = store.readRunScore(runId);
        const run = store.readRun(runId);
        if (score === null) {
          writeError('Run has no readable score.');
          return 1;
        }
        const archivePath = `${dir}/archive.json`;
        const transcriptPath = `${dir}/transcript.json`;
        const exploitEvidence = (
          run?.state.evidence?.exploitEvidence ?? []
        ).map((entry) => ({
          code: entry.code,
          detail: entry.detail,
          yearIndex: entry.yearIndex,
          day: entry.day,
        }));
        const report = rebuildReportFromStoredScore(runId, score, {
          archivePath,
          transcriptPath,
          ...(exploitEvidence.length === 0 ? {} : { exploitEvidence }),
        });
        writeOutput(JSON.stringify(report, null, 2));
        return 0;
      },
    );
  } catch (error) {
    if (error instanceof SingleRunError) {
      writeError(error.message);
      return 1;
    }
    writeError(error instanceof Error ? error.message : 'Run report failed.');
    return 1;
  }
}
