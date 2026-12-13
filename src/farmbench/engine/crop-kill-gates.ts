/**
 * Shared crop kill gates: the frost/drown/hail/drought/heat verdict used by
 * both the whole-field agronomy tick and the per-zone stand tick.
 *
 * Purpose: one authority for the kill thresholds, the hardiness table and the
 * ordered gate precedence, so a zone and its whole field can never disagree on
 * whether a stand dies. Owner: engine crop-kill-gates. Sync: agronomy.ts
 * re-exports the names it used to own; crop-zones.ts imports this leaf module
 * directly (it has no engine imports that lead back to crop-zones, so both
 * paths stay cycle-free).
 */

import {
  FLOWERING_HEAT_RULES,
  floweringHeatYieldFactor,
  frostKillFactor,
} from './timing-curves.ts';

/** Per-field intensity above which young stands are shredded by hail. */
export const HAIL_KILL_THRESHOLD = 0.6;
/**
 * Background share of regional hail severity applied to a field whose swath
 * misses entirely.
 *
 * Calibration constant (provisional estimate; no external calibration source
 * is recorded in the repo): the damaging hail core is a narrow swath, but the
 * surrounding storm still carries light hail, so out-of-band fields take this
 * share of the regional severity.
 *
 * Invariants pinned by tests:
 * - `0 <= share < HAIL_KILL_THRESHOLD`, so background hail can never kill a
 *   young stand at any event severity; the in-band gate is the only hail kill
 *   authority.
 * - The weakest in-band swath intensity (band edge) is at least this share for
 *   a field with the default exposure multiplier, so entering the swath never
 *   prices below the background branch.
 * - The background branch does not apply the per-field `hailRiskMultiplier`
 *   while the in-band branch does. This is a known asymmetry: a sheltered
 *   field just inside the band can price below background. Split the two
 *   authorities rather than retuning this value for one consumer.
 */
export const HAIL_BACKGROUND_INTENSITY_SHARE = 0.3;
/** Pre-drain wetness at which a young stand drowns; ponding is an alternative. */
export const DROWN_WFPS = 0.75;
export const DROWN_POND_MM = 10;

/** Hot-day count for flowering heat effects when a crop has no flowering-heat rule. */
export const FLOWERING_HEAT_MINIMUM_HOT_DAYS_DEFAULT = 1;

/** Why a stand died; mirrors `CropStand['deathCause']`. */
export type CropKillCause = 'frost' | 'drown' | 'hail' | 'drought' | 'heat';

/** Flowering-heat crop group resolved from a catalog crop id. */
export interface FloweringHeatGroup {
  readonly crop: keyof typeof FLOWERING_HEAT_RULES;
  readonly stage: string;
}

/** Hardiness threshold (°C) for emerged tissue by crop group (provisional). */
export function hardinessThresholdC(cropId: string): number {
  switch (cropId) {
    case 'winter_wheat':
    case 'oats':
    case 'barley':
    case 'canola':
      return -5;
    case 'alfalfa':
    case 'cover_mix':
      return -8;
    default:
      return 0;
  }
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
 * Evaluates the ordered kill gates for one stand tick.
 *
 * Precedence is frost, drown, hail, drought, heat: the first gate that fires
 * names the death cause, exactly as the whole-field agronomy tick has always
 * decided it. A channel that the caller cannot supply is skipped rather than
 * guessed, so a caller with less state can only ever see fewer kills.
 */
export function evaluateCropKillGates(
  input: CropKillGateInput,
): CropKillGateVerdict {
  let frostSurvivalFactor = 1;
  let gradedFrostFactor = 1;
  let floweringHeatFactor = 1;
  let floweringHotDays = input.floweringHotDays ?? 0;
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
    const guardedLastNight = input.guardedLastNight === true;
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
      heatDomeTriggerC !== undefined &&
      tMaxC !== undefined &&
      tMaxC > heatDomeTriggerC &&
      floweringHotDays >= floweringHeatHotDays
    ) {
      // Per-crop flowering-heat kill: the crop's own calibrated minimum
      // hot days (FLOWERING_HEAT_RULES), independent of dome arming.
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
