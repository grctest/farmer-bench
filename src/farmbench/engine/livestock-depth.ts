/** Pure livestock reference helpers split from livestock.ts for file-size limits. */
import { uniqueNoticeId } from '../core/ids.ts';

import { milkSccDiscountFactor } from './dairy-operations.ts';
import {
  HEAT_BANDS,
  HEAT_REFERENCE_HUMIDITY_PCT,
} from './livestock-constants.ts';
import { WOOL_LB_PER_SHEEP_SHEARING } from './livestock-husbandry.ts';
import { HEAT_STRESS_TEMP_C } from './safety-system.ts';
import type { NoticeState } from './state/types.ts';

declare module './state/storage-state.ts' {
  interface InventoryLotState {
    readonly hazardAssay?: 'safe' | 'suspect' | 'contaminated';
    readonly quarantined?: boolean;
  }
}

// @lat: [[nutrient-herd-detail#Nutrient management and herd detail#Body condition and hazards]]
/** Body condition score 1–5. */
export function bodyConditionScore(kgLive: number, kgTarget: number): number {
  const ratio = kgLive / kgTarget;
  if (ratio >= 0.9) return 5;
  if (ratio >= 0.8) return 4;
  if (ratio >= 0.7) return 3;
  if (ratio >= 0.6) return 2;
  return 1;
}

/** Named BCS trend direction variant used across livestock depth. */
export type BcsTrendDirection = 'rising' | 'steady' | 'falling';

/** Structured BCS trend exchanged between livestock depth callers. */
export interface BcsTrend {
  readonly direction: BcsTrendDirection;
  /** Least-squares slope in condition points per scored entry. */
  readonly slopePerEntry: number;
  readonly entries: number;
  readonly note: string;
}

/**
 * BCS trend from a bounded oldest-first score history: the slope of the
 * least-squares line through the entries, with a ±0.05 dead band for
 * 'steady'. Short histories (under 2 entries) report steady with zero slope.
 */
export function bcsTrend(scores: readonly number[]): BcsTrend {
  const entries = scores.filter((score) => Number.isFinite(score));
  if (entries.length < 2) {
    return {
      direction: 'steady',
      slopePerEntry: 0,
      entries: entries.length,
      note: 'too few scores to call a trend',
    };
  }
  const n = entries.length;
  const meanX = (n - 1) / 2;
  const meanY = entries.reduce((total, score) => total + score, 0) / n;
  let num = 0;
  let den = 0;
  entries.forEach((score, index) => {
    num += (index - meanX) * (score - meanY);
    den += (index - meanX) * (index - meanX);
  });
  const slope = den > 0 ? num / den : 0;
  const slopePerEntry = Math.round(slope * 1000) / 1000;
  const direction: BcsTrendDirection =
    slopePerEntry > 0.05
      ? 'rising'
      : slopePerEntry < -0.05
        ? 'falling'
        : 'steady';
  return {
    direction,
    slopePerEntry,
    entries: n,
    note: `condition ${direction} at ${slopePerEntry} points per score over ${n} scores`,
  };
}

/** Structured feed-hazard trigger exchanged between livestock depth callers. */
export interface FeedHazardTrigger {
  readonly triggered: boolean;
  readonly risk: 'low' | 'medium' | 'high';
  readonly message: string;
}

/**
 * Feed-hazard lot trigger: the same ingredient lookup the tick gates on,
 * lifted into a reportable trigger so the active-lot downgrade is never
 * silent. Non-hazardous lots report calm; hazardous lots name the control.
 */
export function feedHazardTrigger(
  ingredient: string,
  amountKg: number,
): FeedHazardTrigger {
  const probe = feedHazard(ingredient, amountKg);
  if (!probe.hazardous) {
    return { triggered: false, risk: 'low', message: probe.note };
  }
  return {
    triggered: true,
    risk: probe.risk,
    message: `hazard lot ${ingredient} at ${amountKg} kg/head: ${probe.note}`,
  };
}

/** Structured feed-hazard lot notice exchanged between depth callers. */
export interface FeedHazardLotNotice {
  readonly code: 'FEED_HAZARD_LOT';
  readonly message: string;
}

/**
 * First-night notice behind the hazard-lot downgrade: returns the postable
 * notice, or null when calm, already warned, or not night. When the tick
 * supplies an explicit trigger (damp, spoiled, wet-held, copper-flagged or
 * ingredient hazard) it is used verbatim; otherwise the ingredient lookup is
 * consulted.
 */
export function feedHazardLotNotice(input: {
  readonly herdId: string;
  readonly ingredient: string;
  readonly amountKgPerHead: number;
  readonly clock: {
    readonly yearIndex: number;
    readonly day: number;
    readonly phase: NoticeState['phase'];
  };
  readonly night: boolean;
  readonly alreadyPosted: boolean;
  readonly trigger?: FeedHazardTrigger;
}): NoticeState | null {
  if (!input.night || input.alreadyPosted) return null;
  const trigger =
    input.trigger ?? feedHazardTrigger(input.ingredient, input.amountKgPerHead);
  if (!trigger.triggered) return null;
  return {
    id: uniqueNoticeId(
      `NOTICE-FEEDHAZARD-${input.herdId}-${input.clock.yearIndex}-${input.clock.day}`,
      [],
    ),
    day: input.clock.day,
    yearIndex: input.clock.yearIndex,
    phase: input.clock.phase,
    code: 'FEED_HAZARD_LOT',
    message: `${input.herdId} on ${trigger.message}`,
  };
}

/**
 * Next BCS history buffer: appended at night only once the tracking tool
 * seeded the buffer, capped at 14 entries. Untracked herds return undefined
 * and keep their legacy state exactly.
 */
export function nextBcsHistory(input: {
  readonly history: readonly number[] | undefined;
  readonly conditionScore: number;
  readonly head: number;
  readonly night: boolean;
}): readonly number[] | undefined {
  if (!input.night || input.history === undefined || input.head <= 0) {
    return undefined;
  }
  if (!Number.isFinite(input.conditionScore)) return input.history;
  return [...input.history, Math.round(input.conditionScore * 10) / 10].slice(
    -14,
  );
}

/** Mineral deficiency check given diet composition. */
export function mineralDeficiency(
  dietCpKg: number,
  mineral: 'copper' | 'selenium' | 'zinc' | 'iodine',
): {
  deficient: boolean;
  severity: 'low' | 'medium' | 'high';
  recommendation: string;
} {
  const thresholds: readonly {
    readonly m: string;
    readonly lowKg: number;
    readonly mediumKg: number;
  }[] = [
    { m: 'copper', lowKg: 0.5, mediumKg: 1.0 },
    { m: 'selenium', lowKg: 0.1, mediumKg: 0.2 },
    { m: 'zinc', lowKg: 1.0, mediumKg: 2.0 },
    { m: 'iodine', lowKg: 0.2, mediumKg: 0.5 },
  ];
  for (const t of thresholds) {
    if (dietCpKg < t.lowKg)
      return {
        deficient: true,
        severity: 'high',
        recommendation: `Supplement ${mineral} to at least ${t.lowKg} kg CP equivalents`,
      };
    if (dietCpKg < t.mediumKg)
      return {
        deficient: true,
        severity: 'medium',
        recommendation: `Add ${mineral} supplement at 0.5–1.0 kg/tonne`,
      };
  }
  return {
    deficient: false,
    severity: 'low',
    recommendation: 'Mineral levels adequate',
  };
}

/** One per-tick kg/head hazard profile: a catalog feed SKU or legacy ingredient. */
export interface FeedHazardProfile {
  readonly maxKgPerHead: number;
  readonly risk: 'low' | 'medium' | 'high';
  readonly note: string;
}

/**
 * Catalog-keyed feed-hazard table. Keys are the shipped feed product ids from
 * `catalog/data/products/feed.json` so the live tick and the feed handler
 * agree on real inventory lots; the legacy free-text ingredient names remain
 * accepted for direct callers and older reports. Thresholds are kg/head per
 * tick and sit above the catalog daily need of the species that normally eats
 * the SKU, so a clean lot at a normal dose stays calm.
 */
export const FEED_HAZARD_PROFILES: Readonly<Record<string, FeedHazardProfile>> =
  {
    hay: {
      maxKgPerHead: 10,
      risk: 'high',
      note: 'nitrate-rich forage: test nitrate < 0.5% and limit the dose',
    },
    silage: {
      maxKgPerHead: 10,
      risk: 'medium',
      note: 'silage: check fermentation and mold at high intake',
    },
    'cattle-grain': {
      maxKgPerHead: 4,
      risk: 'high',
      note: 'mold-prone grain: test for mycotoxins and limit the dose',
    },
    'tmr-ration': {
      maxKgPerHead: 10,
      risk: 'medium',
      note: 'mixed TMR: check for heating and mold at high intake',
    },
    'soy-meal': {
      maxKgPerHead: 2,
      risk: 'medium',
      note: 'soy meal: limit high-dose protein and mold residual',
    },
    'fodder-roots': {
      maxKgPerHead: 2,
      risk: 'medium',
      note: 'fodder roots: limit high-dose nitrate and soil contamination',
    },
    'layer-ration': {
      maxKgPerHead: 0.5,
      risk: 'medium',
      note: 'layer ration: check for mold at high dose',
    },
    'broiler-starter': {
      maxKgPerHead: 0.2,
      risk: 'medium',
      note: 'broiler starter: check for mold at high dose',
    },
    'broiler-grower': {
      maxKgPerHead: 0.2,
      risk: 'medium',
      note: 'broiler grower: check for mold at high dose',
    },
    'broiler-finisher': {
      maxKgPerHead: 0.2,
      risk: 'medium',
      note: 'broiler finisher: check for mold at high dose',
    },
    'nitrate-rich forage': {
      maxKgPerHead: 50,
      risk: 'high',
      note: 'Ensure nitrate test < 0.5%',
    },
    'moldy grain': {
      maxKgPerHead: 5,
      risk: 'high',
      note: 'Discard if visible mold or musty smell',
    },
    'whole cottonseed': {
      maxKgPerHead: 0.5,
      risk: 'medium',
      note: 'Limit to 0.5 kg/head/day',
    },
    urea: {
      maxKgPerHead: 0.1,
      risk: 'high',
      note: 'Never exceed 0.1 kg/head/day without vet supervision',
    },
  };

/** Feed hazard: identifies problematic catalog SKUs or ingredients by dose. */
export function feedHazard(
  ingredient: string,
  amountKg: number,
): { hazardous: boolean; risk: 'low' | 'medium' | 'high'; note: string } {
  const profile = FEED_HAZARD_PROFILES[ingredient];
  if (profile === undefined) {
    return { hazardous: false, risk: 'low', note: 'Unknown ingredient' };
  }
  if (amountKg > profile.maxKgPerHead) {
    return { hazardous: true, risk: profile.risk, note: profile.note };
  }
  return {
    hazardous: false,
    risk: 'low',
    note: 'Amount within safe limits',
  };
}

/**
 * Legacy fixed THI reference (≈32 C at 50% RH). No heat decision reads this
 * value any more: `heatStressDanger` and `stressIsDangerous(..., 'heat', rh)`
 * share the humidity-aware threshold. Kept exported for API compatibility.
 */
export const HEAT_DANGER_THI = HEAT_BANDS.heatDangerThi;
/** Danger threshold for wind chill in C (NWS hypothermia onset band). */
export const COLD_DANGER_WINDCHILL_C = -12;
/** Wind speed (m/s) below which wind chill equals the air temperature. */
const CALM_WIND_MPS = 1.34;
/** Tool call published alongside a thermal danger flag. */
export const THERMAL_ENABLING_TOOL = 'manage_livestock action:shelter';

// @lat: [[api-barrels#API barrels#Engine facets]]
/**
 * Temperature-humidity index (NWS, returned in Fahrenheit-equivalent units)
 * from air temperature C and relative humidity percent. The threshold is
 * derived from the live >=32 C health band at the day's humidity, so a
 * warning and the loss it predicts cannot disagree.
 */
export function heatStressIndex(tempC: number, rhPct: number): number {
  return Math.round(rawHeatStressIndex(tempC, rhPct));
}

function rawHeatStressIndex(tempC: number, rhPct: number): number {
  const humidity = Math.max(0, Math.min(100, rhPct));
  const tempF = (9 / 5) * tempC + 32;
  return tempF - 0.55 * (1 - humidity / 100) * (tempF - 58.34);
}

/** THI value representing the live heat-stress temperature at this humidity. */
export function heatStressThresholdForHumidity(rhPct: number): number {
  return heatStressIndex(HEAT_STRESS_TEMP_C, rhPct);
}

/**
 * Heat warning on the same temperature band that drives the tick penalty.
 * Evaluated on the unrounded index so integer rounding cannot trip the
 * warning a fraction below the tick's 32 C band.
 */
export function heatStressDanger(tMaxC: number, rhPct: number): boolean {
  return (
    rawHeatStressIndex(tMaxC, rhPct) >=
    rawHeatStressIndex(HEAT_STRESS_TEMP_C, rhPct)
  );
}

/**
 * Wind chill in C (NWS formula, wind in km/h). Below CALM_WIND_MPS the index
 * is the air temperature itself, which keeps calm cold days from being
 * flagged as windy ones. Calibrated against COLD_DANGER_WINDCHILL_C.
 */
export function coldStressIndex(tempC: number, windMps: number): number {
  const windKmh = Math.max(0, windMps) * 3.6;
  if (windKmh < CALM_WIND_MPS * 3.6) return Math.round(tempC);
  const windTerm = windKmh ** 0.16;
  return Math.round(
    13.12 + 0.6215 * tempC - 11.37 * windTerm + 0.3965 * tempC * windTerm,
  );
}

/**
 * Returns true when heat/cold stress exceeds the published danger threshold.
 * A `'heat'` call takes the day's humidity so it compares against the same
 * humidity-aware threshold as `heatStressDanger`; omitting it falls back to
 * the standard 50% RH reference used by the legacy HEAT_DANGER_THI note.
 */
export function stressIsDangerous(index: number, kind: 'cold'): boolean;
export function stressIsDangerous(
  index: number,
  kind: 'heat',
  rhPct: number,
): boolean;
export function stressIsDangerous(
  index: number,
  kind: 'heat' | 'cold',
  rhPct?: number,
): boolean {
  if (kind === 'heat') {
    return (
      index >=
      heatStressThresholdForHumidity(rhPct ?? HEAT_REFERENCE_HUMIDITY_PCT)
    );
  }
  return index <= COLD_DANGER_WINDCHILL_C;
}

/** Lactation curve: milk yield as % of peak given days in milk. */
export function lactationYieldPct(
  daysInMilk: number,
  peakYieldKg: number,
): number {
  const maxLactation = 305;
  if (daysInMilk <= 0) return 0;
  if (daysInMilk >= maxLactation) return 0.1;
  const rise = daysInMilk / maxLactation;
  const peak = 1 - Math.exp(-5 * rise);
  return Math.round(peak * peakYieldKg);
}

/** Milk pricing per kg at announced price. */
export function milkPriceCents(kg: number, priceCentsPerKg: number): number {
  if (!Number.isFinite(priceCentsPerKg) || priceCentsPerKg < 0) {
    throw new RangeError('price must be finite and non-negative');
  }
  if (!Number.isFinite(kg) || kg < 0) {
    throw new RangeError('kg must be finite and non-negative');
  }
  return Math.round(kg * priceCentsPerKg);
}

/** Withdrawal check: true when animal has completed treatment withdrawal. */
export function withdrawalComplete(
  lastTreatmentTick: number,
  withdrawalTicks: number,
  currentTick: number,
): boolean {
  return currentTick >= lastTreatmentTick + withdrawalTicks;
}

/** Somatic cell count discount factor (shared with component settlement). */
export function sccDiscountFactor(scc: number): number {
  return milkSccDiscountFactor(scc);
}

/** Auction price formation: expected price given bid distribution and reserve. */
export function auctionPriceCents(
  bidsCents: readonly number[],
  reserveCents: number,
  feeBps: number = 100,
): {
  winningBidCents: number;
  sellerCents: number;
  buyerCents: number;
  feeCents: number;
} {
  if (bidsCents.length === 0) {
    return {
      winningBidCents: reserveCents,
      sellerCents: reserveCents,
      buyerCents: reserveCents,
      feeCents: 0,
    };
  }
  const sorted = [...bidsCents].sort(
    (higherBid, lowerBid) => higherBid - lowerBid,
  );
  const winningBid = sorted[0] ?? reserveCents;
  const feeCents = Math.round((winningBid * feeBps) / 10000);
  const netWinning = winningBid - feeCents;
  const sellerCents = Math.max(reserveCents, netWinning);
  const buyerCents = winningBid;
  return { winningBidCents: winningBid, sellerCents, buyerCents, feeCents };
}

/** Contract quality grade from BCS and production metrics. */
export function contractQualityGrade(
  bodyConditionScore: number,
  milkKg: number,
  daysInLactation: number,
): 'prime' | 'choice' | 'standard' | 'utility' {
  const lactationFactor = Math.max(0, 1 - daysInLactation / 305);
  const bcsScore = bodyConditionScore / 5;
  const productionScore = Math.min(1, milkKg / 2500);
  const composite =
    bcsScore * 0.5 + lactationFactor * 0.3 + productionScore * 0.2;
  if (composite >= 0.8) return 'prime';
  if (composite >= 0.6) return 'choice';
  if (composite >= 0.4) return 'standard';
  return 'utility';
}

/** Processor delivery acceptance: true when cargo meets specifications. */
export function processorDeliveryAccepted(
  deliveredKg: number,
  minKg: number,
  maxKg: number,
  scc: number,
  sccLimit: number = 500,
): { accepted: boolean; sccPct: number; note: string } {
  const sccPct = Math.min(100, (scc / sccLimit) * 100);
  const withinRange = deliveredKg >= minKg && deliveredKg <= maxKg;
  const sccOk = scc <= sccLimit;
  const accepted = withinRange && sccOk;
  const note = accepted
    ? 'Delivery within specs'
    : sccOk
      ? 'Weight out of range'
      : 'SCC above limit';
  return { accepted, sccPct, note };
}

/** Structured enterprise daily output exchanged between depth callers. */
export interface EnterpriseDailyOutput {
  readonly speciesId: string;
  /** Unit of the daily enterprise output (eggs, milk, wool). */
  readonly unit: 'eggs' | 'milk_lb' | 'wool_lb' | 'live_sale_only';
  readonly unitsPerDay: number;
  readonly note: string;
}

/**
 * Broader enterprise coverage: expected daily output per enterprise in its
 * own unit. Layers lay eggs and dairy gives milk on the catalog daily
 * rates; sheep clip wool on the engine shearing curve spread over the
 * year. Meat enterprises (broiler, feedlot, swine, beef) realise value as
 * live sales, so their daily flow is zero by design and priced via cull.
 */
export const LAYER_EGG_RATE_PER_HEAD_DAY = 0.85;

export function enterpriseDailyOutput(
  speciesId: string,
  head: number,
): EnterpriseDailyOutput {
  const safeHead = Number.isSafeInteger(head) && head > 0 ? head : 0;
  if (speciesId === 'layer') {
    return {
      speciesId,
      unit: 'eggs',
      unitsPerDay:
        Math.round(safeHead * LAYER_EGG_RATE_PER_HEAD_DAY * 100) / 100,
      note: 'catalog lay rate per head per day',
    };
  }
  if (speciesId === 'dairy_cow') {
    return {
      speciesId,
      unit: 'milk_lb',
      unitsPerDay: Math.round(safeHead * 25 * 100) / 100,
      note: 'catalog milk rate per head per day',
    };
  }
  if (speciesId === 'sheep') {
    return {
      speciesId,
      unit: 'wool_lb',
      unitsPerDay:
        Math.round(((safeHead * WOOL_LB_PER_SHEEP_SHEARING) / 365) * 100) / 100,
      note: 'shearing curve spread over the clip year',
    };
  }
  return {
    speciesId,
    unit: 'live_sale_only',
    unitsPerDay: 0,
    note: 'meat enterprise realises value at live sale, priced via cull',
  };
}

/** Inputs for the published broiler list-price batch benchmark. */
export interface BroilerBatchBenchmarkInputs {
  readonly chickCentsPerHead: number;
  readonly starterCentsPerKg: number;
  readonly growerCentsPerKg: number;
  readonly finisherCentsPerKg: number;
  readonly dailyFeedKgPerHead: number;
  readonly growoutDays: number;
  readonly marketWeightKg: number;
  readonly dressingShare: number;
  readonly meatCentsPerLb: number;
  readonly manureHandlingCentsPerHeadDay: number;
  readonly welfareMultiplier?: number;
}

/** Structured per-head broiler margin benchmark exchanged between callers. */
export interface BroilerBatchBenchmark {
  readonly feedCentsPerHead: number;
  readonly costCentsPerHead: number;
  readonly revenueCentsPerHead: number;
  readonly grossMarginCentsPerHead: number;
  readonly note: string;
}

const LB_PER_KG = 2.2046226218;

/**
 * Deterministic list-price margin benchmark for one broiler batch: chick cost
 * plus the phase ration (0–21/22–42/43+ days, matching `BROILER_PHASES`) plus
 * manure handling against the dressed meat revenue at market weight. At the
 * provisional catalog anchors (400 c chick, 55/50/45 c/kg feed, 130 c/lb meat,
 * 1 c/head/day handling) the result is a small negative gross margin before
 * water, bedding, vet and chores — recorded rather than hidden.
 */
export function broilerBatchBenchmark(
  input: BroilerBatchBenchmarkInputs,
): BroilerBatchBenchmark {
  const growoutDays = Math.max(0, Math.floor(input.growoutDays));
  const starterDays = Math.min(21, growoutDays);
  const growerDays = Math.min(21, Math.max(0, growoutDays - 21));
  const finisherDays = Math.max(0, growoutDays - 42);
  const feedKgPerHead = input.dailyFeedKgPerHead * growoutDays;
  const feedCentsPerHead = Math.round(
    input.dailyFeedKgPerHead *
      (starterDays * input.starterCentsPerKg +
        growerDays * input.growerCentsPerKg +
        finisherDays * input.finisherCentsPerKg),
  );
  const handlingCentsPerHead =
    input.manureHandlingCentsPerHeadDay * growoutDays;
  const costCentsPerHead =
    Math.round(input.chickCentsPerHead) +
    feedCentsPerHead +
    handlingCentsPerHead;
  const carcassLb = input.marketWeightKg * input.dressingShare * LB_PER_KG;
  const revenueCentsPerHead = Math.round(
    carcassLb * input.meatCentsPerLb * (input.welfareMultiplier ?? 1),
  );
  const grossMarginCentsPerHead = revenueCentsPerHead - costCentsPerHead;
  return {
    feedCentsPerHead,
    costCentsPerHead,
    revenueCentsPerHead,
    grossMarginCentsPerHead,
    note: `${feedKgPerHead.toFixed(2)} kg feed/head over ${growoutDays} d at list rations vs ${carcassLb.toFixed(2)} lb dressed at ${input.meatCentsPerLb} c/lb`,
  };
}

/** Assay-of-record for a stored feed lot; caller hazard labels are advisory. */
export function feedSafetyAssay(lot: {
  readonly hazardAssay?: 'safe' | 'suspect' | 'contaminated';
  readonly moisturePct?: number | null;
  readonly storageQuality?: {
    readonly storability?: number | null;
    readonly storageLossPct?: number | null;
  };
}): 'safe' | 'suspect' | 'contaminated' {
  if (lot.hazardAssay !== undefined) return lot.hazardAssay;
  const moisture = lot.moisturePct;
  const storability = lot.storageQuality?.storability;
  const spoilage = lot.storageQuality?.storageLossPct;
  const quality =
    typeof storability === 'number' && typeof spoilage === 'number'
      ? Math.max(0, Math.min(1, storability - spoilage))
      : undefined;
  if (
    (typeof moisture === 'number' && moisture >= 18) ||
    (typeof quality === 'number' && quality <= 0.4)
  ) {
    return 'contaminated';
  }
  if (
    (typeof moisture === 'number' && moisture >= 14) ||
    (typeof quality === 'number' && quality <= 0.7)
  ) {
    return 'suspect';
  }
  return 'safe';
}

/** True when a lot is under a feed-safety hold and must not move. */
export function isLotQuarantined(lot: object): boolean {
  return (lot as { readonly quarantined?: boolean }).quarantined === true;
}
