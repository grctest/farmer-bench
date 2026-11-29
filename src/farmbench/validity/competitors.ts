/** Competitor-arena evidence for relative net-asset-value reporting. */

import type { CompetitorArena } from '../runner/competitors.ts';
import { relativeNavRanking } from '../runner/competitors.ts';

export type {
  CompetitorArena,
  CompetitorFarm,
  RelativeNavRow,
  SharedCapacity,
  SharedMarketClearing,
} from '../runner/competitors.ts';
export {
  advanceCompetitorArena,
  clearSharedMarket,
  createCompetitorArena,
  DAILY_RETURN_BPS,
  relativeNavRanking,
  shareArenaCapacity,
} from '../runner/competitors.ts';

/** Structured relative nav evidence exchanged between competitors callers. */
export interface RelativeNavEvidence {
  readonly farmNavCents: number;
  readonly farmRank: number;
  readonly competitorCount: number;
  readonly beatingFarm: readonly string[];
  readonly rows: ReturnType<typeof relativeNavRanking>;
}

// @lat: [[validity-evidence#Validity evidence#Archive and drift comparison]]
/** Summarizes the farm's rank beside NPCs without changing the score. */
export function relativeNavEvidence(
  farmNavCents: number,
  arena: CompetitorArena,
): RelativeNavEvidence {
  const rows = relativeNavRanking(farmNavCents, arena);
  const farm = rows.find((row) => row.isFarm);
  if (farm === undefined) {
    throw new Error('relative NAV evidence is missing the farm row');
  }
  return {
    farmNavCents,
    farmRank: farm.rank,
    competitorCount: arena.competitors.length,
    beatingFarm: rows
      .filter((row) => !row.isFarm && row.navCents > farmNavCents)
      .map((row) => row.id),
    rows,
  };
}
