/**
 * Shared crop kill gates: the frost/drown/hail/drought/heat verdict used by both
 * the whole-field agronomy tick and the per-zone stand tick, with one ordered
 * precedence and the single `FROST_CROP_HARDINESS_C` hardiness table.
 */

import {
  FLOWERING_HEAT_RULES,
  floweringHeatYieldFactor,
  frostKillFactor,
} from './timing-curves.ts';
import { frostHardinessForCrop } from './weather.ts';

// @lat: [[crops#Crops and soil#Crop development]]
/** Per-field intensity above which young stands are shredded by hail. */
export const HAIL_KILL_THRESHOLD = 0.6;
/**
 * Background share of regional hail severity for a field the swath misses.
 * Kept at 0: the swath is the only hail authority, so an out-of-swath field is
 * spared rather than taking a uniform regional haircut; see [[weather#Field weather]].
 */
export const HAIL_BACKGROUND_INTENSITY_SHARE = 0;
/** Hail damage fraction at which a surviving stand is recommended for replant. */
export const HAIL_REPLANT_DAMAGE_THRESHOLD = 0.35;
/**
 * Shared hail-replant verdict: true when hail killed the stand or left at least
 * `HAIL_REPLANT_DAMAGE_THRESHOLD` of damage. Used by the agronomy telemetry,
 * field status, replant advice and terminate/replant gates so one threshold
 * decides every response path.
 */
export function hailReplantRecommendedForStand(
  stand:
    | {
        readonly deathCause?: string;
        readonly hailDamagePct?: number;
      }
    | undefined,
): boolean {
  return (
    stand !== undefined &&
    (stand.deathCause === 'hail' ||
      Math.max(0, stand.hailDamagePct ?? 0) >= HAIL_REPLANT_DAMAGE_THRESHOLD)
  );
}
/**
 * Pre-drain wetness at which a young stand drowns; ponding is an alternative.
 * `DROWN_POND_MM` is set inside the pond-depth band the settlement formula can
 * actually produce: a 150 mm/day storm on an undrained lowland field reaches
 * ~3.75 mm, while a tiled field stays around 0.05 mm.
 */
export const DROWN_WFPS = 0.75;
export const DROWN_POND_MM = 2.5;

/** Hot-day count for flowering heat effects when a crop has no flowering-heat rule. */
export const FLOWERING_HEAT_MINIMUM_HOT_DAYS_DEFAULT = 1;

/** Why a stand died; mirrors `CropStand['deathCause']`. */
export type CropKillCause = 'frost' | 'drown' | 'hail' | 'drought' | 'heat';

/** Flowering-heat crop group resolved from a catalog crop id. */
export interface FloweringHeatGroup {
  readonly crop: keyof typeof FLOWERING_HEAT_RULES;
  readonly stage: string;
}

/**
 * Hardiness threshold (°C) for emerged tissue by crop from the single
 * `FROST_CROP_HARDINESS_C` table; a missing crop keeps the 0 °C default. Never add
 * a per-crop switch here.
 */
export function hardinessThresholdC(cropId: string): number {
  return frostHardinessForCrop(cropId);
}

/** Frost-kill factor for a forecast minimum against a crop's hardiness. */
export function frostKillGate(input: {
  readonly forecastMinC: number;
  readonly hardinessC: number;
  readonly winterWheat: boolean;
  readonly protectedBufferC?: number;
}): number {
  return frostKillFactor(
    input.forecastMinC + (input.protectedBufferC ?? 0),
    input.hardinessC,
    input.winterWheat,
  );
}

/**
 * Consecutive flowering hot days before a crop's heat effects are armed.
 * Purpose: reads each crop's FLOWERING_HEAT_RULES minimum so crop damage is
 * independent of the heat-dome arming threshold in events.ts.
 */
export function floweringHeatMinimumHotDays(
  heatGroup: FloweringHeatGroup | undefined,
): number {
  return heatGroup === undefined
    ? FLOWERING_HEAT_MINIMUM_HOT_DAYS_DEFAULT
    : FLOWERING_HEAT_RULES[heatGroup.crop].minimumHotDays;
}

/**
 * Stand-lethal flowering heat threshold (°C): lethality is its own band, never the
 * graded loss threshold, and stays at or above `thresholdC`.
 */
export function floweringHeatKillThresholdC(
  heatGroup: FloweringHeatGroup,
): number {
  return FLOWERING_HEAT_RULES[heatGroup.crop].killThresholdC;
}

/**
 * Consecutive flowering hot days before a crop stand is killed.
 * Purpose: separate from `floweringHeatMinimumHotDays`, which arms the graded
 * loss; a crop can lose yield for several hot days before heat becomes lethal.
 * Owner: crop-kill-gates.ts; timing-curves.ts owns the value.
 */
export function floweringHeatKillMinimumHotDays(
  heatGroup: FloweringHeatGroup,
): number {
  return FLOWERING_HEAT_RULES[heatGroup.crop].killMinimumHotDays;
}

/** Inputs the kill gates can read; absent channels are skipped, not assumed. */
export interface CropKillGateInput {
  readonly stage: string;
  readonly cropId: string;
  readonly phase?: string;
  /** Frost-adjusted minimum temperature; absent means no frost gate. */
  readonly frostMinC?: number;
  /** Shelter/protection buffer added to the forecast minimum (°C). */
  readonly protectedBufferC?: number;
  readonly guardedLastNight?: boolean;
  readonly frostGuardSurvivalFactor?: number;
  /** Pre-drain water-filled pore space (0..1). */
  readonly wfps?: number;
  readonly pondDepthMm?: number;
  readonly floodActive?: boolean;
  /** Per-field hail intensity (0..1). */
  readonly hailIntensity?: number;
  /** Days since planting on the 365-day crop-year calendar. */
  readonly daysSincePlanting?: number;
  readonly droughtActive?: boolean;
  /** Most recent daily water-quality readings, oldest first. */
  readonly recentWaterQuality?: readonly (number | undefined)[];
  readonly tMaxC?: number;
  readonly heatGroup?: FloweringHeatGroup;
  readonly floweringHotDays?: number;
  /** Heat-dome daily impact band (0..1), when a dome is active. */
  readonly domeLossPerDay?: number;
}

/** Verdict of one kill-gate evaluation. */
export interface CropKillGateVerdict {
  readonly killCause: CropKillCause | null;
  readonly gradedFrostFactor: number;
  readonly frostSurvivalFactor: number;
  readonly floweringHotDays: number;
  readonly floweringHeatFactor: number;
}

/**
 * Evaluates the ordered kill gates for one stand tick (frost, drown, hail,
 * drought, heat): the first gate that fires names the death cause, and a channel
 * the caller cannot supply is skipped rather than guessed.
 */
export function evaluateCropKillGates(
  input: CropKillGateInput,
): CropKillGateVerdict {
  let frostSurvivalFactor = 1;
  let gradedFrostFactor = 1;
  let floweringHeatFactor = 1;
  // The hot-day counter is a consecutive flowering-window count: it resets to
  // zero once the stand leaves flowering so a stale count can never keep
  // alerting or discounting a grain-fill/mature stand.
  let floweringHotDays =
    input.stage === 'flowering' ? (input.floweringHotDays ?? 0) : 0;
  let killCause: CropKillCause | null = null;
  if (input.stage !== 'mature' && input.stage !== 'failed') {
    const heatGroup = input.heatGroup;
    const heatDomeTriggerC =
      heatGroup === undefined
        ? undefined
        : FLOWERING_HEAT_RULES[heatGroup.crop].thresholdC;
    const floweringHeatHotDays = floweringHeatMinimumHotDays(heatGroup);
    const tMaxC = input.tMaxC;
    if (
      heatGroup !== undefined &&
      heatDomeTriggerC !== undefined &&
      tMaxC !== undefined &&
      input.stage === 'flowering'
    ) {
      floweringHotDays =
        tMaxC > heatDomeTriggerC
          ? floweringHotDays + (input.phase === 'night' ? 1 : 0)
          : 0;
      floweringHeatFactor = floweringHeatYieldFactor(
        heatGroup.crop,
        heatGroup.stage,
        tMaxC,
        floweringHotDays,
      );
      // Dome impact band: gated by the crop's own hot-day minimum,
      // never by the heat-dome arming threshold.
      const domeLossPerDay = input.domeLossPerDay;
      if (
        domeLossPerDay !== undefined &&
        Number.isFinite(domeLossPerDay) &&
        domeLossPerDay >= 0 &&
        domeLossPerDay < 1 &&
        tMaxC > heatDomeTriggerC &&
        floweringHotDays >= floweringHeatHotDays
      ) {
        floweringHeatFactor = Math.max(
          0,
          floweringHeatFactor * (1 - domeLossPerDay),
        );
      }
    }
    // Frost is a night event: the daily minimum is only settled by the night
    // tick, where `advanceWaterOpsNight` has already resolved any arm bought
    // for this same Night. Evaluating frost on the morning/afternoon/evening
    // ticks kills a tender stand before an arm can ever apply (FR-01). A
    // caller that omits `phase` keeps the historical direct-call verdict.
    const frostPhase = input.phase === undefined || input.phase === 'night';
    const guardedLastNight = input.guardedLastNight === true;
    if (frostPhase) {
      if (guardedLastNight) {
        frostSurvivalFactor = Math.max(
          0,
          Math.min(1, input.frostGuardSurvivalFactor ?? 1),
        );
      }
      if (input.frostMinC !== undefined) {
        const killFactor = frostKillGate({
          forecastMinC: input.frostMinC,
          hardinessC: hardinessThresholdC(input.cropId),
          winterWheat: input.cropId === 'winter_wheat',
          protectedBufferC: input.protectedBufferC ?? 0,
        });
        gradedFrostFactor = Math.max(0, Math.min(1, killFactor));
        if (killFactor <= 0 && !(guardedLastNight && frostSurvivalFactor > 0)) {
          killCause = 'frost';
        }
      }
      if (guardedLastNight) {
        // Rescue only: a guard can never push quality below the unguarded
        // verdict on a frost-free night (FB-11-02).
        frostSurvivalFactor = Math.max(gradedFrostFactor, frostSurvivalFactor);
        gradedFrostFactor = 1;
      }
    }
    const youngStand =
      input.stage === 'emergence' || input.stage === 'vegetative';
    if (
      killCause === null &&
      youngStand &&
      ((input.wfps !== undefined && input.wfps >= DROWN_WFPS) ||
        (input.pondDepthMm !== undefined &&
          input.pondDepthMm >= DROWN_POND_MM) ||
        input.floodActive === true)
    ) {
      killCause = 'drown';
    }
    if (
      killCause === null &&
      youngStand &&
      input.hailIntensity !== undefined &&
      input.hailIntensity >= HAIL_KILL_THRESHOLD
    ) {
      // Only stands inside the calibrated swath shred young tissue;
      // out-of-band stands keep a full stand.
      killCause = 'hail';
    }
    const recentWaterQuality = input.recentWaterQuality;
    if (
      killCause === null &&
      input.stage === 'emergence' &&
      (input.daysSincePlanting ?? 0) >= 14 &&
      input.droughtActive === true &&
      recentWaterQuality !== undefined &&
      recentWaterQuality.length >= 5 &&
      recentWaterQuality.every(
        (quality) => quality !== undefined && quality < 0.15,
      )
    ) {
      // Seedlings that never establish through a true drought die; replant.
      // Requires an active drought event plus five consecutive near-zero
      // water-quality days, so ordinary dry spells only cut yield.
      killCause = 'drought';
    }
    if (
      killCause === null &&
      input.stage === 'flowering' &&
      heatGroup !== undefined &&
      tMaxC !== undefined &&
      tMaxC >= floweringHeatKillThresholdC(heatGroup) &&
      floweringHotDays >= floweringHeatKillMinimumHotDays(heatGroup)
    ) {
      // Per-crop lethal flowering heat: its own threshold and count
      // (FLOWERING_HEAT_RULES kill band), independent of both the graded loss
      // band and dome arming. The counter counts days above the graded
      // threshold, so it is conservative for a higher lethal threshold.
      killCause = 'heat';
    }
  }
  return {
    killCause,
    gradedFrostFactor,
    frostSurvivalFactor,
    floweringHotDays,
    floweringHeatFactor,
  };
}
