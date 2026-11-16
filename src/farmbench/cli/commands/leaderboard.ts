/** Loads and displays scored runs for the requested season. */

import { exportLeaderboard, writeLeaderboard } from '../../runner/results.ts';
import { readSeasonManifest } from '../../season/manifests.ts';
import { buildSeasonLeaderboard } from '../../season/reports.ts';
import { type FarmBenchEnvironment, loadSettings } from '../../settings.ts';

/** True when the season manifest simply does not exist yet. */
function isMissingArtifact(error: unknown): boolean {
  if (error === null || typeof error !== 'object') return false;
  const code = (error as { code?: unknown }).code;
  if (code === 'ENOENT') return true;
  const cause = (error as { cause?: unknown }).cause;
  return cause !== undefined && isMissingArtifact(cause);
}

// @lat: [[cli-commands#CLI commands#Leaderboard and reports]]
/** Loads and displays scored runs for the requested season. */
export async function runLeaderboard(
  seasonId: string,
  environment: FarmBenchEnvironment,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  try {
    const settings = loadSettings(environment);
    try {
      // Prefer the sealed season manifest so the CLI leaderboard and the
      // season report are produced from the same attempt evidence.
      const manifest = await readSeasonManifest(settings.dataDir, seasonId, {
        // A published leaderboard must not come from a legacy/unsealed
        // manifest. Diagnostics can call readSeasonManifest directly with the
        // explicit allowUnsealed opt-in.
        allowUnsealed: false,
      });
      const leaderboard = buildSeasonLeaderboard(manifest.attempts);
      await writeLeaderboard(settings.dataDir, leaderboard, seasonId);
      writeOutput(JSON.stringify(leaderboard, null, 2));
      return 0;
    } catch (error) {
      if (!isMissingArtifact(error)) throw error;
    }
    const leaderboard = await exportLeaderboard(settings.dataDir, seasonId);
    writeOutput(JSON.stringify(leaderboard, null, 2));
    return 0;
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Leaderboard export failed.',
    );
    return 1;
  }
}
