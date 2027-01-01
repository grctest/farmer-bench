/** Loads and displays scored runs for the requested season. */

import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { MIN_RANKED_ATTEMPTS } from '../../runner/rankability.ts';
import { exportLeaderboard, writeLeaderboard } from '../../runner/results.ts';
import { readSeasonManifest } from '../../season/manifests.ts';
import { buildSeasonLeaderboard } from '../../season/reports.ts';
import { type FarmBenchEnvironment, loadSettings } from '../../settings.ts';

/**
 * Refuses an official leaderboard write when the season has no publishable
 * validity report. The season CLI writes `validity.json` beside the manifest
 * after evaluating V1-V13; publication must not bypass that decision.
 */
export async function assertPublishableSeasonValidity(
  dataDir: string,
  seasonId: string,
): Promise<void> {
  const path = join(
    resolve(dataDir, 'seasons', `~${encodeURIComponent(seasonId)}`),
    'validity.json',
  );
  let parsed: unknown;
  try {
    parsed = JSON.parse(await readFile(path, 'utf8'));
  } catch {
    throw new RangeError(
      `Cannot publish a leaderboard: no validity report at ${path}; run \`farmbench season\` (or publish with --allow-small-sample for an unverified audit board)`,
    );
  }
  const validity = parsed as { publishable?: unknown; results?: unknown };
  if (validity === null || typeof validity !== 'object') {
    throw new TypeError(`Invalid validity report: ${path}`);
  }
  if (validity.publishable !== true) {
    const failed = Array.isArray(validity.results)
      ? validity.results
          .filter(
            (result) =>
              result !== null &&
              typeof result === 'object' &&
              (result as { pass?: unknown }).pass !== true,
          )
          .map((result) => (result as { id?: unknown }).id)
          .filter((id): id is string => typeof id === 'string')
          .join(',')
      : '';
    throw new RangeError(
      `Cannot publish a leaderboard: season validity is not publishable${failed.length === 0 ? '' : ` (failed gates: ${failed})`}`,
    );
  }
}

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
      rankedSampleCount?: unknown;
      usage?: { runCount?: unknown };
    };
    // Prefer the distinct-sample count: same-seed replacements are retries,
    // so a board of five rows over one seed is still a one-run sample.
    const count =
      record.rankedSampleCount ?? record.runCount ?? record.usage?.runCount;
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

/** Optional flags for {@link runLeaderboard}. */
export interface LeaderboardCommandOptions {
  /**
   * Audit override mirroring `season --allow-small-sample`: write the board
   * with its small-sample disclosure instead of refusing it. Without this
   * flag a board below the V10 floor is never written.
   */
  readonly allowSmallSample?: boolean;
}

// @lat: [[cli-commands#CLI commands#Leaderboard and reports]]
/** Loads and displays scored runs for the requested season. */
export async function runLeaderboard(
  seasonId: string,
  environment: FarmBenchEnvironment,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
  options: LeaderboardCommandOptions = {},
): Promise<number> {
  const allowSmallSample = options.allowSmallSample === true;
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
      // A one-run board must not be written with a rank. Publication is the
      // default; only the explicit audit override writes a small sample.
      const leaderboard = buildSeasonLeaderboard(
        manifest.attempts,
        allowSmallSample ? {} : { publication: true },
      );
      if (allowSmallSample) warnSmallBoard(leaderboard, writeError);
      if (!allowSmallSample) {
        await assertPublishableSeasonValidity(settings.dataDir, seasonId);
      }
      await writeLeaderboard(settings.dataDir, leaderboard, seasonId);
      writeOutput(JSON.stringify(leaderboard, null, 2));
      return 0;
    } catch (error) {
      if (!isMissingArtifact(error)) throw error;
    }
    if (!allowSmallSample) {
      await assertPublishableSeasonValidity(settings.dataDir, seasonId);
    }
    const leaderboard = await exportLeaderboard(settings.dataDir, seasonId, {
      publication: !allowSmallSample,
    });
    if (allowSmallSample) warnSmallBoard(leaderboard, writeError);
    writeOutput(JSON.stringify(leaderboard, null, 2));
    return 0;
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Leaderboard export failed.',
    );
    return 1;
  }
}
