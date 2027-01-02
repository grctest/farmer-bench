/** Tracks crop growth stages, accumulated development, and daily quality exposure. */
import { PHASES, type Phase, type SimClock } from './clock.ts';
import {
  type FlowerCuttingState,
  flowerHarvestReady,
} from './flower-contract.ts';
import type { CropNutrientAmounts } from './nutrient-demand.ts';
import { standingShatterPct } from './timing-curves.ts';

/**
 * Calibrated mean thermal GDD accrued per calendar day (degree-days/day).
 * Matches the replant-window default GDD rate so calendar projections share
 * one calibration without importing the zone module from phenology.
 */
export const CALIBRATED_DAILY_GDD = 12;

/**
 * Deterministic calendar day of flowering onset for heat/pollination planning,
 * never the maturity GDD target. `dailyGddByDay` (index 0 = planting day) replaces
 * the fixed rate with a weather-driven series, bounded to one crop year.
 */
export function predictedFloweringDayFor(input: {
  readonly plantingDay: number;
  readonly gddTarget: number;
  readonly dailyGdd?: number;
  readonly dailyGddByDay?: readonly number[];
  readonly floweringGddFraction?: number;
}): number {
  if (
    !Number.isSafeInteger(input.plantingDay) ||
    input.plantingDay < 1 ||
    input.plantingDay > 365
  ) {
    throw new RangeError('planting day is invalid');
  }
  if (!Number.isFinite(input.gddTarget) || input.gddTarget <= 0) {
    throw new RangeError('crop GDD target must be finite and positive');
  }
  const dailyGdd = input.dailyGdd ?? CALIBRATED_DAILY_GDD;
  if (!Number.isFinite(dailyGdd) || dailyGdd <= 0) {
    throw new RangeError('daily GDD must be finite and positive');
  }
  const fraction = input.floweringGddFraction ?? FLOWERING_GDD_FRACTION;
  if (!Number.isFinite(fraction) || fraction <= 0 || fraction > 1) {
    throw new RangeError('flowering GDD fraction must be in (0, 1]');
  }
  const requiredGdd = input.gddTarget * fraction;
  const dailyGddByDay = input.dailyGddByDay;
  if (dailyGddByDay === undefined) {
    return input.plantingDay + Math.round(requiredGdd / dailyGdd);
  }
  let accruedGdd = 0;
  let days = 0;
  while (accruedGdd < requiredGdd && days < 365) {
    const seriesGdd = dailyGddByDay[days];
    if (seriesGdd === undefined) {
      accruedGdd += dailyGdd;
    } else {
      if (!Number.isFinite(seriesGdd) || seriesGdd < 0) {
        throw new RangeError(
          'daily GDD series values must be finite and non-negative',
        );
      }
      accruedGdd += seriesGdd;
    }
    days += 1;
  }
  // Same day convention as the fixed-rate path, so a weather series equal to
  // `dailyGdd` returns bit-identical dates.
  return input.plantingDay + days;
}

/**
 * Percentile anthesis day from weather-driven GDD samples (p10/p50/p90, whole run
 * days), so a date comparison has a spread past the forecast. Samples must share
 * the stand's GDD basis; an empty list returns null, never a fabricated date.
 */
export function projectedAnthesisDayPercentiles(input: {
  readonly plantingDay: number;
  readonly gddTarget: number;
  readonly gddSamples: readonly (readonly number[])[];
  readonly dailyGdd?: number;
  readonly floweringGddFraction?: number;
}): {
  readonly p10: number;
  readonly p50: number;
  readonly p90: number;
} | null {
  if (input.gddSamples.length === 0) return null;
  const days = input.gddSamples
    .map((sample) =>
      predictedFloweringDayFor({
        plantingDay: input.plantingDay,
        gddTarget: input.gddTarget,
        dailyGddByDay: sample,
        ...(input.dailyGdd === undefined ? {} : { dailyGdd: input.dailyGdd }),
        ...(input.floweringGddFraction === undefined
          ? {}
          : { floweringGddFraction: input.floweringGddFraction }),
      }),
    )
    .sort((left, right) => left - right);
  return {
    p10: percentileOfSortedDays(days, 0.1),
    p50: percentileOfSortedDays(days, 0.5),
    p90: percentileOfSortedDays(days, 0.9),
  };
}

/** Linear-interpolation percentile of an ascending whole-day list. */
function percentileOfSortedDays(
  sortedDays: readonly number[],
  fraction: number,
): number {
  if (sortedDays.length === 1) return sortedDays[0] as number;
  const rank = (sortedDays.length - 1) * fraction;
  const lower = Math.floor(rank);
  const upper = Math.ceil(rank);
  const weight = rank - lower;
  return Math.round(
    (sortedDays[lower] as number) * (1 - weight) +
      (sortedDays[upper] as number) * weight,
  );
}

/**
 * Maturity day and local frost-escape margin for a standing crop, so hybrids can
 * be compared before harvest booking; the mature-stage frost exemption stays
 * authoritative. `frostDay` is a crop-year run day on the published frost calendar.
 */
export function frostEscapeProjectionFor(input: {
  readonly plantingDay: number;
  readonly gddTarget: number;
  readonly frostDay: number;
  readonly frostPocketOffsetC?: number;
  readonly mature?: boolean;
}): {
  readonly predictedMaturityDay: number;
  readonly frostDay: number;
  readonly frostEscapeMarginDays: number;
  readonly frostRisk: boolean;
} {
  if (
    !Number.isSafeInteger(input.plantingDay) ||
    input.plantingDay < 1 ||
    input.plantingDay > 365 ||
    !Number.isFinite(input.gddTarget) ||
    input.gddTarget <= 0 ||
    !Number.isFinite(input.frostDay)
  ) {
    throw new RangeError('frost-escape projection inputs are invalid');
  }
  const predictedMaturityDay =
    input.plantingDay + Math.round(input.gddTarget / CALIBRATED_DAILY_GDD);
  const pocket = Number.isFinite(input.frostPocketOffsetC)
    ? Math.round(input.frostPocketOffsetC ?? 0)
    : 0;
  const frostDay = input.frostDay - pocket;
  const frostEscapeMarginDays = frostDay - predictedMaturityDay;
  return {
    predictedMaturityDay,
    frostDay,
    frostEscapeMarginDays,
    frostRisk: input.mature !== true && frostEscapeMarginDays < 0,
  };
}

/** Named crop stage variant used across phenology. */
export type CropStage =
  | 'planted'
  | 'emergence'
  | 'vegetative'
  | 'flowering'
  | 'grain_fill'
  | 'mature'
  | 'failed';

/**
 * Thermal-time fractions at which each phenological stage opens.
 * Purpose: stage boundaries shared by `stageForGdd` and the crop-guide window.
 * Owner: phenology; the fractions are canonical and must not be re-tuned here.
 * Sync: values stay ascending; planted/emergence open at zero, full maturity is 1.
 */
export const STAGE_GDD_FRACTIONS: Readonly<
  Record<Exclude<CropStage, 'failed'>, number>
> = {
  planted: 0,
  emergence: 0,
  vegetative: 0.15,
  flowering: 0.5,
  grain_fill: 0.7,
  mature: 0.95,
};

/**
 * Midpoint of the flowering stage window, used to project flowering day.
 * Purpose: keeps the published flowering date inside the stage that
 * `stageForGdd` labels `flowering` (0.5–0.7 of maturity thermal time).
 * Owner: phenology; derived from `STAGE_GDD_FRACTIONS`, never a caller input.
 * Sync: recompute automatically if the stage boundaries are re-calibrated.
 */
export const FLOWERING_GDD_FRACTION =
  (STAGE_GDD_FRACTIONS.flowering + STAGE_GDD_FRACTIONS.grain_fill) / 2;

export const VERNALIZATION_REQUIRED_CHILLING_HOURS = 600;

/** Structured crop stand valuation exchanged between phenology callers. */
export interface CropStandValuation {
  readonly kind: 'annual' | 'perennial';
  readonly referencePriceCentsPerUnit: number;
  readonly harvestCostCentsPerUnit: number;
  readonly expectedCutsPerYear: number;
  readonly standLifeYears: number;
  readonly establishmentCostCentsPerAcre: number;
}

/** Structured crop stand exchanged between phenology callers. */
export interface CropStand {
  readonly cropId: string;
  /** Catalog variety selected for planting, when the stand was named. */
  readonly varietyId?: string;
  readonly baseTempC: number;
  readonly upperTempC?: number;
  readonly gddTarget: number;
  readonly plantingDay: number;
  readonly plantingYear: number;
  /** Calendar day flowering is projected from planting day and the flowering fraction of maturity GDD. */
  readonly predictedFloweringDay?: number;
  readonly stage: CropStage;
  readonly gddAccrued: number;
  readonly dailyQuality: number;
  readonly cumulativeQuality: number;
  /** Why a failed stand died (frost/drown/hail/drought/heat); set at kill time. */
  readonly deathCause?: 'frost' | 'drown' | 'hail' | 'drought' | 'heat';
  readonly biologicalYieldPerAcre?: number;
  readonly soilNutrientUptakeKgHa?: CropNutrientAmounts;
  /**
   * Cumulative nitrogen fixed biologically this season (not drawn from soil).
   * Owner: crop tick; Sync: read by harvest settlement as the legume credit
   * source so no flat minted add is required.
   */
  readonly fixedNitrogenKgHa?: number;
  readonly qualityAccumulator: DailyQualityAccumulator | null;
  readonly qualityHistory: readonly DailyQualityRecord[];
  readonly populationFactor: number;
  readonly seedQuality: number;
  readonly soilClassMultiplier: number;
  readonly plantingFitness: number;
  readonly sensitivities: readonly [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  readonly yieldPotentialPerAcre: number;
  readonly yieldUnit: string;
  readonly valuation?: CropStandValuation;
  /** Catalog vernalization flag; absent stands fall back to the winter-wheat id. */
  readonly vernalizationIncluded?: boolean;
  /** Catalog photoperiod response class; absent falls back to the vernalization flag. */
  readonly photoperiodResponseClass?: 'long_day' | 'day_neutral';
  /** Irreversible accumulated chilling hours for vernalization-requiring stands. */
  readonly vernalizationHours?: number;
  /** Emerged plants/acre after crusting; derived from populationFactor until set. */
  readonly emergedPlantsPerAcre?: number;
  /** Target plants/acre for the replant population trigger. */
  readonly targetPlantsPerAcre?: number;
  readonly planterDepthIn?: number;
  readonly downForcePsi?: number;
  /** Cumulative crusting emergence loss recorded on the stand, percent (1 - emerged/target). */
  readonly crustLossPct?: number;
  /** Single crusting event emergence loss, percent (the latest applied event). */
  readonly crustEventLossPct?: number;
  /** Peak 48-hour rain (mm) of the crusting event last applied to the stand. */
  readonly crustEventPeakMm?: number;
  /** Crop-year day the last crusting event was applied. */
  readonly crustEventDay?: number;
  /** Rolling 48-hour rain accumulator (mm) for the crusting gate. */
  readonly crustRain48hMm?: number;
  /**
   * Persisted lodging share of the stand, percent (0..100). Purpose: a storm
   * that lays the stand over is remembered at harvest instead of recomputed
   * from the cut day's weather; decays over dry days (CH-05).
   */
  readonly lodgingPct?: number;
  /** Population-based replant recommendation from the agronomy tick. */
  readonly replantRecommended?: boolean;
  /** Consecutive flowering days above the calibrated heat threshold. */
  readonly floweringHotDays?: number;
  /**
   * Worst recorded flowering-window grain-set factor (1 = no loss). Purpose:
   * the per-tick flowering heat penalty is folded into a season-mean thermal
   * quality and diluted to nothing, so the harvest settlement reads this
   * persisted factor instead and multiplies biological yield exactly once.
   */
  readonly floweringHeatYieldFactor?: number;
  /**
   * Accumulated bird-exposure loss on a mature sunflower stand, percent.
   * Purpose: the Night/weather pass may progress this past maturity so alerts
   * can warn before harvest; settlement recomputes it from exposure days.
   * Owner: phenology (state shape) / wildlife (rate) / harvest (settlement).
   */
  readonly birdDamagePct?: number;
  /**
   * Standing shatter loss accrued on a mature stand past maturity, percent.
   * Purpose: the generic mature-stand curve (`standingShatterPct`) writes this
   * every Night past maturity and harvest settlement consumes it. Canola and
   * dry-bean also carry their own sharper crop-specific settlement paths.
   */
  readonly shatterPct?: number;
  /** Latest humidity-driven disease infection pressure (0..1). */
  readonly infectionPressure?: number;
  /** Latest leaf-wetness hours used for the infection calculation. */
  readonly leafWetnessHours?: number;
  /** Latest weather/rotation-driven potato late-blight pressure (0..1). */
  readonly blightPressure?: number;
  /** Latest per-field hail damage fraction (0..1). */
  readonly hailDamagePct?: number;
  /**
   * Cumulative hail yield factor (0..1, 1 = no loss). Purpose: the daily
   * physical-quality channel is averaged across the season and dilutes a
   * single hail day to ~0.01% of yield; this persisted product carries each
   * hail day's stage-weighted `hailDamageFactor` into settlement once.
   */
  readonly hailYieldFactor?: number;
  /** Calendar day meaning the last `hailYieldFactor` product was priced. */
  readonly hailYieldFactorDay?: number;
  /** Latest hail replant recommendation from the shared threshold. */
  readonly hailReplantRecommended?: boolean;
  /** Latest graded frost injury fraction (0..1). */
  readonly frostDamagePct?: number;
  /** Calibrated Ky water-stress stage selected this tick. */
  readonly waterStressKyStage?: string;
  /** ET-deficit yield factor selected this tick. */
  readonly etDeficitFactor?: number;
  /** One-based cutting number already taken from a perennial stand. */
  readonly cutIndex?: number;
  /** Perennial cuts already taken in the crop year named by `cutsYearIndex`. */
  readonly cutsThisYear?: number;
  readonly cutsYearIndex?: number;
  /** Persisted published forage stage for an alfalfa per-cut stand. */
  readonly forageStage?: ForageStage;
  /** True while the stand sits in the persisted alfalfa dormancy window. */
  readonly forageDormant?: boolean;
  /**
   * Repeat-cut cycle ledger for ornamental flowers. Purpose: whole-field and
   * zoned cuts must share one persisted counter and cut-window contract so an
   * exhausted or out-of-window stand cannot be cut twice. Owner: phenology
   * (state shape) / flower-contract (rules). Sync: initialized from the crop
   * catalog cutting plan at planting, advanced only by harvest completion.
   */
  readonly flowerCutting?: FlowerCuttingState;
  /** Season-to-date soil lost to erosion (kg/ha). */
  readonly soilLostKgHa?: number;
}

/** Structured daily quality accumulator exchanged between phenology callers. */
export interface DailyQualityAccumulator {
  readonly day: number;
  readonly yearIndex: number;
  readonly tickCount: number;
  readonly thermalGddWeight: number;
  readonly waterQualitySum: number;
  readonly nutrientQualitySum: number;
  readonly thermalQualityWeightedSum: number;
  readonly pestQualitySum: number;
  readonly physicalQualitySum: number;
  readonly managementQualitySum: number;
  readonly pollinationFactorSum?: number;
}

/** Structured daily quality record exchanged between phenology callers. */
export interface DailyQualityRecord {
  readonly day: number;
  readonly yearIndex: number;
  readonly tickCount: number;
  readonly waterQuality: number;
  readonly nutrientQuality: number;
  readonly thermalQuality: number;
  readonly pestQuality: number;
  readonly physicalQuality: number;
  readonly managementQuality: number;
  readonly dailyQuality: number;
  readonly pollinationFactor?: number;
  readonly growthGdd?: number;
  readonly growthSufficiency?: number;
}

/** Structured crop stand input exchanged between phenology callers. */
export interface CropStandInput {
  readonly cropId: string;
  readonly varietyId?: string;
  readonly baseTempC: number;
  readonly upperTempC?: number;
  readonly gddTarget: number;
  readonly plantingDay: number;
  readonly plantingYear: number;
  readonly populationFactor: number;
  readonly seedQuality: number;
  readonly soilClassMultiplier: number;
  readonly plantingFitness: number;
  readonly yieldPotentialPerAcre: number;
  readonly yieldUnit: string;
  readonly valuation?: CropStandValuation;
  /** Catalog vernalization flag, threaded from the crop catalog at planting. */
  readonly vernalizationIncluded?: boolean;
  /** Catalog photoperiod response class, threaded from the crop catalog at planting. */
  readonly photoperiodResponseClass?: 'long_day' | 'day_neutral';
  /** Seed chilling hours; only vernalization-requiring stands initialize this. */
  readonly vernalizationHours?: number;
  /** Optional per-stand sensitivity weights (must sum to 1); defaults to uniform. */
  readonly sensitivities?: readonly [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  /** Initial flower cut-cycle ledger; only flower plantings supply one. */
  readonly flowerCutting?: FlowerCuttingState;
  readonly targetPlantsPerAcre?: number;
  readonly planterDepthIn?: number;
  readonly downForcePsi?: number;
}

/**
 * Normalizes persisted flower cut state at a year boundary. Purpose: a stand
 * that carried unused cuts into a new crop year must not be blocked by the old
 * counter, and the reset must be derived from the persisted cycle year rather
 * than a caller argument. Owner: phenology. Sync: used by every whole-field and
 * zoned readiness gate before `flowerHarvestReady` is evaluated.
 */
export function flowerCutCycleForYear(
  cutting: FlowerCuttingState,
  yearIndex: number,
  day: number,
): FlowerCuttingState {
  if (yearIndex <= cutting.cycleStartYearIndex) return cutting;
  return {
    ...cutting,
    cutsThisYear: 0,
    cycleStartYearIndex: yearIndex,
    cycleStartDay: day,
  };
}

/**
 * Single state-derived readiness gate for a repeat-cut flower stand. Purpose:
 * whole-field booking, zoned fan-out and completion all consult this helper so
 * stale bookings, bud-stage stands and exhausted cycles are rejected by the
 * same rule. Owner: phenology. Sync: delegates to `flowerHarvestReady` with the
 * persisted catalog windows and per-year cut counter.
 */
export function flowerStandHarvestReady(
  stand: Pick<CropStand, 'stage' | 'flowerCutting'>,
  day: number,
  yearIndex: number,
): boolean {
  const cutting = stand.flowerCutting;
  if (cutting === undefined) return false;
  const cycle = flowerCutCycleForYear(cutting, yearIndex, day);
  return flowerHarvestReady({
    stage: stand.stage,
    cutsThisYear: cycle.cutsThisYear,
    expectedCutsPerYear: cycle.expectedCutsPerYear,
    day,
    windows: cycle.windows,
  });
}

/** Structured daily quality inputs exchanged between phenology callers. */
export interface DailyQualityInputs {
  readonly waterQuality: number;
  readonly nutrientQuality: number;
  readonly thermalQuality: number;
  readonly pestQuality: number;
  readonly physicalQuality: number;
  readonly managementQuality: number;
  /** Yield multiplier kept separate because pollination can exceed 1. */
  readonly pollinationFactor?: number;
  readonly sensitivities: readonly [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
}

// @lat: [[crops#Crops and soil#Crop development]]
// @lat: [[crops#Crops and soil]]
/** Creates a crop stand with explicit provisional yield factors and empty daily history. */
export function createCropStand(input: CropStandInput): CropStand {
  if (!Number.isFinite(input.baseTempC)) {
    throw new RangeError('crop base temperature must be finite');
  }
  if (
    input.upperTempC !== undefined &&
    (!Number.isFinite(input.upperTempC) || input.upperTempC <= input.baseTempC)
  ) {
    throw new RangeError('crop upper temperature must exceed its base');
  }
  if (!Number.isFinite(input.gddTarget) || input.gddTarget <= 0) {
    throw new RangeError('crop GDD target must be finite and positive');
  }
  if (
    !Number.isSafeInteger(input.plantingDay) ||
    input.plantingDay < 1 ||
    input.plantingDay > 365 ||
    !Number.isSafeInteger(input.plantingYear) ||
    input.plantingYear < 0
  ) {
    throw new RangeError('crop planting date is invalid');
  }
  return {
    ...input,
    stage: 'planted',
    predictedFloweringDay: predictedFloweringDayFor({
      plantingDay: input.plantingDay,
      gddTarget: input.gddTarget,
      // A repeat-cut flower stand is cut at the flowering onset (0.5 of the
      // per-cut target), not the grain maturity interpolation (0.6), so the
      // published bloom date must land on the day the stage actually opens.
      ...(input.flowerCutting === undefined
        ? {}
        : { floweringGddFraction: STAGE_GDD_FRACTIONS.flowering }),
    }),
    gddAccrued: 0,
    ...(input.vernalizationIncluded === true
      ? { vernalizationHours: input.vernalizationHours ?? 0 }
      : {}),
    dailyQuality: 1,
    cumulativeQuality: 1,
    biologicalYieldPerAcre: 0,
    // Stamp the expected emergence at planting so the thin-stand alert and
    // replant advice work before any crusting event overwrites the value.
    ...(input.targetPlantsPerAcre === undefined
      ? {}
      : {
          emergedPlantsPerAcre:
            Math.round(
              input.targetPlantsPerAcre * input.populationFactor * 100,
            ) / 100,
        }),
    soilNutrientUptakeKgHa: {
      nitrogenKgHa: 0,
      phosphorusKgHa: 0,
      potassiumKgHa: 0,
    },
    qualityAccumulator: null,
    qualityHistory: [],
    sensitivities: input.sensitivities ?? [
      1 / 6,
      1 / 6,
      1 / 6,
      1 / 6,
      1 / 6,
      1 / 6,
    ],
  };
}

// @lat: [[weather#Weather and climate#Climate regimes]]
/** Accumulates GDD for one day using the crop base temperature. */
export function gddForDay(
  baseTempC: number,
  tMinC: number,
  tMaxC: number,
  upperTempC = Number.POSITIVE_INFINITY,
  growingSeasonShiftDays = 0,
): number {
  if (
    !Number.isFinite(baseTempC) ||
    !Number.isFinite(tMinC) ||
    !Number.isFinite(tMaxC) ||
    !Number.isFinite(growingSeasonShiftDays) ||
    tMinC > tMaxC ||
    (upperTempC !== Number.POSITIVE_INFINITY &&
      (!Number.isFinite(upperTempC) || upperTempC <= baseTempC))
  ) {
    throw new RangeError('GDD temperatures must be finite and ordered');
  }
  const thermal = Math.max(
    0,
    (Math.min(tMaxC, upperTempC) + Math.max(tMinC, baseTempC)) / 2 - baseTempC,
  );
  return thermal * Math.max(0, 1 + growingSeasonShiftDays / 100);
}

/** Returns the phenological stage for accumulated GDD. */
export function stageForGdd(gdd: number, target: number): CropStage {
  if (!Number.isFinite(gdd) || gdd < 0) {
    throw new RangeError('accumulated GDD must be finite and non-negative');
  }
  if (!Number.isFinite(target) || target <= 0) {
    throw new RangeError('crop GDD target must be finite and positive');
  }
  const fraction = gdd / target;
  if (fraction <= 0) return 'planted';
  if (fraction < STAGE_GDD_FRACTIONS.vegetative) return 'emergence';
  if (fraction < STAGE_GDD_FRACTIONS.flowering) return 'vegetative';
  if (fraction < STAGE_GDD_FRACTIONS.grain_fill) return 'flowering';
  if (fraction < STAGE_GDD_FRACTIONS.mature) return 'grain_fill';
  return 'mature';
}

/** Published forage phase for an alfalfa cutting, separate from the grain ladder. */
export type ForageStage =
  | 'establishment'
  | 'vegetative'
  | 'bud'
  | 'bloom'
  | 'dormancy';

/** Days of year (crop-year run day) inside the modeled alfalfa dormancy window. */
export const ALFALFA_DORMANCY_START_DAY = 330;
export const ALFALFA_DORMANCY_END_DAY = 45;

/** True when a crop-year run day falls in the persisted alfalfa dormancy window. */
export function forageDormancyWindow(day: number): boolean {
  const wrapped = ((Math.round(day) - 1) % 365) + 1;
  return (
    wrapped >= ALFALFA_DORMANCY_START_DAY || wrapped <= ALFALFA_DORMANCY_END_DAY
  );
}

/** Published forage phase for a per-cut stand, kept separate from the canonical machine stage. */
export function alfalfaForageStageForGdd(
  gdd: number,
  target: number,
  dormant = false,
): ForageStage {
  if (dormant) return 'dormancy';
  if (
    !Number.isFinite(gdd) ||
    gdd < 0 ||
    !Number.isFinite(target) ||
    target <= 0
  ) {
    return 'establishment';
  }
  const fraction = gdd / target;
  if (fraction < 0.15) return 'establishment';
  if (fraction < 0.5) return 'vegetative';
  if (fraction < 0.7) return 'bud';
  return 'bloom';
}

/**
 * Provisional full-season above-ground cover-mix biomass (kg/ha) from thermal
 * time; 2.5 dry t/ac matches the cover_mix uptake baseline. Estimate provenance.
 */
export const COVER_MIX_FULL_BIOMASS_KG_HA = 6178;

/**
 * Thermal time to the cover-mix full-biomass ceiling (°C-days), mirroring
 * `cover_mix.json#gdd.to_maturity_c_days`. Owner: catalog row; Sync: used to
 * ramp companion-crop forage instead of planting it at full biomass.
 */
export const COVER_MIX_GDD_TO_MATURITY_C_DAYS = 750;

/** Cover-mix observation stages, distinct from the grain `CropStage` ladder. */
export type CoverMixStage =
  | 'interseeded'
  | 'emergence'
  | 'vegetative_biomass'
  | 'winter_dormancy'
  | 'spring_regrowth'
  | 'terminated';

/** Fraction of maturity thermal time reached by a stand, clamped to 0..1. */
export function coverMixGddFraction(
  stand: Pick<CropStand, 'gddAccrued' | 'gddTarget'>,
): number {
  if (!Number.isFinite(stand.gddTarget) || stand.gddTarget <= 0) return 0;
  if (!Number.isFinite(stand.gddAccrued) || stand.gddAccrued <= 0) return 0;
  return Math.max(0, Math.min(1, stand.gddAccrued / stand.gddTarget));
}

/** Standing cover-mix biomass from its own thermal time, never prior residue. */
export function coverMixBiomassKgHa(stand: CropStand): number {
  if (stand.stage === 'failed') return 0;
  const fitness =
    Number.isFinite(stand.plantingFitness) && stand.plantingFitness >= 0
      ? Math.min(1, stand.plantingFitness)
      : 1;
  return Math.round(
    COVER_MIX_FULL_BIOMASS_KG_HA * coverMixGddFraction(stand) * fitness,
  );
}

/**
 * Cover-mix stage for observation (fall dormancy and spring regrowth bands over
 * the thermal stages); the grain ladder stays unchanged, so other stands are
 * bit-identical. Lets an agent time spring termination.
 */
export function coverMixStageForStand(
  stand: CropStand,
  day: number,
): CoverMixStage {
  if (stand.stage === 'failed') return 'terminated';
  const calendarDay = ((Math.round(day) - 1) % 365) + 1;
  if (calendarDay >= 320 || calendarDay <= 45) return 'winter_dormancy';
  if (calendarDay > 45 && calendarDay < 110) return 'spring_regrowth';
  if (stand.stage === 'planted') return 'interseeded';
  if (stand.stage === 'emergence') return 'emergence';
  return 'vegetative_biomass';
}

/** Advances a crop stand by one day and returns the updated stand. */
export function advanceStandDay(
  stand: CropStand,
  tMinC: number,
  tMaxC: number,
  quality: DailyQualityInputs,
): CropStand {
  const gdd = gddForDay(stand.baseTempC, tMinC, tMaxC, stand.upperTempC);
  const previous = stand.qualityHistory.at(-1);
  const day =
    previous === undefined ? stand.plantingDay : (previous.day % 365) + 1;
  const yearIndex =
    previous === undefined
      ? stand.plantingYear
      : previous.yearIndex + (previous.day === 365 ? 1 : 0);
  return advanceCropStandTick(stand, {
    day,
    yearIndex,
    phase: 'night',
    gdd,
    quality,
  });
}

export function stageForStandGdd(
  stand: Pick<
    CropStand,
    'vernalizationIncluded' | 'vernalizationHours' | 'flowerCutting'
  >,
  gdd: number,
  target: number,
  requiredChillingHours?: number,
): CropStage;
export function stageForStandGdd(
  stand: Pick<
    CropStand,
    'vernalizationIncluded' | 'vernalizationHours' | 'flowerCutting'
  >,
  gdd: number,
  target: number,
  requiredChillingHours: number,
  forageOptions: { readonly dormant?: boolean },
): CropStage | ForageStage;
export function stageForStandGdd(
  stand: Pick<
    CropStand,
    'vernalizationIncluded' | 'vernalizationHours' | 'flowerCutting'
  >,
  gdd: number,
  target: number,
  requiredChillingHours = VERNALIZATION_REQUIRED_CHILLING_HOURS,
  forageOptions?: { readonly dormant?: boolean },
): CropStage | ForageStage {
  if (forageOptions !== undefined) {
    return alfalfaForageStageForGdd(
      gdd,
      target,
      forageOptions.dormant === true,
    );
  }
  const candidate =
    stand.flowerCutting === undefined
      ? stageForGdd(gdd, target)
      : gdd >= target * STAGE_GDD_FRACTIONS.flowering
        ? 'flowering'
        : stageForGdd(gdd, target);
  if (
    stand.vernalizationIncluded === true &&
    !vernalizationSatisfied(stand.vernalizationHours, requiredChillingHours) &&
    (candidate === 'flowering' ||
      candidate === 'grain_fill' ||
      candidate === 'mature')
  ) {
    return 'vegetative';
  }
  return candidate;
}

/** Why a stand is held back from the stage its GDD has reached. */
export interface StageHold {
  readonly reason: 'vernalization_chilling_short';
  readonly wouldBeStage: 'flowering' | 'grain_fill' | 'mature';
  readonly requiredChillingHours: number;
  readonly chillingHours: number;
}

/**
 * The chilling shortfall holding a winter stand at vegetative. Published so
 * the crop card can name the hold instead of printing a stage that disagrees
 * with accumulated GDD.
 */
export function stageHoldForStand(
  stand: Pick<
    CropStand,
    'vernalizationIncluded' | 'vernalizationHours' | 'flowerCutting'
  >,
  gdd: number,
  target: number,
  requiredChillingHours = VERNALIZATION_REQUIRED_CHILLING_HOURS,
): StageHold | undefined {
  if (stand.vernalizationIncluded !== true) return undefined;
  if (vernalizationSatisfied(stand.vernalizationHours, requiredChillingHours)) {
    return undefined;
  }
  const candidate =
    stand.flowerCutting === undefined
      ? stageForGdd(gdd, target)
      : gdd >= target * STAGE_GDD_FRACTIONS.flowering
        ? 'flowering'
        : stageForGdd(gdd, target);
  if (
    candidate !== 'flowering' &&
    candidate !== 'grain_fill' &&
    candidate !== 'mature'
  ) {
    return undefined;
  }
  return {
    reason: 'vernalization_chilling_short',
    wouldBeStage: candidate,
    requiredChillingHours,
    chillingHours: stand.vernalizationHours ?? 0,
  };
}

/**
 * Days past maturity from the stand's own GDD history (0 when unmatured).
 * Purpose: one basis for standing-loss and harvest-delay reads; the maturity
 * crossing is the record that reaches the mature GDD fraction. Owner: phenology.
 * Sync: `STAGE_GDD_FRACTIONS.mature` is the crossing and the harvest path uses
 * the same 0.95 target, so a readout never disagrees with settlement.
 */
export function daysPastMaturityForStand(
  stand: Pick<CropStand, 'gddTarget' | 'qualityHistory'>,
  clock: Pick<SimClock, 'day' | 'yearIndex'>,
): number {
  let accruedGdd = 0;
  for (const record of stand.qualityHistory) {
    accruedGdd += record.growthGdd ?? 0;
    if (accruedGdd >= stand.gddTarget * STAGE_GDD_FRACTIONS.mature) {
      const maturityOrdinal = record.yearIndex * 365 + record.day;
      return Math.max(0, clock.yearIndex * 365 + clock.day - maturityOrdinal);
    }
  }
  return 0;
}

/** Adds one phase's quality sample and closes its daily integral at Night. */
export function advanceCropStandTick(
  stand: CropStand,
  input: {
    readonly day: number;
    readonly yearIndex: number;
    readonly phase: Phase;
    readonly gdd: number;
    readonly quality: DailyQualityInputs;
    /** Additional chilling hours credited once at the Night tick. */
    readonly vernalizationHoursDelta?: number;
  },
): CropStand {
  if (
    !Number.isSafeInteger(input.day) ||
    input.day < 1 ||
    input.day > 365 ||
    !Number.isSafeInteger(input.yearIndex) ||
    input.yearIndex < 0 ||
    !PHASES.includes(input.phase)
  ) {
    throw new RangeError('crop tick clock is invalid');
  }
  if (!Number.isFinite(input.gdd) || input.gdd < 0) {
    throw new RangeError('crop tick GDD must be non-negative');
  }
  const chillDelta = input.vernalizationHoursDelta ?? 0;
  if (!Number.isFinite(chillDelta) || chillDelta < 0) {
    throw new RangeError('vernalization hours delta must be non-negative');
  }
  if (stand.stage === 'failed') {
    return stand;
  }
  const prior = stand.qualityAccumulator;
  if (
    prior !== null &&
    (prior.day !== input.day || prior.yearIndex !== input.yearIndex)
  ) {
    throw new TypeError('crop quality day was not closed at the Night tick');
  }
  const accumulator = addQualitySample(
    prior ?? emptyAccumulator(input.day, input.yearIndex),
    input.quality,
    input.gdd,
  );
  const gddAccrued = stand.gddAccrued + input.gdd;
  const updated: CropStand = {
    ...stand,
    gddAccrued,
    ...(stand.vernalizationHours === undefined
      ? {}
      : {
          vernalizationHours:
            (stand.vernalizationHours ?? 0) +
            (input.phase === 'night' ? chillDelta : 0),
        }),
    predictedFloweringDay: predictedFloweringDayFor({
      // A repeat-cut flower stand regrows from its cycle start (planting or the
      // previous cut), so the next-bloom projection must use that day rather
      // than the original planting day after cut 1.
      plantingDay:
        stand.flowerCutting === undefined
          ? stand.plantingDay
          : stand.flowerCutting.cycleStartDay,
      gddTarget: stand.gddTarget,
      ...(stand.flowerCutting === undefined
        ? {}
        : { floweringGddFraction: STAGE_GDD_FRACTIONS.flowering }),
    }),
    // A repeat-cut flower stand holds at `flowering` for the whole cut window instead of
    // aging into grain `mature`; non-flower stands keep the canonical ladder bit-identically.
    stage: stageForStandGdd(
      {
        ...stand,
        ...(stand.vernalizationHours === undefined
          ? {}
          : {
              vernalizationHours:
                stand.vernalizationHours +
                (input.phase === 'night' ? chillDelta : 0),
            }),
      },
      gddAccrued,
      stand.gddTarget,
    ),
    qualityAccumulator: accumulator,
    ...(stand.cropId === 'alfalfa'
      ? {
          forageDormant: forageDormancyWindow(input.day),
          forageStage: alfalfaForageStageForGdd(
            gddAccrued,
            stand.gddTarget,
            forageDormancyWindow(input.day),
          ),
        }
      : {}),
  };
  if (input.phase !== 'night') {
    return updated;
  }

  const categories = meanDailyQuality(accumulator);
  const dailyQuality = dailyQualityProduct({
    ...categories,
    sensitivities: stand.sensitivities,
  });
  const record: DailyQualityRecord = {
    day: input.day,
    yearIndex: input.yearIndex,
    tickCount: accumulator.tickCount,
    ...categories,
    dailyQuality,
    pollinationFactor:
      (accumulator.pollinationFactorSum ?? accumulator.tickCount) /
      accumulator.tickCount,
    growthGdd: gddForDailyGrowth(updated),
    growthSufficiency: dailyGrowthSufficiency(categories),
  };
  const qualityHistory = [...stand.qualityHistory, record];
  const growthGdd = record.growthGdd ?? 0;
  const growthSufficiency = record.growthSufficiency ?? 1;
  const priorBiologicalYield =
    stand.biologicalYieldPerAcre ??
    stand.yieldPotentialPerAcre * stand.cumulativeQuality;
  // Standing shatter accrues every Night after maturity, not only when a
  // harvest is booked: the same curve the harvest path uses, idempotently
  // derived from the stand's own history. Settlement consumes the persisted
  // value; dryness is priced at harvest, so this accrual is the base share.
  const daysStanding = daysPastMaturityForStand(updated, input);
  const standingShatter =
    updated.stage === 'mature' && daysStanding > 0
      ? Math.max(stand.shatterPct ?? 0, standingShatterPct(daysStanding))
      : undefined;
  // A repeat-cut flower stand is harvested at flowering onset (0.5 of the
  // per-cut target), so its growth accumulates against the flowering GDD
  // budget rather than the full per-cut target; otherwise every legal cut
  // realises only half the per-cut bunch potential.
  const growthDenominator =
    stand.flowerCutting === undefined
      ? stand.gddTarget
      : stand.gddTarget * STAGE_GDD_FRACTIONS.flowering;
  return {
    ...updated,
    dailyQuality,
    cumulativeQuality: seasonQualityIndex(qualityHistory, stand.sensitivities),
    ...(standingShatter === undefined ? {} : { shatterPct: standingShatter }),
    biologicalYieldPerAcre: Math.min(
      stand.yieldPotentialPerAcre,
      priorBiologicalYield +
        ((stand.yieldPotentialPerAcre * growthGdd * growthSufficiency) /
          growthDenominator) *
          (record.pollinationFactor ?? 1),
    ),
    qualityAccumulator: null,
    qualityHistory,
  };
}

/** Computes the daily quality product from six category qualities. */
export function dailyQualityProduct(inputs: DailyQualityInputs): number {
  const values = [
    inputs.waterQuality,
    inputs.nutrientQuality,
    inputs.thermalQuality,
    inputs.pestQuality,
    inputs.physicalQuality,
    inputs.managementQuality,
  ];
  if (
    values.some((value) => !Number.isFinite(value) || value < 0 || value > 1)
  ) {
    throw new RangeError('crop quality values must be between 0 and 1');
  }
  if (
    inputs.sensitivities.some(
      (sensitivity) => !Number.isFinite(sensitivity) || sensitivity < 0,
    )
  ) {
    throw new RangeError('crop sensitivities must be finite and non-negative');
  }
  const sensitivityTotal = inputs.sensitivities.reduce(
    (sum, sensitivity) => sum + sensitivity,
    0,
  );
  if (Math.abs(sensitivityTotal - 1) > 1e-9) {
    throw new RangeError('crop sensitivities must sum to 1');
  }
  let product = 1;
  for (let valueIndex = 0; valueIndex < values.length; valueIndex += 1) {
    const value = values[valueIndex];
    const sensitivity = inputs.sensitivities[valueIndex];
    if (value === undefined || sensitivity === undefined) {
      throw new TypeError('crop quality categories are incomplete');
    }
    product *= value ** sensitivity;
  }
  return product;
}

/**
 * Per-crop stress-integration weights [water, nutrient, thermal, pest, physical,
 * management] for the daily-quality product. Uniform 1/6 is neutral; deviations
 * are provisional extension-service magnitudes pending domain review.
 */
export const CROP_STRESS_WEIGHTS: Readonly<
  Record<string, readonly [number, number, number, number, number, number]>
> = {
  corn: [0.22, 0.2, 0.17, 0.15, 0.13, 0.13],
  corn_early: [0.22, 0.2, 0.17, 0.15, 0.13, 0.13],
  soybean: [0.19, 0.12, 0.17, 0.22, 0.15, 0.15],
  winter_wheat: [0.17, 0.15, 0.21, 0.21, 0.13, 0.13],
  oats: [0.18, 0.15, 0.19, 0.16, 0.16, 0.16],
  sorghum: [0.21, 0.16, 0.19, 0.15, 0.15, 0.14],
  sunflower: [0.18, 0.15, 0.17, 0.2, 0.15, 0.15],
  canola: [0.18, 0.16, 0.19, 0.19, 0.14, 0.14],
  barley: [0.17, 0.15, 0.2, 0.21, 0.14, 0.13],
  potato: [0.18, 0.17, 0.15, 0.26, 0.12, 0.12],
  sugar_beet: [0.19, 0.2, 0.16, 0.16, 0.15, 0.14],
  dry_bean: [0.19, 0.2, 0.16, 0.18, 0.14, 0.13],
  pumpkin: [0.19, 0.2, 0.16, 0.18, 0.14, 0.13],
  alfalfa: [0.18, 0.12, 0.16, 0.15, 0.15, 0.24],
  cover_mix: [1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6],
  // Ornamental cut stems: water and thermal stress dominate vase-quality and
  // stem length, with management standing for cutting/timing discipline.
  cut_flowers: [0.24, 0.12, 0.19, 0.13, 0.12, 0.2],
  sunflower_flowers: [0.23, 0.13, 0.18, 0.14, 0.12, 0.2],
};

/** Stress-integration weights for a crop (uniform neutral when unpublished). */
export function sensitivitiesForCrop(
  cropId: string,
): readonly [number, number, number, number, number, number] {
  return (
    CROP_STRESS_WEIGHTS[cropId] ?? [1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6]
  );
}

/** Creates an empty accumulator for daily crop-quality observations. */
function emptyAccumulator(
  day: number,
  yearIndex: number,
): DailyQualityAccumulator {
  return {
    day,
    yearIndex,
    tickCount: 0,
    thermalGddWeight: 0,
    waterQualitySum: 0,
    nutrientQualitySum: 0,
    thermalQualityWeightedSum: 0,
    pestQualitySum: 0,
    physicalQualitySum: 0,
    managementQualitySum: 0,
    pollinationFactorSum: 0,
  };
}

/** Adds one day of crop-quality measurements to the season accumulator. */
function addQualitySample(
  accumulator: DailyQualityAccumulator,
  quality: DailyQualityInputs,
  gdd: number,
): DailyQualityAccumulator {
  const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
  const waterQuality = clamp01(quality.waterQuality);
  const nutrientQuality = clamp01(quality.nutrientQuality);
  const thermalQuality = clamp01(quality.thermalQuality);
  const pestQuality = clamp01(quality.pestQuality);
  const physicalQuality = clamp01(quality.physicalQuality);
  const managementQuality = clamp01(quality.managementQuality);
  const values = [
    waterQuality,
    nutrientQuality,
    thermalQuality,
    pestQuality,
    physicalQuality,
    managementQuality,
  ];
  if (
    values.some((value) => !Number.isFinite(value) || value < 0 || value > 1)
  ) {
    throw new RangeError('crop quality samples must be between 0 and 1');
  }
  const pollinationFactor = quality.pollinationFactor ?? 1;
  if (
    !Number.isFinite(pollinationFactor) ||
    pollinationFactor < 0.85 ||
    pollinationFactor > 1.15
  ) {
    throw new RangeError('pollination factor must be between 0.85 and 1.15');
  }
  return {
    ...accumulator,
    tickCount: accumulator.tickCount + 1,
    thermalGddWeight: accumulator.thermalGddWeight + gdd,
    waterQualitySum: accumulator.waterQualitySum + waterQuality,
    nutrientQualitySum: accumulator.nutrientQualitySum + nutrientQuality,
    thermalQualityWeightedSum:
      accumulator.thermalQualityWeightedSum + thermalQuality * gdd,
    pestQualitySum: accumulator.pestQualitySum + pestQuality,
    physicalQualitySum: accumulator.physicalQualitySum + physicalQuality,
    managementQualitySum: accumulator.managementQualitySum + managementQuality,
    pollinationFactorSum:
      (accumulator.pollinationFactorSum ?? accumulator.tickCount) +
      pollinationFactor,
  };
}

/** Averages the recorded daily crop-quality measures. */
function meanDailyQuality(
  accumulator: DailyQualityAccumulator,
): Omit<DailyQualityInputs, 'sensitivities'> {
  if (accumulator.tickCount === 0) {
    throw new TypeError('cannot close a crop quality day without samples');
  }
  const divisor = accumulator.tickCount;
  return {
    waterQuality: accumulator.waterQualitySum / divisor,
    nutrientQuality: accumulator.nutrientQualitySum / divisor,
    thermalQuality:
      accumulator.thermalGddWeight === 0
        ? 1
        : accumulator.thermalQualityWeightedSum / accumulator.thermalGddWeight,
    pestQuality: accumulator.pestQualitySum / divisor,
    physicalQuality: accumulator.physicalQualitySum / divisor,
    managementQuality: accumulator.managementQualitySum / divisor,
  };
}

/** Converts daily temperature into growing-degree contribution for crop growth. */
function gddForDailyGrowth(stand: CropStand): number {
  const dailyGdd = stand.qualityAccumulator?.thermalGddWeight ?? 0;
  const gddBeforeDay = Math.max(0, stand.gddAccrued - dailyGdd);
  return Math.max(
    0,
    Math.min(stand.gddTarget, stand.gddAccrued) -
      Math.min(stand.gddTarget, gddBeforeDay),
  );
}

/** Measures whether daily growth conditions meet the crop?s needs. */
function dailyGrowthSufficiency(
  categories: Omit<DailyQualityInputs, 'sensitivities'>,
): number {
  return Math.min(
    categories.waterQuality,
    categories.nutrientQuality,
    categories.thermalQuality,
    categories.pestQuality,
    categories.physicalQuality,
    categories.managementQuality,
  );
}

/** Combines accumulated observations into a season-level crop-quality score. */
function seasonQualityIndex(
  history: readonly DailyQualityRecord[],
  sensitivities: DailyQualityInputs['sensitivities'],
): number {
  if (history.length === 0) return 1;
  const means = history.reduce(
    (total, record) => ({
      waterQuality: total.waterQuality + record.waterQuality,
      nutrientQuality: total.nutrientQuality + record.nutrientQuality,
      thermalQuality: total.thermalQuality + record.thermalQuality,
      pestQuality: total.pestQuality + record.pestQuality,
      physicalQuality: total.physicalQuality + record.physicalQuality,
      managementQuality: total.managementQuality + record.managementQuality,
    }),
    {
      waterQuality: 0,
      nutrientQuality: 0,
      thermalQuality: 0,
      pestQuality: 0,
      physicalQuality: 0,
      managementQuality: 0,
    },
  );
  const count = history.length;
  return dailyQualityProduct({
    waterQuality: means.waterQuality / count,
    nutrientQuality: means.nutrientQuality / count,
    thermalQuality: means.thermalQuality / count,
    pestQuality: means.pestQuality / count,
    physicalQuality: means.physicalQuality / count,
    managementQuality: means.managementQuality / count,
    sensitivities,
  });
}

/** Reports the completed fraction of a crop's vernalization requirement. */
export function vernalizationProgress(
  chillingHours: number,
  requiredChillingHours: number,
): number {
  if (!Number.isFinite(chillingHours) || chillingHours < 0) {
    throw new RangeError('chilling hours must be finite and non-negative');
  }
  if (!Number.isFinite(requiredChillingHours) || requiredChillingHours <= 0) {
    throw new RangeError(
      'vernalization requirement must be finite and positive',
    );
  }
  return Math.max(0, Math.min(1, chillingHours / requiredChillingHours));
}

/**
 * True when a stand has accumulated its full irreversible chilling requirement.
 * Purpose: published in field status so a warm autumn can be diagnosed instead
 * of showing an unexplained stalled stand.
 * Owner: phenology; Sync: required hours must match the agronomy winter-crop
 * constant and the catalog's vernalization flag.
 */
export function vernalizationSatisfied(
  vernalizationHours: number | undefined,
  requiredChillingHours: number,
): boolean {
  return (
    vernalizationProgress(vernalizationHours ?? 0, requiredChillingHours) >= 1
  );
}

/** Reports the photoperiod response factor for a day length. */
export function photoperiodFactor(
  dayLengthHours: number,
  criticalDayLengthHours: number,
  sensitivity = 1,
): number {
  if (!Number.isFinite(dayLengthHours) || dayLengthHours < 0) {
    throw new RangeError('day length must be finite and non-negative');
  }
  if (!Number.isFinite(criticalDayLengthHours) || criticalDayLengthHours <= 0) {
    throw new RangeError('critical day length must be finite and positive');
  }
  if (!Number.isFinite(sensitivity) || sensitivity < 0) {
    throw new RangeError(
      'photoperiod sensitivity must be finite and non-negative',
    );
  }
  const ratio = dayLengthHours / criticalDayLengthHours;
  return Math.max(0, Math.min(1 + sensitivity, ratio));
}

/** Shared vernalization fraction constant used across phenology calculations. */
export const vernalizationFraction = vernalizationProgress;
/** Shared daylight response factor constant used across phenology calculations. */
export const daylightResponseFactor = photoperiodFactor;

/** Structured vernalization input exchanged between phenology callers. */
export interface VernalizationInput {
  readonly chillingHours: number;
  readonly requiredChillingHours: number;
}

/** Structured photoperiod input exchanged between phenology callers. */
export interface PhotoperiodInput {
  readonly dayLengthHours: number;
  readonly criticalDayLengthHours: number;
  readonly sensitivity?: number;
  readonly allowCeiling?: boolean;
}

export interface SolarGddInput {
  readonly solarMj: number;
  readonly baselineSolarMj: number;
  readonly sensitivity?: number;
}

/**
 * Effective daily GDD after vernalization, photoperiod and solar response:
 * winter crops accumulate only the vernalized share, responsive day lengths
 * scale development by the catalog response class, and realized solar scales
 * thermal time independently of those gates. Non-vernal day-neutral crops
 * pass through thermal GDD times solar only.
 */
export function effectiveGddForDay(
  thermalGdd: number,
  vernalization?: VernalizationInput,
  photoperiod?: PhotoperiodInput,
  solar?: SolarGddInput,
): number {
  if (!Number.isFinite(thermalGdd) || thermalGdd < 0) {
    throw new RangeError('thermal GDD must be finite and non-negative');
  }
  const vernalized =
    vernalization === undefined
      ? 1
      : vernalizationProgress(
          vernalization.chillingHours,
          vernalization.requiredChillingHours,
        );
  const sensitivity = photoperiod?.sensitivity ?? 1;
  const dayFactor =
    photoperiod === undefined
      ? 1
      : Math.min(
          photoperiod.allowCeiling === true ? 1 + sensitivity : 1,
          photoperiodFactor(
            photoperiod.dayLengthHours,
            photoperiod.criticalDayLengthHours,
            sensitivity,
          ),
        );
  const solarFactor =
    solar === undefined
      ? 1
      : solarGddModifier(
          solar.solarMj,
          solar.baselineSolarMj,
          solar.sensitivity,
        );
  return thermalGdd * vernalized * dayFactor * solarFactor;
}

export function solarGddModifier(
  solarMj: number,
  baselineSolarMj: number,
  sensitivity = 0.1,
): number {
  if (
    !Number.isFinite(solarMj) ||
    solarMj < 0 ||
    !Number.isFinite(baselineSolarMj) ||
    baselineSolarMj <= 0
  ) {
    throw new RangeError(
      'solar inputs must be finite with a positive baseline',
    );
  }
  const boundedSensitivity = Math.max(0, Math.min(0.25, sensitivity));
  return Math.max(
    1 - boundedSensitivity,
    Math.min(
      1 + boundedSensitivity,
      1 + boundedSensitivity * (solarMj / baselineSolarMj - 1),
    ),
  );
}

/**
 * Advances a crop stand by one day with vernalization/photoperiod integration.
 * A thin climate-aware wrapper over the live `advanceCropStandTick` authority:
 * the agronomy tick calls that directly and the field observation uses this
 * wrapper for its next-day projection, so both execute the same stand path.
 */
export function advanceStandDayWithClimate(
  stand: CropStand,
  tMinC: number,
  tMaxC: number,
  quality: DailyQualityInputs,
  climate?: {
    readonly chillingHours?: number;
    readonly requiredChillingHours?: number;
    readonly dayLengthHours?: number;
    readonly criticalDayLengthHours?: number;
    readonly photoperiodSensitivity?: number;
    readonly allowPhotoperiodCeiling?: boolean;
    readonly solarMj?: number;
    readonly baselineSolarMj?: number;
    readonly solarSensitivity?: number;
  },
): CropStand {
  const thermal = gddForDay(stand.baseTempC, tMinC, tMaxC, stand.upperTempC);
  const photoperiodInput =
    climate?.dayLengthHours !== undefined &&
    climate.criticalDayLengthHours !== undefined
      ? {
          dayLengthHours: climate.dayLengthHours,
          criticalDayLengthHours: climate.criticalDayLengthHours,
          ...(climate.photoperiodSensitivity !== undefined
            ? { sensitivity: climate.photoperiodSensitivity }
            : {}),
          ...(climate.allowPhotoperiodCeiling === true
            ? { allowCeiling: true as const }
            : {}),
        }
      : undefined;
  const solar =
    climate?.solarMj !== undefined && climate.baselineSolarMj !== undefined
      ? {
          solarMj: climate.solarMj,
          baselineSolarMj: climate.baselineSolarMj,
          ...(climate.solarSensitivity !== undefined
            ? { sensitivity: climate.solarSensitivity }
            : {}),
        }
      : undefined;
  const gddWithSolar = effectiveGddForDay(
    thermal,
    climate?.chillingHours !== undefined &&
      climate.requiredChillingHours !== undefined
      ? {
          chillingHours: climate.chillingHours,
          requiredChillingHours: climate.requiredChillingHours,
        }
      : undefined,
    photoperiodInput,
    solar,
  );
  const previous = stand.qualityHistory.at(-1);
  const day =
    previous === undefined ? stand.plantingDay : (previous.day % 365) + 1;
  const yearIndex =
    previous === undefined
      ? stand.plantingYear
      : previous.yearIndex + (previous.day === 365 ? 1 : 0);
  return advanceCropStandTick(stand, {
    day,
    yearIndex,
    phase: 'night',
    gdd: gddWithSolar,
    quality,
  });
}
