/**
 * Feed/water reserve quality, freezing, body-condition drift and expected daily
 * mortality. Reserves stay quantities only: quality, freeze state and condition
 * are derived from price-per-kg, weather and weight/health, so no new persisted
 * field is required. Values are provisional calibration inputs.
 */

/** Derived quality of the feed and water a group can actually use. */
import { compareCodeUnits } from '../core/canonical.ts';
import { droughtActiveForState } from './events.ts';
import {
  type GrazingHerd,
  grazingDaysAvailable,
  type PastureState,
} from './housing-grazing.ts';
import {
  DAILY_FEED_KG_PER_HEAD,
  DAILY_WATER_L_PER_HEAD,
} from './livestock-constants.ts';
import type { FarmState } from './state/types.ts';

export interface ReserveQuality {
  /** Usable feed share 0..1 after spoilage/mould discount. */
  readonly feedQuality: number;
  /** Usable water share 0..1 after nitrate/salinity discount. */
  readonly waterQuality: number;
  /** Frozen water share 0..1 (waterers need thawing/heating). */
  readonly frozenWaterFraction: number;
}

/** Structured condition drift result exchanged between livestock reserves callers. */
export interface ConditionDriftResult {
  readonly conditionScore: number;
  readonly healthDelta: number;
  readonly reasons: readonly string[];
}

/** Structured daily mortality input exchanged between livestock reserves callers. */
export interface DailyMortalityInput {
  readonly head: number;
  readonly conditionScore: number;
  readonly healthPct: number;
  readonly feedSufficiency: number;
  readonly waterSufficiency: number;
  readonly thermalStress?: number;
  readonly overcrowding?: number;
  readonly diseaseSeverity?: number;
  readonly ageClass?: 'young' | 'adult' | 'old';
  /** Share of newborns that received colostrum (1 = fully covered). */
  readonly neonatalCover?: number;
  /** Share of the herd that is newborn and inside the colostrum window. */
  readonly newbornShare?: number;
  /** 0..1 severity of unresolved mineral deficiencies. */
  readonly deficiencySeverity?: number;
}

/** Structured daily mortality result exchanged between livestock reserves callers. */
export interface DailyMortalityResult {
  readonly rate: number;
  readonly headLost: number;
  readonly causes: readonly string[];
}

// @lat: [[nutrient-herd-detail#Nutrient management and herd detail#Reserves and mortality]]
/** Reference feed value (cents/kg) at which quality is considered nominal. */
export const NOMINAL_FEED_VALUE_CENTS_PER_KG = 30;
/** Extra daily stock-water need during an active drought. */
export const LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER = 1.5;
/** Multi-day stock-water reserve ceiling, expressed in current-day needs. */
export const MAX_STOCK_WATER_RESERVE_DAYS = 7;

/** Daily per-head water need with the declared-drought multiplier applied. */
export function dailyWaterNeedLPerHead(
  baseDailyWaterLPerHead: number,
  drought: boolean,
): number {
  return drought
    ? baseDailyWaterLPerHead * LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER
    : baseDailyWaterLPerHead;
}

/** Productive feed value multiplier from stored value per kg. */
export function feedQualityFromValue(
  valueCentsPerKg: number,
  referenceCentsPerKg = NOMINAL_FEED_VALUE_CENTS_PER_KG,
): number {
  if (!Number.isFinite(valueCentsPerKg) || valueCentsPerKg < 0) {
    throw new RangeError('feed value must be finite and non-negative');
  }
  if (!Number.isFinite(referenceCentsPerKg) || referenceCentsPerKg <= 0) {
    throw new RangeError('reference feed value must be finite and positive');
  }
  const ratio = valueCentsPerKg / referenceCentsPerKg;
  if (ratio >= 0.9) return 1;
  // Cheap lots are assumed to contain a larger spoiled/mouldy share.
  return Math.max(0.5, Math.min(1, 0.5 + ratio * 0.5556));
}

/** Water quality from nitrate/salinity tests, expressed as a 0..1 share. */
export function waterQualityFromTest(
  nitratePpm: number,
  salinityPpt = 0,
): number {
  if (!Number.isFinite(nitratePpm) || nitratePpm < 0) {
    throw new RangeError('nitrate must be finite and non-negative');
  }
  if (!Number.isFinite(salinityPpt) || salinityPpt < 0) {
    throw new RangeError('salinity must be finite and non-negative');
  }
  const nitrateFactor = Math.max(0, 1 - nitratePpm / 200);
  const salinityFactor = Math.max(0, 1 - salinityPpt / 8);
  return Math.round(Math.min(nitrateFactor, salinityFactor) * 1000) / 1000;
}

// @lat: [[livestock-systems#Livestock systems#Nutrition and growth]]
/** Share of a water reserve frozen at a minimum temperature. */
export function waterFreezeFraction(tMinC: number, heated = false): number {
  if (!Number.isFinite(tMinC)) {
    throw new RangeError('minimum temperature must be finite');
  }
  if (heated) return 0;
  if (tMinC > 0) return 0;
  // A shallow trough freezes quickly below -5 C; shallow ice forms at 0 C.
  if (tMinC <= -15) return 1;
  if (tMinC <= -5) return 0.75;
  return Math.min(1, Math.max(0, -tMinC / 5) * 0.5 + 0.25);
}

/** Applies a quality share to a stored quantity. */
export function usableReserve(quantity: number, quality: number): number {
  if (!Number.isFinite(quantity) || quantity < 0) {
    throw new RangeError('reserve quantity must be finite and non-negative');
  }
  if (!Number.isFinite(quality) || quality < 0 || quality > 1) {
    throw new RangeError('reserve quality must be between 0 and 1');
  }
  return quantity * quality;
}

/** Converts a health score into a coarse 1..5 body-condition proxy. */
export function conditionScoreFromHealth(healthPct: number): number {
  if (!Number.isFinite(healthPct) || healthPct < 0 || healthPct > 100) {
    throw new RangeError('health must be between 0 and 100');
  }
  return Math.max(1, Math.min(5, 1 + (healthPct / 100) * 4));
}

/**
 * Daily body-condition drift. Adequate feed/water and good health slowly
 * repair condition; a shortfall or thermal/disease load erodes it. Returns the
 * new score and the health effect of the change.
 */
export function conditionDrift(input: {
  readonly conditionScore: number;
  readonly feedSufficiency: number;
  readonly waterSufficiency: number;
  readonly healthPct: number;
  readonly thermalStress?: number;
  readonly diseaseSeverity?: number;
  readonly deficiencySeverity?: number;
  readonly husbandryStress?: number;
}): ConditionDriftResult {
  const condition = assertCondition(input.conditionScore);
  const feed = clamp01(input.feedSufficiency);
  const water = clamp01(input.waterSufficiency);
  const health = clamp01(input.healthPct / 100);
  const thermal = Math.max(0, input.thermalStress ?? 0);
  const disease = clamp01(input.diseaseSeverity ?? 0);
  const deficiency = clamp01(input.deficiencySeverity ?? 0);
  const husbandry = Math.max(0, input.husbandryStress ?? 0);
  const reasons: string[] = [];
  let delta = 0.02;
  if (deficiency > 0) {
    delta -= deficiency * 0.05;
    reasons.push('mineral deficiency');
  }
  if (feed < 1) {
    delta -= (1 - feed) * 0.25;
    reasons.push('feed shortfall');
  }
  if (water < 1) {
    delta -= (1 - water) * 0.35;
    reasons.push('water shortfall');
  }
  if (thermal > 0) {
    delta -= thermal * 0.15;
    reasons.push('thermal stress');
  }
  if (disease > 0) {
    delta -= disease * 0.2;
    reasons.push('disease load');
  }
  if (husbandry > 0) {
    delta -= husbandry * 0.15;
    reasons.push('husbandry pressure');
  }
  if (health < 0.5) {
    delta -= 0.1;
    reasons.push('low health');
  } else if (health > 0.85 && feed >= 1 && water >= 1) {
    delta += 0.02;
  }
  const conditionScore = Math.max(1, Math.min(5, condition + delta));
  const healthDelta =
    delta < 0 ? Math.max(-2, delta * 8) : Math.min(0.5, delta * 4);
  return {
    conditionScore: Math.round(conditionScore * 100) / 100,
    healthDelta: Math.round(healthDelta * 100) / 100,
    reasons,
  };
}

/**
 * Expected daily mortality from starvation, thirst, condition, thermal load,
 * crowding, disease and age. Returns an expected rate plus integer head loss.
 */
export function dailyMortality(
  input: DailyMortalityInput,
): DailyMortalityResult {
  if (!Number.isSafeInteger(input.head) || input.head < 0) {
    throw new RangeError('head must be a non-negative safe integer');
  }
  const condition = assertCondition(input.conditionScore);
  const health = clamp01(input.healthPct / 100);
  const feed = clamp01(input.feedSufficiency);
  const water = clamp01(input.waterSufficiency);
  const thermal = Math.max(0, input.thermalStress ?? 0);
  const crowding = Math.max(0, input.overcrowding ?? 0);
  const disease = clamp01(input.diseaseSeverity ?? 0);
  const age = input.ageClass ?? 'adult';
  const neonatalCover = clamp01(input.neonatalCover ?? 1);
  const newbornShare = clamp01(input.newbornShare ?? 0);
  const deficiency = clamp01(input.deficiencySeverity ?? 0);
  const causes: string[] = [];
  let rate = 0.0002;
  if (feed < 1) {
    rate += (1 - feed) * 0.02;
    causes.push('feed');
  }
  if (water < 1) {
    rate += (1 - water) * 0.035;
    causes.push('water');
  }
  if (condition < 3) {
    rate += (3 - condition) * 0.004;
    causes.push('condition');
  }
  if (health < 0.6) {
    rate += (0.6 - health) * 0.01;
    causes.push('health');
  }
  if (thermal > 0.5) {
    rate += (thermal - 0.5) * 0.01;
    causes.push('thermal');
  }
  if (crowding > 0.85) {
    rate += (crowding - 0.85) * 0.02;
    causes.push('crowding');
  }
  if (disease > 0) {
    rate += disease * 0.02;
    causes.push('disease');
  }
  if (age === 'young') {
    rate += 0.002;
    causes.push('young stock');
  } else if (age === 'old') {
    rate += 0.001;
    causes.push('aged stock');
  }
  if (newbornShare > 0) {
    const uncovered = (1 - neonatalCover) * newbornShare;
    if (uncovered > 0) {
      rate += uncovered * 0.02;
      causes.push('colostrum missed');
    }
  }
  if (deficiency > 0) {
    rate += deficiency * 0.006;
    causes.push('mineral deficiency');
  }
  const bounded = Math.min(1, rate);
  const headLost =
    bounded >= 0.5
      ? Math.ceil(input.head * bounded)
      : Math.floor(input.head * bounded);
  return {
    rate: Math.round(bounded * 100000) / 100000,
    headLost: Math.max(0, Math.min(input.head, headLost)),
    causes,
  };
}

/** Daily requirement coverage from stored reserves. */
export function reserveCoverageDays(
  reserve: number,
  dailyNeed: number,
): number {
  if (!Number.isFinite(reserve) || reserve < 0) {
    throw new RangeError('reserve must be finite and non-negative');
  }
  if (!Number.isFinite(dailyNeed) || dailyNeed < 0) {
    throw new RangeError('daily need must be finite and non-negative');
  }
  if (dailyNeed === 0) return Number.POSITIVE_INFINITY;
  return reserve / dailyNeed;
}

export function reserveCoverageDaysForHerd(
  reserve: number,
  dailyNeedPerHead: number,
  head: number,
): number {
  return reserveCoverageDays(reserve, dailyNeedPerHead * Math.max(0, head));
}

/** Per-head need rows for the herd's deterministic nutrition allocator. */
export function herdNutritionNeeds(
  herdId: string,
  head: number,
  feedNeedPerHead: number,
  waterNeedPerHead: number,
): HeadNeed[] {
  const count = Math.max(0, Math.floor(head));
  const needs: HeadNeed[] = [];
  for (let index = 0; index < count; index += 1) {
    needs.push({
      id: `${herdId}:${index}`,
      feedNeed: feedNeedPerHead,
      waterNeed: waterNeedPerHead,
    });
  }
  return needs;
}

/** Structured reserve alert with the enabling tool that clears it. */
export interface ReserveAlertDetail {
  readonly kind: 'feed_quality' | 'water_frozen' | 'feed_cover' | 'water_cover';
  readonly message: string;
  readonly enablingTool: 'manage_livestock' | 'manage_water';
  readonly action?: 'feed' | 'fill';
}

/** Builds the agent-facing reserve quality/coverage report for one herd. */
export function reserveQualityReport(input: {
  readonly herdId?: string;
  readonly feedReserveKg: number;
  readonly feedReserveValueCents: number;
  readonly waterReserveL: number;
  readonly tMinC: number;
  readonly heatedWater?: boolean;
  readonly waterQualityScore?: number;
  readonly troughSpaces?: number;
  readonly flowLpm?: number;
  readonly waterSizing?: {
    readonly adequate: boolean;
    readonly requiredSpaces: number;
    readonly requiredFlowLpm: number;
  } | null;
  readonly dailyFeedKg: number;
  readonly dailyWaterL: number;
  readonly head?: number;
}): {
  readonly feedQuality: number;
  readonly waterQuality: number;
  readonly frozenWaterFraction: number;
  readonly usableFeedKg: number;
  readonly usableWaterL: number;
  readonly feedDaysRemaining: number;
  readonly waterDaysRemaining: number;
  readonly alerts: readonly string[];
  readonly alertDetails: readonly ReserveAlertDetail[];
  readonly worstHunger: HungerTier;
  readonly worstThirst: ThirstTier;
  readonly affectedHead: number;
  readonly hungryHeads: number;
  readonly thirstyHeads: number;
  readonly hungryShare: number;
  readonly thirstyShare: number;
  readonly feedShare: number;
  readonly waterShare: number;
  readonly feedShortfall: boolean;
  readonly waterShortfall: boolean;
} {
  const valuePerKg =
    input.feedReserveKg > 0
      ? input.feedReserveValueCents / input.feedReserveKg
      : NOMINAL_FEED_VALUE_CENTS_PER_KG;
  const feedQuality = feedQualityFromValue(valuePerKg);
  const frozenWaterFraction = waterFreezeFraction(
    input.tMinC,
    input.heatedWater,
  );
  const freezeShare = 1 - frozenWaterFraction;
  const qualityShare = Number.isFinite(input.waterQualityScore)
    ? Math.max(0, Math.min(1, input.waterQualityScore ?? 1))
    : 1;
  const sizingShare =
    input.waterSizing === null ||
    input.waterSizing === undefined ||
    input.waterSizing.adequate
      ? 1
      : Math.max(
          0,
          Math.min(
            (input.troughSpaces ?? 0) /
              Math.max(1, input.waterSizing.requiredSpaces),
            (input.flowLpm ?? 0) /
              Math.max(0.1, input.waterSizing.requiredFlowLpm),
          ),
        );
  const waterQuality = Math.max(
    0,
    Math.min(1, freezeShare * qualityShare * sizingShare),
  );
  const usableFeedKg = usableReserve(input.feedReserveKg, feedQuality);
  const usableWaterL = usableReserve(input.waterReserveL, waterQuality);
  const head = input.head === undefined ? 1 : Math.max(0, input.head);
  const feedDays = reserveCoverageDaysForHerd(
    usableFeedKg,
    input.dailyFeedKg,
    head,
  );
  const waterDays = reserveCoverageDaysForHerd(
    usableWaterL,
    input.dailyWaterL,
    head,
  );
  const alerts: string[] = [];
  const alertDetails: ReserveAlertDetail[] = [];
  const pushAlert = (detail: ReserveAlertDetail): void => {
    alerts.push(detail.message);
    alertDetails.push(detail);
  };
  if (feedQuality < 0.8) {
    pushAlert({
      kind: 'feed_quality',
      message: 'low feed quality',
      enablingTool: 'manage_livestock',
      action: 'feed',
    });
  }
  if (frozenWaterFraction > 0) {
    pushAlert({
      kind: 'water_frozen',
      message: 'water frozen',
      enablingTool: 'manage_water',
    });
  }
  if (feedDays < 1) {
    pushAlert({
      kind: 'feed_cover',
      message: 'feed under one day',
      enablingTool: 'manage_livestock',
      action: 'feed',
    });
  }
  if (waterDays < 1) {
    pushAlert({
      kind: 'water_cover',
      message: 'water under one day',
      enablingTool: 'manage_water',
      action: 'fill',
    });
  }
  const nutrition = herdDetailNutritionStatus({
    herdId: input.herdId ?? '',
    needs: herdNutritionNeeds(
      input.herdId ?? '',
      head,
      input.dailyFeedKg,
      input.dailyWaterL,
    ),
    usableFeed: usableFeedKg,
    usableWater: usableWaterL,
  });
  return {
    feedQuality,
    waterQuality,
    frozenWaterFraction,
    usableFeedKg: Math.round(usableFeedKg * 100) / 100,
    usableWaterL: Math.round(usableWaterL * 100) / 100,
    feedDaysRemaining: roundDays(feedDays),
    waterDaysRemaining: roundDays(waterDays),
    alerts,
    alertDetails,
    worstHunger: nutrition.worstHunger,
    worstThirst: nutrition.worstThirst,
    affectedHead: nutrition.affectedHead,
    hungryHeads: nutrition.hungryHeads,
    thirstyHeads: nutrition.thirstyHeads,
    hungryShare: nutrition.hungryShare,
    thirstyShare: nutrition.thirstyShare,
    feedShare: nutrition.feedShare,
    waterShare: nutrition.waterShare,
    feedShortfall: nutrition.feedShortfall,
    waterShortfall: nutrition.waterShortfall,
  };
}

export const UNBOUNDED_DAYS_SENTINEL = 999;

export function publishedCoverDays(reserve: number, dailyNeed: number): number {
  return roundDays(reserveCoverageDays(reserve, dailyNeed));
}

export function publishedGrazingDaysAvailable(
  pasture: PastureState,
  herd: GrazingHerd,
  utilizationPct = 50,
): number {
  return roundDays(grazingDaysAvailable(pasture, herd, utilizationPct));
}

export interface PublishedReserveStatus {
  readonly feedDaysRemaining: number;
  readonly waterDaysRemaining: number;
  readonly grazingDaysAvailable: number;
  readonly alerts: readonly string[];
}

export function publishedReserveStatus(input: {
  readonly herdId?: string;
  readonly feedReserveKg: number;
  readonly feedReserveValueCents: number;
  readonly waterReserveL: number;
  readonly tMinC: number;
  readonly heatedWater?: boolean;
  readonly waterQualityScore?: number;
  readonly troughSpaces?: number;
  readonly flowLpm?: number;
  readonly waterSizing?: {
    readonly adequate: boolean;
    readonly requiredSpaces: number;
    readonly requiredFlowLpm: number;
  } | null;
  readonly dailyFeedKg: number;
  readonly dailyWaterL: number;
  readonly head: number;
  readonly pasture?: PastureState;
  readonly utilizationPct?: number;
  readonly dailyForageKgPerAu?: number;
  readonly animalUnitPerHead?: number;
}): PublishedReserveStatus {
  const report = reserveQualityReport(input);
  const grazingDays =
    input.pasture === undefined
      ? 0
      : publishedGrazingDaysAvailable(
          input.pasture,
          {
            head: input.head,
            animalUnitPerHead: input.animalUnitPerHead ?? 1,
            dailyForageKgPerAu: input.dailyForageKgPerAu ?? input.dailyFeedKg,
          },
          input.utilizationPct,
        );
  return {
    feedDaysRemaining: publishedCoverDays(
      report.usableFeedKg,
      input.dailyFeedKg * Math.max(0, input.head),
    ),
    waterDaysRemaining: publishedCoverDays(
      report.usableWaterL,
      input.dailyWaterL * Math.max(0, input.head),
    ),
    grazingDaysAvailable: grazingDays,
    alerts: report.alerts,
  };
}

/** Round days.
 *
 * Phase-2 §F append-only block below (per-head hunger/thirst + cohort
 * welfare flags). Nothing above this line changed: every legacy export keeps
 * its exact math so `herd`-detail timing is bit-identical; `individual`
 * detail only adds attribution.
 */

/** Per-head hunger tier from a single head's feed share (allocated/need). */
export type HungerTier = 'ok' | 'hungry' | 'starving';

/** Per-head thirst tier from a single head's water share. */
export type ThirstTier = 'ok' | 'thirsty' | 'parched';

/** Threshold below which a shortfall counts as severe (sub-tier only). */
export const HUNGER_SEVERE_SHARE = 0.5;

/** Threshold below which a water shortfall counts as severe (sub-tier only). */
export const THIRST_SEVERE_SHARE = 0.5;

/** Hunger tier: `ok` iff share >= 1, so `tier !== 'ok'` ⟺ legacy shortfall. */
export function hungerTierForShare(feedShare: number): HungerTier {
  if (!Number.isFinite(feedShare) || feedShare < 0) {
    throw new RangeError('feed share must be finite and non-negative');
  }
  if (feedShare >= 1) return 'ok';
  if (feedShare >= HUNGER_SEVERE_SHARE) return 'hungry';
  return 'starving';
}

/** Thirst tier: `ok` iff share >= 1, so `tier !== 'ok'` ⟺ legacy shortfall. */
export function thirstTierForShare(waterShare: number): ThirstTier {
  if (!Number.isFinite(waterShare) || waterShare < 0) {
    throw new RangeError('water share must be finite and non-negative');
  }
  if (waterShare >= 1) return 'ok';
  if (waterShare >= THIRST_SEVERE_SHARE) return 'thirsty';
  return 'parched';
}

/** One head's materialized share of the herd reserve (0..1, capped). */
export interface HeadNutritionShare {
  readonly id: string;
  readonly feedShare: number;
  readonly waterShare: number;
}

/** One head's share plus its hunger/thirst tiers. */
export interface HeadNutritionTier extends HeadNutritionShare {
  readonly hunger: HungerTier;
  readonly thirst: ThirstTier;
}

/** Cohort welfare flags rolled from per-head tiers (worst + prevalence). */
export interface CohortNutritionFlags {
  readonly head: number;
  /** Heads with feedShare < 1 (exactly the legacy `feed shortfall` set). */
  readonly hungryHeads: number;
  /** Heads with waterShare < 1 (exactly the legacy `water shortfall` set). */
  readonly thirstyHeads: number;
  readonly hungryShare: number;
  readonly thirstyShare: number;
  readonly worstHunger: HungerTier;
  readonly worstThirst: ThirstTier;
  /** Deterministic id-sorted attribution for the hungry/thirsty heads. */
  readonly hungryIds: readonly string[];
  readonly thirstyIds: readonly string[];
  /** Legacy-timing booleans: true iff the corresponding count is > 0. */
  readonly feedShortfall: boolean;
  readonly waterShortfall: boolean;
}

/** Herd need entry for the deterministic pro-rata allocator. */
export interface HeadNeed {
  readonly id: string;
  readonly feedNeed: number;
  readonly waterNeed: number;
  readonly cohortId?: string;
}

function assertUsable(usable: number, label: string): void {
  if (!Number.isFinite(usable) || usable < 0) {
    throw new RangeError(`${label} must be finite and non-negative`);
  }
}

function assertNeed(need: number): void {
  if (!Number.isFinite(need) || need < 0) {
    throw new RangeError('need must be finite and non-negative');
  }
}

/**
 * Deterministically shares each usable reserve in proportion to per-head need.
 * A shortage therefore affects all heads according to the same coverage
 * fraction instead of prioritizing animals by id. No RNG is consumed, and the
 * legacy shortfall booleans still turn on exactly when usable supply is below
 * total need.
 */
export function allocateProportionalShares(
  needs: readonly HeadNeed[],
  usableFeed: number,
  usableWater: number,
): HeadNutritionShare[] {
  assertUsable(usableFeed, 'usable feed reserve');
  assertUsable(usableWater, 'usable water reserve');
  const sorted = [...needs].sort((firstNeed, secondNeed) =>
    compareCodeUnits(firstNeed.id, secondNeed.id),
  );
  let totalFeedNeed = 0;
  let totalWaterNeed = 0;
  for (const entry of sorted) {
    assertNeed(entry.feedNeed);
    assertNeed(entry.waterNeed);
    totalFeedNeed += entry.feedNeed;
    totalWaterNeed += entry.waterNeed;
  }
  if (!Number.isFinite(totalFeedNeed) || !Number.isFinite(totalWaterNeed)) {
    throw new RangeError('total feed and water needs must be finite');
  }
  const feedShare =
    totalFeedNeed > 0 ? Math.min(1, usableFeed / totalFeedNeed) : 1;
  const waterShare =
    totalWaterNeed > 0 ? Math.min(1, usableWater / totalWaterNeed) : 1;
  return sorted.map((entry) => ({
    id: entry.id,
    feedShare: entry.feedNeed > 0 ? feedShare : 1,
    waterShare: entry.waterNeed > 0 ? waterShare : 1,
  }));
}

/**
 * Tiers every head's shares without changing their timing.
 */
export function tierHeadsNutrition(
  heads: readonly HeadNutritionShare[],
): HeadNutritionTier[] {
  return heads.map((head) => ({
    ...head,
    hunger: hungerTierForShare(head.feedShare),
    thirst: thirstTierForShare(head.waterShare),
  }));
}

/**
 * Rolls per-head tiers to cohort flags: worst-case tier plus the
 * share-below-threshold (count, prevalence, sorted ids). `feedShortfall` is
 * `hungryHeads > 0`, i.e. the legacy `< 1` tier on the same shares.
 */
export function rollupCohortNutritionFlags(
  heads: readonly HeadNutritionShare[],
): CohortNutritionFlags {
  const tiered = tierHeadsNutrition(heads);
  const hungry = tiered
    .filter((headShare) => headShare.feedShare < 1)
    .map((headShare) => headShare.id)
    .sort();
  const thirsty = tiered
    .filter((headShare) => headShare.waterShare < 1)
    .map((headShare) => headShare.id)
    .sort();
  const rankHunger: Record<HungerTier, number> = {
    ok: 0,
    hungry: 1,
    starving: 2,
  };
  const rankThirst: Record<ThirstTier, number> = {
    ok: 0,
    thirsty: 1,
    parched: 2,
  };
  let worstHunger: HungerTier = 'ok';
  let worstThirst: ThirstTier = 'ok';
  for (const h of tiered) {
    if (rankHunger[h.hunger] > rankHunger[worstHunger]) worstHunger = h.hunger;
    if (rankThirst[h.thirst] > rankThirst[worstThirst]) worstThirst = h.thirst;
  }
  const head = tiered.length;
  return {
    head,
    hungryHeads: hungry.length,
    thirstyHeads: thirsty.length,
    hungryShare:
      head === 0 ? 0 : Math.round((hungry.length / head) * 1000) / 1000,
    thirstyShare:
      head === 0 ? 0 : Math.round((thirsty.length / head) * 1000) / 1000,
    worstHunger,
    worstThirst,
    hungryIds: hungry,
    thirstyIds: thirsty,
    feedShortfall: hungry.length > 0,
    waterShortfall: thirsty.length > 0,
  };
}

/**
 * Total-preserving normalization: rescales per-head needs so Σ feed ≡
 * feedTotal and Σ water ≡ waterTotal (the legacy herd tick's head × base
 * denominators), keeping each head's intake shape. The last head absorbs
 * float residue so the totals are bit-exact and the cohort shortfall
 * booleans fire on the same tick as the legacy share < 1 tier.
 */
export function normalizeNeedsToTotals(
  needs: readonly HeadNeed[],
  feedTotal: number,
  waterTotal: number,
): HeadNeed[] {
  assertUsable(feedTotal, 'feed total');
  assertUsable(waterTotal, 'water total');
  const feedSum = needs.reduce(
    (runningTotal, need) => runningTotal + need.feedNeed,
    0,
  );
  const waterSum = needs.reduce(
    (runningTotal, need) => runningTotal + need.waterNeed,
    0,
  );
  const scaled = needs.map((need) => ({
    ...need,
    feedNeed:
      feedSum > 0 && feedTotal > 0
        ? (need.feedNeed * feedTotal) / feedSum
        : feedTotal / Math.max(1, needs.length),
    waterNeed:
      waterSum > 0 && waterTotal > 0
        ? (need.waterNeed * waterTotal) / waterSum
        : waterTotal / Math.max(1, needs.length),
  }));
  const reFeed = scaled.reduce(
    (runningTotal, need) => runningTotal + need.feedNeed,
    0,
  );
  const reWater = scaled.reduce(
    (runningTotal, need) => runningTotal + need.waterNeed,
    0,
  );
  return scaled.map((need, needIndex) =>
    needIndex === scaled.length - 1
      ? {
          ...need,
          feedNeed: Math.max(0, need.feedNeed + (feedTotal - reFeed)),
          waterNeed: Math.max(0, need.waterNeed + (waterTotal - reWater)),
        }
      : need,
  );
}

/**
 * Herd-wide sequential fill grouped back to cohorts: allocate once across the
 * whole herd (reserves are herd-level), then roll each cohort's subset.
 * Herd `feedShortfall` ⟺ at least one cohort flags, same tick as legacy.
 */
export function rollupCohortsHungerThirst(
  needs: readonly HeadNeed[],
  usableFeed: number,
  usableWater: number,
): {
  readonly heads: readonly HeadNutritionTier[];
  readonly flags: CohortNutritionFlags;
  readonly byCohort: Readonly<Record<string, CohortNutritionFlags>>;
} {
  const heads = tierHeadsNutrition(
    allocateProportionalShares(needs, usableFeed, usableWater),
  );
  const cohortOf = new Map(
    needs.map((need) => [need.id, need.cohortId ?? 'C1']),
  );
  const groups = new Map<string, HeadNutritionShare[]>();
  for (const h of heads) {
    const key = cohortOf.get(h.id) ?? 'C1';
    const rows = groups.get(key);
    const share: HeadNutritionShare = {
      id: h.id,
      feedShare: h.feedShare,
      waterShare: h.waterShare,
    };
    if (rows === undefined) groups.set(key, [share]);
    else rows.push(share);
  }
  const byCohort: Record<string, CohortNutritionFlags> = {};
  for (const [key, rows] of groups)
    byCohort[key] = rollupCohortNutritionFlags(rows);
  return { heads, flags: rollupCohortNutritionFlags(heads), byCohort };
}

function roundDays(value: number): number {
  return Number.isFinite(value) ? Math.round(value * 10) / 10 : 999;
}

function assertCondition(value: number): number {
  if (!Number.isFinite(value) || value < 1 || value > 5) {
    throw new RangeError('condition score must be between 1 and 5');
  }
  return value;
}

/** Clamp01. */
function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export const DEFAULT_FEED_ALERT_DAYS = 3;
export const DEFAULT_ALERT_DAILY_FEED_KG_PER_HEAD = 5;
export const DEFAULT_ALERT_DAILY_WATER_L_PER_HEAD = 30;
export const DEFAULT_ALERT_T_MIN_C = 10;
export const CONDITION_FALLING_SLOPE = -0.05;

export interface ReserveAlert {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool: string;
  readonly action?: 'feed' | 'fill';
}

export interface ReserveAlertOptions {
  readonly feedAlertDays?: number;
  readonly tMinC?: number;
  readonly heatedWater?: boolean;
  readonly dailyFeedKgPerHead?: number;
  readonly dailyWaterLPerHead?: number;
  /** Per-herd tMinC override, so alerts use the resolved day weather. */
  readonly tMinCPerHerd?: (
    herd: FarmState['livestock'][number],
  ) => number | undefined;
  /** Per-herd feed-need override (species + winter ration aware). */
  readonly dailyFeedKgPerHerd?: (
    herd: FarmState['livestock'][number],
  ) => number;
  /** Per-herd water-need override (species catalog baseline aware). */
  readonly dailyWaterLPerHerd?: (
    herd: FarmState['livestock'][number],
  ) => number | undefined;
  /** Per-herd heating authority (shared stock-water round). */
  readonly heatedWaterPerHerd?: (
    herd: FarmState['livestock'][number],
  ) => boolean;
}

function conditionSlopePerEntry(scores: readonly number[] | undefined): number {
  const entries = (scores ?? []).filter((score) => Number.isFinite(score));
  if (entries.length < 2) return 0;
  const n = entries.length;
  const meanX = (n - 1) / 2;
  const meanY = entries.reduce((total, score) => total + score, 0) / n;
  let numerator = 0;
  let denominator = 0;
  entries.forEach((score, index) => {
    numerator += (index - meanX) * (score - meanY);
    denominator += (index - meanX) * (index - meanX);
  });
  return denominator > 0
    ? Math.round((numerator / denominator) * 1000) / 1000
    : 0;
}

export function conditionTrendIsFalling(
  scores: readonly number[] | undefined,
): boolean {
  return conditionSlopePerEntry(scores) < CONDITION_FALLING_SLOPE;
}

export function reserveAlerts(
  state: FarmState,
  options: ReserveAlertOptions = {},
): readonly ReserveAlert[] {
  const alertDays = Math.max(
    0,
    options.feedAlertDays ?? DEFAULT_FEED_ALERT_DAYS,
  );
  const tMinC = options.tMinC ?? DEFAULT_ALERT_T_MIN_C;
  const dailyFeedKg =
    options.dailyFeedKgPerHead === undefined
      ? undefined
      : Math.max(0, options.dailyFeedKgPerHead);
  const dailyWaterL =
    options.dailyWaterLPerHead === undefined
      ? undefined
      : Math.max(0, options.dailyWaterLPerHead);
  const droughtActive = droughtActiveForState(state, state.clock);
  const alerts: ReserveAlert[] = [];
  for (const herd of state.livestock ?? []) {
    const herdTMinC = options.tMinCPerHerd?.(herd) ?? tMinC;
    const herdDailyFeedKg = Math.max(
      0,
      options.dailyFeedKgPerHerd?.(herd) ??
        dailyFeedKg ??
        DAILY_FEED_KG_PER_HEAD[herd.speciesId] ??
        DEFAULT_ALERT_DAILY_FEED_KG_PER_HEAD,
    );
    const herdDailyWaterL = Math.max(
      0,
      options.dailyWaterLPerHerd?.(herd) ??
        dailyWaterL ??
        DAILY_WATER_L_PER_HEAD[herd.speciesId] ??
        DEFAULT_ALERT_DAILY_WATER_L_PER_HEAD,
    );
    const herdHeated =
      options.heatedWaterPerHerd?.(herd) ??
      options.heatedWater ??
      herd.waterQuality?.heated === true;
    const report = reserveQualityReport({
      herdId: herd.id,
      feedReserveKg: herd.feedReserveKg ?? 0,
      feedReserveValueCents: herd.feedReserveValueCents ?? 0,
      waterReserveL: herd.waterReserveL ?? 0,
      tMinC: herdTMinC,
      heatedWater: herdHeated,
      ...(herd.waterQuality?.qualityScore === undefined
        ? {}
        : { waterQualityScore: herd.waterQuality.qualityScore }),
      ...(herd.waterQuality?.troughSpaces === undefined
        ? {}
        : { troughSpaces: herd.waterQuality.troughSpaces }),
      ...(herd.waterQuality?.flowLpm === undefined
        ? {}
        : { flowLpm: herd.waterQuality.flowLpm }),
      waterSizing: herdWaterSizing(
        herd.speciesId,
        herd.head,
        herd.waterQuality,
      ),
      dailyFeedKg: herdDailyFeedKg,
      dailyWaterL: dailyWaterNeedLPerHead(herdDailyWaterL, droughtActive),
      head: herd.head,
    });
    if (report.feedDaysRemaining < alertDays) {
      alerts.push({
        id: `reserve:feed:${herd.id}`,
        kind: 'event',
        message: `${herd.id} feed cover ${report.feedDaysRemaining}d is under ${alertDays}d`,
        severity: report.feedDaysRemaining < 1 ? 'high' : 'medium',
        enablingTool: 'manage_livestock',
        action: 'feed',
      });
    }
    if (report.waterDaysRemaining < alertDays) {
      alerts.push({
        id: `reserve:water:${herd.id}`,
        kind: 'event',
        message: `${herd.id} water cover ${report.waterDaysRemaining}d is under ${alertDays}d${droughtActive ? ' (drought 1.5x demand)' : ''}`,
        severity: report.waterDaysRemaining < 1 ? 'high' : 'medium',
        enablingTool: 'manage_water',
        action: 'fill',
      });
    }
    if (report.frozenWaterFraction > 0) {
      alerts.push({
        id: `reserve:water-frozen:${herd.id}`,
        kind: 'event',
        message: `${herd.id} water is ${Math.round(report.frozenWaterFraction * 100)}% frozen; thaw or heat`,
        severity: 'medium',
        enablingTool: 'manage_water',
      });
    }
    if (conditionTrendIsFalling(herd.conditionScoreHistory)) {
      alerts.push({
        id: `reserve:condition:${herd.id}`,
        kind: 'event',
        message: `${herd.id} body condition is falling; check feed and health`,
        severity: 'medium',
        enablingTool: 'get_herd_status',
      });
    }
    alerts.push(
      ...nutritionShareAlerts(
        nutritionStatusFromReport(herd.id, report, herd.head),
      ),
    );
  }
  return alerts;
}

export interface HerdDetailNutritionStatus {
  readonly herdId: string;
  readonly head: number;
  readonly worstHunger: HungerTier;
  readonly worstThirst: ThirstTier;
  readonly affectedHead: number;
  readonly hungryHeads: number;
  readonly thirstyHeads: number;
  readonly hungryShare: number;
  readonly thirstyShare: number;
  readonly feedShare: number;
  readonly waterShare: number;
  readonly feedShortfall: boolean;
  readonly waterShortfall: boolean;
}

/** Projects a reserve report into the herd-detail nutrition status shape. */
export function nutritionStatusFromReport(
  herdId: string,
  report: Pick<
    ReturnType<typeof reserveQualityReport>,
    | 'worstHunger'
    | 'worstThirst'
    | 'affectedHead'
    | 'hungryHeads'
    | 'thirstyHeads'
    | 'hungryShare'
    | 'thirstyShare'
    | 'feedShare'
    | 'waterShare'
    | 'feedShortfall'
    | 'waterShortfall'
  >,
  head: number,
): HerdDetailNutritionStatus {
  return {
    herdId,
    head,
    worstHunger: report.worstHunger,
    worstThirst: report.worstThirst,
    affectedHead: report.affectedHead,
    hungryHeads: report.hungryHeads,
    thirstyHeads: report.thirstyHeads,
    hungryShare: report.hungryShare,
    thirstyShare: report.thirstyShare,
    feedShare: report.feedShare,
    waterShare: report.waterShare,
    feedShortfall: report.feedShortfall,
    waterShortfall: report.waterShortfall,
  };
}

/** Trough/flow sizing from persisted water records, mirroring sizeWater. */
export function herdWaterSizing(
  speciesId: string,
  head: number,
  waterQuality:
    | { readonly troughSpaces?: number; readonly flowLpm?: number }
    | undefined,
): {
  readonly adequate: boolean;
  readonly requiredSpaces: number;
  readonly requiredFlowLpm: number;
} | null {
  const troughSpaces = waterQuality?.troughSpaces;
  const flowLpm = waterQuality?.flowLpm;
  if (troughSpaces === undefined || flowLpm === undefined) return null;
  const safeHead = Math.max(1, Math.floor(head));
  const perSpace =
    speciesId === 'dairy_cow' || speciesId === 'beef_cow_calf' ? 10 : 20;
  const requiredSpaces = Math.max(1, Math.ceil(safeHead / perSpace));
  const requiredFlowLpm = Math.round((safeHead / 10) * 0.5 * 10) / 10;
  return {
    adequate: troughSpaces >= requiredSpaces && flowLpm >= requiredFlowLpm,
    requiredSpaces,
    requiredFlowLpm,
  };
}

export function herdDetailNutritionStatus(input: {
  readonly herdId: string;
  readonly needs: readonly HeadNeed[];
  readonly usableFeed: number;
  readonly usableWater: number;
}): HerdDetailNutritionStatus {
  const { flags } = rollupCohortsHungerThirst(
    input.needs,
    input.usableFeed,
    input.usableWater,
  );
  const affected = new Set([...flags.hungryIds, ...flags.thirstyIds]);
  const totalFeedNeed = input.needs.reduce(
    (total, need) => total + need.feedNeed,
    0,
  );
  const totalWaterNeed = input.needs.reduce(
    (total, need) => total + need.waterNeed,
    0,
  );
  return {
    herdId: input.herdId,
    head: flags.head,
    worstHunger: flags.worstHunger,
    worstThirst: flags.worstThirst,
    affectedHead: affected.size,
    hungryHeads: flags.hungryHeads,
    thirstyHeads: flags.thirstyHeads,
    hungryShare: flags.hungryShare,
    thirstyShare: flags.thirstyShare,
    feedShare:
      totalFeedNeed > 0 ? Math.min(1, input.usableFeed / totalFeedNeed) : 1,
    waterShare:
      totalWaterNeed > 0 ? Math.min(1, input.usableWater / totalWaterNeed) : 1,
    feedShortfall: flags.feedShortfall,
    waterShortfall: flags.waterShortfall,
  };
}

export function nutritionShareAlerts(
  status: HerdDetailNutritionStatus,
): readonly ReserveAlert[] {
  const alerts: ReserveAlert[] = [];
  if (status.feedShortfall) {
    alerts.push({
      id: `nutrition:feed-share:${status.herdId}`,
      kind: 'event',
      message: `${status.herdId} ${status.hungryHeads}/${status.head} heads short of feed (worst ${status.worstHunger})`,
      severity: status.worstHunger === 'starving' ? 'high' : 'medium',
      enablingTool: 'manage_livestock',
      action: 'feed',
    });
  }
  if (status.waterShortfall) {
    alerts.push({
      id: `nutrition:water-share:${status.herdId}`,
      kind: 'event',
      message: `${status.herdId} ${status.thirstyHeads}/${status.head} heads short of water (worst ${status.worstThirst})`,
      severity: status.worstThirst === 'parched' ? 'high' : 'medium',
      enablingTool: 'manage_water',
    });
  }
  return alerts;
}
