/** Loads and displays scored runs for the requested season. */
import { exportLeaderboard } from '../../runner/results.ts';
import { type FarmBenchEnvironment, loadSettings } from '../../settings.ts';

/** Loads and displays scored runs for the requested season. */
export async function runLeaderboard(
  seasonId: string,
  environment: FarmBenchEnvironment,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  try {
    const settings = loadSettings(environment);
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
