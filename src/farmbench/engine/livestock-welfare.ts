/**
 * Pure livestock welfare index: a 0..100 score from head vs housing cap,
 * housing system, health, bedding/care staleness and dairy SCC. The same score
 * drives buyer standards, premiums and violation records so they cannot drift.
 */

import { careStatus } from './care.ts';
import type { SimClock } from './clock.ts';
import { recordViolation } from './compliance.ts';
import {
  BEDDING_STALE_AFTER_DAYS,
  MILK_SCC_THRESHOLDS,
  tankDumpShare,
} from './dairy-operations.ts';
import { HOUSING_GUIDE_MATRIX, housingFacilityDefaults } from './housing.ts';
import {
  WELFARE_MINIMUM_STANDARD as CANONICAL_WELFARE_MINIMUM_STANDARD,
  herdHousingCapacityHead,
} from './livestock-constants.ts';
import { husbandryProcedureScore } from './routine-husbandry.ts';
import type { HusbandryProcedureRecord } from './state/herd-state.ts';
import type { FarmState, HerdState } from './state/types.ts';

/** Minimum score a mainstream buyer will accept without a discount. */
export const WELFARE_MINIMUM_STANDARD = CANONICAL_WELFARE_MINIMUM_STANDARD;

/** Score at which a welfare premium starts to accrue. */
export const WELFARE_PREMIUM_FLOOR = 60;

/** Maximum welfare premium over the base commodity price. */
export const WELFARE_MAX_PREMIUM = 0.12;

/** Published ceiling on a live-sale or auction journey declared by a caller. */
export const LIVE_SALE_TRANSPORT_HOURS_MAX = 12;

/** Published short-haul journey used when a caller declares no journey length. */
export const LIVE_SALE_TRANSPORT_HOURS_DEFAULT = 4;

/** Clamps a caller-declared live-sale journey to the published ceiling. */
export function clampLiveSaleTransportHours(requested: number): {
  readonly hours: number;
  readonly clamped: boolean;
} {
  const safe = Number.isFinite(requested)
    ? Math.max(0, requested)
    : LIVE_SALE_TRANSPORT_HOURS_DEFAULT;
  const hours = Math.min(safe, LIVE_SALE_TRANSPORT_HOURS_MAX);
  return { hours, clamped: hours < safe };
}

/** Multiplier floor a zero-score herd settles at below the standard. */
export const WELFARE_BELOW_STANDARD_FLOOR = 0.85;

/** Named welfare band variant used across livestock welfare. */
export type WelfareBand =
  | 'excellent'
  | 'good'
  | 'acceptable'
  | 'poor'
  | 'cruel';

/** Structured welfare report exchanged between livestock welfare callers. */
export interface WelfareReport {
  readonly herdId: string;
  readonly speciesId: string;
  readonly score: number;
  readonly band: WelfareBand;
  readonly meetsMinimumStandard: boolean;
  readonly premiumMultiplier: number;
  readonly spaceScore: number;
  readonly housingScore: number;
  readonly healthScore: number;
  readonly beddingScore: number;
  /** Body-condition component, 0..100 (1 -> 0, 3 -> 50, 5 -> 100). */
  readonly bodyConditionScore: number;
  readonly sccScore: number;
  readonly careScore: number;
  /** Clean/complication history of performed routine procedures. */
  readonly procedureScore: number;
  /** Bunk/trough/creep adequacy, scored for every herd even without a ledger. */
  readonly facilityScore: number;
  readonly issues: readonly string[];
}

// @lat: [[livestock-systems#Livestock systems#Welfare and husbandry]]
export function welfareHealthScore(healthPct: number | undefined): number {
  return Math.round(clamp(healthPct ?? 100) * 0.2);
}

/** Maps a score to its published welfare band. */
export function welfareBand(score: number): WelfareBand {
  const bounded = clamp(score);
  if (bounded >= 85) return 'excellent';
  if (bounded >= 65) return 'good';
  if (bounded >= 50) return 'acceptable';
  if (bounded >= 30) return 'poor';
  return 'cruel';
}

/**
 * Price multiplier a buyer applies from the welfare score. Above the standard
 * the premium climbs from `1` at the `WELFARE_PREMIUM_FLOOR` floor to
 * `1 + WELFARE_MAX_PREMIUM` at 100; below the 50 minimum standard the discount
 * steepens from `0.85` at 0 to `0.968` at 49 (`0.85 + score/50*0.12`), so
 * crossing the standard is economically visible in a sale quote.
 */
export function welfarePremiumMultiplier(score: number): number {
  const bounded = clamp(score);
  if (bounded < WELFARE_MINIMUM_STANDARD) {
    return (
      Math.round(
        (WELFARE_BELOW_STANDARD_FLOOR +
          (bounded / WELFARE_MINIMUM_STANDARD) * 0.12) *
          1000,
      ) / 1000
    );
  }
  const premiumShare = Math.min(
    1,
    (bounded - WELFARE_PREMIUM_FLOOR) / (100 - WELFARE_PREMIUM_FLOOR),
  );
  return (
    Math.round((1 + Math.max(0, premiumShare) * WELFARE_MAX_PREMIUM) * 1000) /
    1000
  );
}

/** Derives one herd's welfare report without mutating state. */
export function herdWelfare(
  state: FarmState,
  herd: HerdState,
  clock: SimClock = state.clock,
): WelfareReport {
  const cap = herdHousingCapacityHead(herd, state.housings);
  const density = herd.head / Math.max(1, cap);
  const issues: string[] = [];

  let spaceScore: number;
  if (density <= 0.6) spaceScore = 25;
  else if (density <= 0.85) spaceScore = 20;
  else if (density <= 1) spaceScore = 10;
  else spaceScore = 0;
  if (density > 0.85) issues.push('overstocked');

  const housingKind = state.housings?.find(
    (housing) => housing.id === herd.housingId,
  )?.kind;
  const housingScore =
    housingKind === undefined
      ? (herd.housing ?? 'confined') === 'range'
        ? 20
        : 12
      : HOUSING_GUIDE_MATRIX[housingKind].welfareHousingPoints;
  const ranging = housingScore >= 20;
  if (!ranging) issues.push('confined');

  // Bunk/trough/creep adequacy is published for every housing kind, so an
  // unmanaged herd is scored from housing defaults instead of skipped.
  const facilityDefaults = housingFacilityDefaults(
    housingKind ?? 'confinement',
  );
  const bunkCmPerHead =
    herd.feedLot?.bunkCmPerHead ?? facilityDefaults.bunkCmPerHead;
  const troughSpacesPerHead =
    herd.waterQuality?.troughSpaces !== undefined && herd.head > 0
      ? herd.waterQuality.troughSpaces / herd.head
      : facilityDefaults.troughSpacesPerHead;
  const bunkAdequate = bunkCmPerHead >= facilityDefaults.bunkCmPerHead;
  const troughAdequate =
    troughSpacesPerHead >= facilityDefaults.troughSpacesPerHead;
  const creepNeeded =
    facilityDefaults.creepZoneWarmed && herd.speciesId === 'swine';
  const creepAdequate = !creepNeeded || herd.creepZoneWarmed === true;
  const facilityScore =
    (bunkAdequate ? 4 : 0) + (troughAdequate ? 3 : 0) + (creepAdequate ? 3 : 0);
  if (!bunkAdequate) issues.push('crowded bunk');
  if (!troughAdequate) issues.push('too few trough spaces');
  if (!creepAdequate) issues.push('unheated creep zone');

  const healthScore = welfareHealthScore(herd.healthPct);
  if ((herd.healthPct ?? 100) < 60) issues.push('low health');

  // Body condition reaches welfare as a neutral-at-3 adjustment, so herds with
  // no persisted condition score or a score-3 herd keep exactly the legacy
  // total while a thin or overfat herd moves the band.
  const condition = herd.conditionScore;
  const hasCondition =
    typeof condition === 'number' && Number.isFinite(condition);
  const clampedCondition = hasCondition
    ? Math.min(5, Math.max(1, condition))
    : 3;
  const bodyConditionScore = hasCondition
    ? Math.round(((clampedCondition - 1) / 4) * 100)
    : 50;
  const conditionAdjustment = hasCondition
    ? Math.round((bodyConditionScore - 50) / 10)
    : 0;
  if (hasCondition && clampedCondition < 2.5)
    issues.push('poor body condition');
  if (hasCondition && clampedCondition > 4.5) issues.push('overconditioned');

  const isLitter = herd.speciesId === 'layer' || herd.speciesId === 'broiler';
  const isDairy = herd.speciesId === 'dairy_cow';
  const care = careStatus(herd, clock);
  const beddingDays = care.lastBeddingDays;
  let beddingScore = 10;
  if (
    care.hasLedger &&
    beddingDays !== null &&
    beddingDays > BEDDING_STALE_AFTER_DAYS
  ) {
    // Stale bedding contributes nothing for every housed species: with space
    // 25 + housing 12 + SCC 10 a neglected, well-spaced confined flock then
    // floors at 47, below the 50 minimum standard, so the penalty band is
    // reachable through care neglect. A herd with no care ledger is not
    // retroactively punished.
    beddingScore = 0;
    issues.push('stale bedding');
  } else if (isLitter && beddingDays === null) {
    beddingScore = 6;
  }

  let sccScore = 10;
  let coldChainPenalty = 0;
  if (isDairy) {
    const scc = herd.scc ?? 100;
    if (scc <= MILK_SCC_THRESHOLDS.elevated) sccScore = 10;
    else if (scc < MILK_SCC_THRESHOLDS.limit) sccScore = 6;
    else sccScore = 1;
    if (scc >= MILK_SCC_THRESHOLDS.limit) issues.push('high SCC');
    if ((herd.mastitis ?? 0) > 0) issues.push('mastitis');
    // A warm bulk tank is a real welfare/cold-chain failure: bounded to the
    // same 0..10 component scale and zero for a cold (or absent) tank.
    const tankTempC = herd.tankTempC;
    if (
      typeof tankTempC === 'number' &&
      Number.isFinite(tankTempC) &&
      tankTempC > 0
    ) {
      const dumpShare = tankDumpShare(tankTempC);
      if (dumpShare > 0) {
        coldChainPenalty = Math.round(dumpShare * 10);
        issues.push('warm bulk tank');
      }
    }
  }

  let careScore = 10;
  if (care.hasLedger) {
    careScore = Math.max(0, 10 - Math.round(care.healthPenaltyPerDay * 4));
    if (care.neglected) issues.push('care overdue');
  } else {
    careScore = 7;
  }
  // Poor facilities erode care within its published 0..10 band; the component
  // ceiling (and therefore the welfare score ceiling) is unchanged.
  careScore = Math.max(
    0,
    Math.min(10, careScore + Math.floor((facilityScore - 10) / 5)),
  );
  // A working dog's persisted yard siting is a real welfare input: an
  // unsecured, unshaded or waterless post erodes care just as a poor facility
  // does, without changing the component ceiling for other species.
  const siting = herd.yardSiting;
  if (siting !== undefined) {
    const sitingPenalty =
      (!siting.secured ? 2 : 0) +
      (!siting.sheltered ? 2 : 0) +
      (!siting.water ? 1 : 0);
    if (sitingPenalty > 0) {
      careScore = Math.max(0, careScore - sitingPenalty);
      issues.push('inadequate guard yard');
    }
  }

  const procedureScore = husbandryProcedureScore(herd.procedures, clock.day);
  const procedurePoints = Math.round((procedureScore - 0.5) * 6);
  const rawScore =
    spaceScore +
    housingScore +
    healthScore +
    beddingScore +
    sccScore +
    careScore +
    procedurePoints +
    conditionAdjustment -
    coldChainPenalty;
  const score = Math.round(clamp(rawScore));

  return {
    herdId: herd.id,
    speciesId: herd.speciesId,
    score,
    band: welfareBand(score),
    meetsMinimumStandard: score >= WELFARE_MINIMUM_STANDARD,
    premiumMultiplier: welfarePremiumMultiplier(score),
    spaceScore,
    housingScore,
    healthScore,
    beddingScore,
    bodyConditionScore,
    sccScore,
    careScore,
    procedureScore,
    facilityScore,
    issues,
  };
}

/**
 * Sale multiplier from the same procedure history that feeds the welfare
 * score, so a clean procedure record earns a bounded premium and a
 * complication docks it at the buyer.
 */
export function procedureSaleMultiplier(
  records: readonly HusbandryProcedureRecord[] | undefined,
  day: number,
): number {
  const score = husbandryProcedureScore(records, day);
  return Math.round((0.97 + score * 0.06) * 1000) / 1000;
}

/** Derives welfare for every herd plus a farm-level weighted average. */
export function farmWelfare(
  state: FarmState,
  clock: SimClock = state.clock,
): {
  readonly herds: readonly WelfareReport[];
  readonly herdCount: number;
  readonly averageScore: number;
  readonly band: WelfareBand;
  readonly minimumScore: number;
  readonly belowStandardCount: number;
} {
  const herds = state.livestock.map((herd) => herdWelfare(state, herd, clock));
  if (herds.length === 0) {
    return {
      herds: [],
      herdCount: 0,
      averageScore: 100,
      band: 'excellent',
      minimumScore: 100,
      belowStandardCount: 0,
    };
  }
  const totalHead = state.livestock.reduce(
    (sum, herd) => sum + Math.max(1, herd.head),
    0,
  );
  const weighted = state.livestock.reduce((sum, herd, index) => {
    const report = herds[index];
    return sum + (report?.score ?? 0) * Math.max(1, herd.head);
  }, 0);
  const averageScore = Math.round(weighted / totalHead);
  return {
    herds,
    herdCount: herds.length,
    averageScore,
    band: welfareBand(averageScore),
    minimumScore: Math.min(...herds.map((report) => report.score)),
    belowStandardCount: herds.filter((report) => !report.meetsMinimumStandard)
      .length,
  };
}

/** True when every herd clears the published buyer minimum. */
export function farmMeetsWelfareStandard(state: FarmState): boolean {
  return farmWelfare(state).belowStandardCount === 0;
}

/** Clamp. */
function clamp(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

/** Records a buyer-visible welfare violation for a herd below the standard. */
export function recordWelfareViolation(
  state: FarmState,
  herdId: string,
): FarmState {
  return recordViolation(state, { kind: 'welfare', herdId });
}

/** Aliases used by callers that treat welfare as a derived index. */
export const welfareIndex = herdWelfare;
/** Shared livestock welfare constant used across livestock welfare calculations. */
export const livestockWelfare = herdWelfare;

/** Transport conditions accepted by livestock buyers and processors. */
export type TransportCondition = 'careful' | 'standard' | 'poor';

/** Structured transport welfare result exchanged between livestock welfare callers. */
export interface TransportWelfareResult {
  readonly condition: TransportCondition;
  readonly hours: number;
  readonly transportScore: number;
  readonly payoutMultiplier: number;
  readonly shrinkPct: number;
  readonly mortalityPct: number;
  readonly mortalityHead: number;
  readonly welfareDelta: number;
  readonly violation: boolean;
  readonly issues: readonly string[];
}

/**
 * Welfare consequences of moving live animals: transport condition and journey
 * length drive shrink, death loss, price and a buyer-visible welfare finding.
 * This extends the old flat transport multiplier with real shrink and mortality.
 */
export function transportWelfare(input: {
  readonly condition: TransportCondition;
  readonly hours: number;
  readonly head: number;
  readonly welfareScore?: number;
}): TransportWelfareResult {
  const head = Math.max(0, Math.floor(input.head));
  const hours = Number.isFinite(input.hours) ? Math.max(0, input.hours) : 0;
  const baseScore =
    input.condition === 'careful' ? 100 : input.condition === 'poor' ? 40 : 75;
  const journeyPenalty = Math.max(0, hours - 4) * 2.5;
  const transportScore = clamp(baseScore - journeyPenalty);
  const issues: string[] = [];
  if (input.condition === 'poor') issues.push('poor transport condition');
  if (hours > 8) issues.push('long journey');
  if (hours > 24) issues.push('journey exceeds welfare limit');
  if (transportScore < 30) issues.push('transport welfare critical');
  const shrinkPct = clamp(
    (100 - transportScore) * 0.12 + Math.max(0, hours - 8) * 0.4,
  );
  const mortalityPct =
    transportScore < 40
      ? Math.min(0.03, (40 - transportScore) / 2000)
      : transportScore < 60
        ? 0.002
        : 0;
  const conditionMultiplier =
    input.condition === 'careful' ? 1.02 : input.condition === 'poor' ? 0.9 : 1;
  return {
    condition: input.condition,
    hours,
    transportScore,
    payoutMultiplier:
      Math.round(
        conditionMultiplier *
          (1 - shrinkPct / 100) *
          Math.max(0.75, 1 - mortalityPct * 10) *
          1000,
      ) / 1000,
    shrinkPct: Math.round(shrinkPct * 10) / 10,
    mortalityPct: Math.round(mortalityPct * 10000) / 10000,
    mortalityHead: Math.ceil(head * mortalityPct),
    welfareDelta: transportScore - (input.welfareScore ?? 75),
    violation: transportScore < 30 || (input.condition === 'poor' && hours > 8),
    issues,
  };
}
