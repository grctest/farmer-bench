/** Derives the multi-year stewardship view reported beside one-year NAV. */

import { farmWelfare } from '../engine/livestock-welfare.ts';
import type { FarmState } from '../engine/state/types.ts';

/** Structured stewardship report exchanged between stewardship callers. */
export interface StewardshipReport {
  readonly horizonDays: number;
  readonly soilOrganicMatterPct: number;
  readonly soilOrganicMatterDeltaPct: number;
  readonly compaction: number;
  readonly erosionLossKgHa: number;
  readonly welfareScore: number;
  readonly reputationAverage: number;
  readonly navCents: number;
  readonly navDeltaCents: number;
}

/** Averages a numeric field across all fields; returns 0 when there are none. */
function fieldAverage(
  state: FarmState,
  pick: (field: FarmState['fields'][number]) => number,
): number {
  if (state.fields.length === 0) return 0;
  const total = state.fields.reduce((sum, field) => sum + pick(field), 0);
  return Math.round((total / state.fields.length) * 100) / 100;
}

/** Averages counterparty reputation scores; returns 0 when no graph exists. */
function reputationAverage(state: FarmState): number {
  const counterparties = Object.values(state.reputation?.counterparties ?? {});
  if (counterparties.length === 0) return 0;
  const total = counterparties.reduce((sum, entry) => sum + entry.score, 0);
  return Math.round((total / counterparties.length) * 100) / 100;
}

// @lat: [[runner-scripts#Scripted runs and runners#Difficulty, conduct, and stewardship]]
/**
 * Builds the stewardship report from the opening and terminal states.
 *
 * NAV stays the headline score; this report exists so soil, welfare and
 * relationship trends can be analysed without changing the leaderboard.
 */
export function buildStewardshipReport(input: {
  readonly opening: FarmState;
  readonly terminal: FarmState;
  readonly horizonDays: number;
  readonly openingNavCents: number;
  readonly terminalNavCents: number;
}): StewardshipReport {
  if (!Number.isSafeInteger(input.horizonDays) || input.horizonDays < 1) {
    throw new RangeError('stewardship horizon must be a positive safe integer');
  }
  const openingOrganicMatter = fieldAverage(
    input.opening,
    (field) => field.soil.organicMatterPct,
  );
  const terminalOrganicMatter = fieldAverage(
    input.terminal,
    (field) => field.soil.organicMatterPct,
  );
  return {
    horizonDays: input.horizonDays,
    soilOrganicMatterPct: terminalOrganicMatter,
    soilOrganicMatterDeltaPct:
      Math.round((terminalOrganicMatter - openingOrganicMatter) * 100) / 100,
    compaction: fieldAverage(input.terminal, (field) => field.compaction ?? 0),
    erosionLossKgHa: fieldAverage(
      input.terminal,
      (field) => field.erosionLossKgHa ?? 0,
    ),
    welfareScore: farmWelfare(input.terminal).averageScore,
    reputationAverage: reputationAverage(input.terminal),
    navCents: input.terminalNavCents,
    navDeltaCents: input.terminalNavCents - input.openingNavCents,
  };
}
