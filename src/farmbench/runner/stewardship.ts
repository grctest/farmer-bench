/** Derives the multi-year stewardship view reported beside one-year NAV. */

import {
  certificationOrdinal,
  certificationStatusFromState,
} from '../engine/certifications.ts';
import { farmWelfare } from '../engine/livestock-welfare.ts';
import type { FarmState } from '../engine/state/types.ts';
import {
  UPKEEP_ACCRUAL_CENTS_PER_POINT_WEEK,
  upkeepTimeWeightedDebtPoints,
} from '../engine/upkeep.ts';

/** Structured certification row surfaced by the stewardship report. */
export interface StewardshipCertificationSummary {
  readonly applicationId: string;
  readonly certificationId: string;
  readonly status: string;
  readonly daysRemaining: number | null;
}

/** Structured active-lease row surfaced by the stewardship report. */
export interface StewardshipLeaseSummary {
  readonly leaseId: string;
  readonly acres: number;
  readonly annualRentCents: number;
  readonly noticeYearIndex?: number;
  readonly renewalYearIndex?: number;
}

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
  /** Outstanding finance debt at the terminal clock, cents. */
  readonly debtCents?: number;
  /** Time-weighted deferred-upkeep debt points still open at the terminal clock. */
  readonly deferredUpkeepPoints?: number;
  /** Accrued deferred-upkeep debt cash value, cents. */
  readonly deferredUpkeepDebtCents?: number;
  /** Active lease agreements carried into the terminal clock. */
  readonly activeLeases?: readonly StewardshipLeaseSummary[];
  /** Certification applications with derived status at the terminal clock. */
  readonly certifications?: readonly StewardshipCertificationSummary[];
  /** Sum of stored inventory lot book values at the terminal clock, cents. */
  readonly storedInventoryValueCents?: number;
  /** Number of fields carrying a perennial block at the terminal clock. */
  readonly perennialBlockCount?: number;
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
  const terminal = input.terminal;
  const terminalUpkeepItems = terminal.upkeep?.items ?? [];
  const deferredUpkeepPoints = upkeepTimeWeightedDebtPoints(
    terminalUpkeepItems,
    terminal.clock.day,
    terminal.clock.yearIndex,
  );
  const certifications = (
    terminal.extendedSystems?.certifications?.applications ?? []
  ).map((application) => ({
    applicationId: application.id,
    certificationId: application.certificationId,
    status: certificationStatusFromState(application, terminal.clock),
    daysRemaining:
      application.certifiedAt === undefined
        ? null
        : Math.max(
            0,
            certificationOrdinal(application.certifiedAt) -
              certificationOrdinal(terminal.clock),
          ),
  }));
  return {
    horizonDays: input.horizonDays,
    soilOrganicMatterPct: terminalOrganicMatter,
    soilOrganicMatterDeltaPct:
      Math.round((terminalOrganicMatter - openingOrganicMatter) * 100) / 100,
    compaction: fieldAverage(terminal, (field) => field.compaction ?? 0),
    erosionLossKgHa: fieldAverage(
      terminal,
      (field) => field.erosionLossKgHa ?? 0,
    ),
    welfareScore: farmWelfare(terminal).averageScore,
    reputationAverage: reputationAverage(terminal),
    navCents: input.terminalNavCents,
    navDeltaCents: input.terminalNavCents - input.openingNavCents,
    debtCents: terminal.finance.debtCents,
    deferredUpkeepPoints,
    deferredUpkeepDebtCents: Math.round(
      (deferredUpkeepPoints * UPKEEP_ACCRUAL_CENTS_PER_POINT_WEEK) / 7,
    ),
    activeLeases: (terminal.leases?.agreements ?? [])
      .filter((agreement) => !agreement.terminated)
      .map((agreement) => ({
        leaseId: agreement.leaseId,
        acres: agreement.acres,
        annualRentCents: agreement.annualRentCents,
        ...(agreement.noticeYearIndex === undefined
          ? {}
          : { noticeYearIndex: agreement.noticeYearIndex }),
        ...(agreement.renewalYearIndex === undefined
          ? {}
          : { renewalYearIndex: agreement.renewalYearIndex }),
      })),
    certifications,
    storedInventoryValueCents: terminal.inventory.reduce(
      (total, lot) => total + lot.valueCents,
      0,
    ),
    perennialBlockCount: terminal.fields.filter(
      (field) => field.perennialBlock !== undefined,
    ).length,
  };
}
