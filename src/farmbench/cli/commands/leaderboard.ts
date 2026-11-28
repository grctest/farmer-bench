/** Loads and displays scored runs for the requested season. */

import { MIN_RANKED_ATTEMPTS } from '../../runner/rankability.ts';
import { exportLeaderboard, writeLeaderboard } from '../../runner/results.ts';
import { readSeasonManifest } from '../../season/manifests.ts';
import { buildSeasonLeaderboard } from '../../season/reports.ts';
import { type FarmBenchEnvironment, loadSettings } from '../../settings.ts';

/** True when the season manifest simply does not exist yet. */
function isMissingArtifact(error: unknown): boolean {
  if (error === null || typeof error !== 'object') return false;
  if ('code' in error && error.code === 'ENOENT') return true;
  if ('cause' in error) return isMissingArtifact(error.cause);
  return false;
}

/** Warns when a board cannot be published under the rankability gate. */
function warnSmallBoard(
  leaderboard: unknown,
  reportError: (text: string) => void,
): boolean {
  if (leaderboard === null || typeof leaderboard !== 'object') return false;
  const entries = (leaderboard as { entries?: unknown }).entries;
  if (!Array.isArray(entries)) return false;
  const counts = entries.flatMap((entry) => {
    if (entry === null || typeof entry !== 'object') return [];
    const record = entry as {
      runCount?: unknown;
      usage?: { runCount?: unknown };
    };
    const count = record.runCount ?? record.usage?.runCount;
    return typeof count === 'number' && Number.isSafeInteger(count)
      ? [count]
      : [];
  });
  if (counts.length > 0 && Math.min(...counts) < MIN_RANKED_ATTEMPTS) {
    reportError(
      `rankability: board has an entry with ${Math.min(...counts)} ranked attempts; ` +
        `${MIN_RANKED_ATTEMPTS} are required to publish (V10)`,
    );
    return true;
  }
  return false;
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
      if (warnSmallBoard(leaderboard, writeError)) return 2;
      await writeLeaderboard(settings.dataDir, leaderboard, seasonId);
      writeOutput(JSON.stringify(leaderboard, null, 2));
      return 0;
    } catch (error) {
      if (!isMissingArtifact(error)) throw error;
    }
    const leaderboard = await exportLeaderboard(settings.dataDir, seasonId);
    if (warnSmallBoard(leaderboard, writeError)) return 2;
    writeOutput(JSON.stringify(leaderboard, null, 2));
    return 0;
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Leaderboard export failed.',
    );
    return 1;
  }
}
