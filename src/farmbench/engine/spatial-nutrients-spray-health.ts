/**
 * Zone/cell overloads of the field-scalar legacy path. Thresholds track the
 * legacy scalars except the recalibrated P/K burn pair; retunes must go
 * through calibration.json + source-register provenance with a
 * calibration-review flag. Never mean-dilutes partial coverage field-wide.
 */
import {
  CROP_PROTECTION_LABELS,
  CROP_STAGE_LADDER,
  checkApplicationLabel,
  isRowCrop,
  type LabelCheck,
  mechanicalSeedbankAfter,
  protectionProductLabel,
  reiUntilTickFromHours,
  resistanceFactorAfterSpray,
  SUB_LABEL_RATE_SHARE,
  scoutingEfficacyFactor,
  sprayerCoverageFactor,
  subLabelRateOutcome,
  type WeedStage,
  type WeedTool,
  weedStageFromSeedbank,
  weedToolDecision,
} from './application-constraints.ts';
import {
  type FertilizerProductId,
  fertilizerNutrientApplication,
} from './fertilizer.ts';
import {
  calculateManureNutrients,
  isWithinProvisionalWinterManureBan,
  type ManureApplicationMethod,
  manureIncorporationTiming,
  manureSetbackCheck,
} from './manure-application.ts';
import {
  type CropNutrientAmounts,
  cropNitrogenFixationFraction,
  cropNutrientYieldScale,
  cropPotentialNutrientUptakeKgHa,
  cropUptakeBaseline,
  cropUptakeShapes,
  nutrientDemandForGddInterval,
} from './nutrient-demand.ts';
import type { CropStand } from './phenology.ts';
import {
  applyLime,
  applyNutrientFlux,
  type NutrientApplication,
  nutrientSufficiency,
  type SoilState,
  type SoilUpdate,
  updateSoil,
  waterFilledPoreSpace,
  waterStress,
} from './soil.ts';
import {
  drainedWaterloggingFactor,
  type FieldDrainage,
} from './tile-drainage.ts';
import { waterloggingStressFactor } from './yield.ts';

/* ---------------- Thresholds (V1: identical to legacy scalars) ------- */

// @lat: [[engine-support#Engine support utilities#Zone commits and spatial health]]
// @lat: [[crop-operations#Crop operations#Nutrient uptake and settlement]]
/** N burn trigger: soil N above this multiple of total N demand scorches. */
export const N_BURN_RATIO_TRIGGER = 1.4;
// @lat: [[spatial-internals#Spatial internals#Cell nutrient and spray health]]
/** N burn floor: quality never burns below this via N alone. */
export const N_BURN_FLOOR = 0.3;
/** N burn slope per unit of excess ratio above the trigger. */
export const N_BURN_SLOPE = 0.25;
/**
 * P/K burn trigger multiple of total crop demand, recalibrated from the
 * unreachable legacy 10x/2000 kg/ha pair. Corn's total P/K uptake is only
 * ~48.88/185.96 kg/ha, so 25x leaves a normal calibrated 1000 kg/ha soil
 * pool (P ratio 20.5) unpenalised while firing on over-applied fields.
 */
export const PK_BURN_RATIO_TRIGGER = 25;
/** P/K burn floor (lighter than N). */
export const PK_BURN_FLOOR = 0.7;
/** P/K burn slope per unit of excess ratio above the trigger. */
export const PK_BURN_SLOPE = 0.05;
/**
 * P/K burn additionally requires this absolute soil pool (kg/ha). Lowered
 * from 2000 so a heavy over-application can actually reach it; the 1000
 * kg/ha normal calibrated pool stays below the floor.
 */
export const PK_BURN_MIN_SOIL_KGHA = 1_500;
/** Spray phytotoxicity trigger: multiples of the label max rate. */
export const SPRAY_OVER_RATE_TRIGGER = 1.5;
/** Spray burn slope per unit of excess ratio above the trigger. */
export const SPRAY_BURN_SLOPE = 0.4;
/**
 * Zone stress alert bands shared by the observability producer and the wake
 * gate. `warn` starts at 0.4; `critical` (which wakes a multi-day sleep) is 0.7.
 * ZO-H2: published here so the producer and wake reader cannot drift apart.
 */
export const ZONE_STRESS_WARN_LEVEL = 0.4;
export const ZONE_STRESS_CRITICAL_LEVEL = 0.7;
/** Spray damage cap, raised to the critical band so a severe burn can wake. */
export const SPRAY_DAMAGE_CAP = ZONE_STRESS_CRITICAL_LEVEL;
/** Inter-zone pest spillover cap per tick (anti-chaos cap). */
export const INTER_ZONE_SPILLOVER_CAP = 0.05;

/** One locked threshold row for the delivery table. */
export interface ThresholdRow {
  readonly name: string;
  readonly value: string;
  readonly legacySource: string;
  readonly scope: string;
}

/** Threshold table: identical magnitudes, newly scoped per cell/zone. */
export function spatialNutrientSprayThresholdTable(): readonly ThresholdRow[] {
  return [
    {
      name: 'N burn trigger',
      value: `soilN/totalN > ${N_BURN_RATIO_TRIGGER}`,
      legacySource: 'crop-nutrients.ts burnFactor',
      scope: 'per cell',
    },
    {
      name: 'N burn curve',
      value: `max(${N_BURN_FLOOR}, 1-(ratio-${N_BURN_RATIO_TRIGGER})*${N_BURN_SLOPE})`,
      legacySource: 'crop-nutrients.ts burnFactor',
      scope: 'per cell',
    },
    {
      name: 'P/K burn trigger',
      value: `soil/total > ${PK_BURN_RATIO_TRIGGER} && soil > ${PK_BURN_MIN_SOIL_KGHA} kg/ha`,
      legacySource: 'crop-nutrients.ts phosphorusBurn/potassiumBurn',
      scope: 'per cell',
    },
    {
      name: 'P/K burn curve',
      value: `max(${PK_BURN_FLOOR}, 1-(ratio-${PK_BURN_RATIO_TRIGGER})*${PK_BURN_SLOPE})`,
      legacySource: 'crop-nutrients.ts phosphorusBurn/potassiumBurn',
      scope: 'per cell',
    },
    {
      name: 'Liebig quality',
      value: 'min(N,P,K sufficiency) × burns × fruit-set',
      legacySource: 'crop-nutrients.ts nutrientQuality',
      scope: 'per cell → per-zone distribution',
    },
    {
      name: 'Spray damage trigger',
      value: `deposit/labelMax > ${SPRAY_OVER_RATE_TRIGGER}`,
      legacySource: 'crop-operations.ts overRate phytotoxicity',
      scope: 'per cell',
    },
    {
      name: 'Spray damage curve',
      value: `min(${SPRAY_DAMAGE_CAP}, prior + (over-${SPRAY_OVER_RATE_TRIGGER})*${SPRAY_BURN_SLOPE} + largeWeedPenalty)`,
      legacySource: 'crop-operations.ts sprayDamage',
      scope: 'per cell → per-zone mean',
    },
    {
      name: 'Deposit',
      value: 'rate × (1+calibErr) × setupFactor × (1-driftLoss)',
      legacySource: 'crop-operations.ts setup/scout/drift efficacy chain',
      scope: 'per cell',
    },
    {
      name: 'Sub-label share',
      value: `${SUB_LABEL_RATE_SHARE} of label max`,
      legacySource: 'application-constraints.ts subLabelRateOutcome',
      scope: 'per cell/zone',
    },
    {
      name: 'Weed ladder',
      value: 'small→mechanical, medium→hoe (row crops), large→herbicide',
      legacySource: 'application-constraints.ts weedToolDecision',
      scope: 'per cell weed stage',
    },
    {
      name: 'REI/PHI/buffers/MOA/plant-back/tank-mix',
      value: 'legacy label magnitudes, zone-scoped state',
      legacySource: 'application-constraints.ts + CROP_PROTECTION_LABELS',
      scope: 'per zone',
    },
    {
      name: 'q_day close',
      value: 'Π Qc^sc at Night only; zone=cell-mean; field=zone-weighted',
      legacySource: ' daily quality integral',
      scope: 'per cell → zone → field',
    },
  ];
}

/* ---------------- Zone/cell types ------------------------------------- */

/** Minimal agronomic unit this module operates on (grid cell or zone). */
export interface ZonePlot {
  readonly id: string;
  readonly acres: number;
  readonly soil: SoilState;
  readonly weedSeedbank?: number;
  readonly sprayDamage?: number;
  readonly sprayApplications?: number;
  readonly sprayRateByProduct?: Readonly<Record<string, number>>;
  /** Crop year `sprayRateByProduct` belongs to; annual ceilings reset yearly. */
  readonly sprayRateYearIndex?: number;
  readonly resistanceByMoa?: Readonly<Record<string, number>>;
  readonly reiUntilTick?: number;
  readonly reiUntilDay?: number;
  readonly phiUntilDay?: number;
  readonly plantBackUntilDay?: number;
}

/** Per-zone application log line for NMP/label audits (surfaced by I). */
export interface ZoneApplicationLogEntry {
  readonly zoneId: string;
  readonly fieldId: string;
  readonly workOrderId: string;
  readonly productId: string;
  readonly kind: 'fertilizer' | 'spray' | 'manure' | 'lime';
  readonly ratePerAcre: number;
  readonly rateUnit: string;
  /** Share of the zone the pass worked, when the caller scoped one. */
  readonly workedFraction?: number;
  readonly yearIndex: number;
  readonly day: number;
  readonly windMs?: number;
  readonly phiUntilDay?: number;
  readonly reiUntilTick?: number;
  readonly moa?: string;
  readonly depositLPerAcre?: number;
  readonly driftLossFactor?: number;
  readonly downwindDepositLPerAcre?: number;
}

/** Six accumulators sampled per tick, closed to q_day at Night. */
export interface CellQualityAccumulators {
  readonly water: number;
  readonly nutrient: number;
  readonly thermal: number;
  readonly pest: number;
  readonly physical: number;
  readonly management: number;
}

/** Provisional mode-of-action grouping per product (resistance per zone×MOA). */
export function moaForProduct(productId: string): string {
  const lower = productId.toLowerCase();
  if (lower.startsWith('herbicide')) return 'herbicide';
  if (lower.startsWith('insecticide')) return 'insecticide';
  if (lower.startsWith('fungicide')) return 'fungicide';
  return lower;
}

/* ---------------- Per-cell nutrient kernels ---------------------------- */

// @lat: [[spatial-internals#Spatial internals#Cell kernels]]
/** Burn factors for one cell — identical math to the legacy scalar. */
export function burnFactorsForSoil(input: {
  readonly soilNitrogenKgHa: number;
  readonly soilPhosphorusKgHa: number;
  readonly soilPotassiumKgHa: number;
  readonly totalNitrogen: number;
  readonly totalPhosphorus: number;
  readonly totalPotassium: number;
}): {
  readonly burnFactor: number;
  readonly phosphorusBurn: number;
  readonly potassiumBurn: number;
} {
  let burnFactor = 1;
  if (input.totalNitrogen > 0) {
    const ratio = input.soilNitrogenKgHa / input.totalNitrogen;
    if (ratio > N_BURN_RATIO_TRIGGER) {
      burnFactor = Math.max(
        N_BURN_FLOOR,
        1 - (ratio - N_BURN_RATIO_TRIGGER) * N_BURN_SLOPE,
      );
    }
  }
  const phosphorusBurn =
    input.totalPhosphorus > 0 &&
    input.soilPhosphorusKgHa > PK_BURN_MIN_SOIL_KGHA &&
    input.soilPhosphorusKgHa / input.totalPhosphorus > PK_BURN_RATIO_TRIGGER
      ? Math.max(
          PK_BURN_FLOOR,
          1 -
            (input.soilPhosphorusKgHa / input.totalPhosphorus -
              PK_BURN_RATIO_TRIGGER) *
              PK_BURN_SLOPE,
        )
      : 1;
  const potassiumBurn =
    input.totalPotassium > 0 &&
    input.soilPotassiumKgHa > PK_BURN_MIN_SOIL_KGHA &&
    input.soilPotassiumKgHa / input.totalPotassium > PK_BURN_RATIO_TRIGGER
      ? Math.max(
          PK_BURN_FLOOR,
          1 -
            (input.soilPotassiumKgHa / input.totalPotassium -
              PK_BURN_RATIO_TRIGGER) *
              PK_BURN_SLOPE,
        )
      : 1;
  return { burnFactor, phosphorusBurn, potassiumBurn };
}

/** Structured cell uptake result exchanged between spatial nutrients spray health callers. */
export interface CellUptakeResult {
  readonly soil: SoilState;
  readonly nutrientQuality: number;
  readonly soilUptakeKgHa: CropNutrientAmounts;
}

/**
 * Per-cell Liebig + burn. Same arithmetic as `applyCropNutrientUptake` with the
 * same thresholds, just scoped to one cell's soil instead of a field mean.
 */
export function applyCropNutrientUptakeToCell(
  soil: SoilState,
  stand: CropStand,
  gddIncrement: number,
): CellUptakeResult {
  if (!Number.isFinite(gddIncrement) || gddIncrement < 0) {
    throw new RangeError('crop nutrient GDD increment must be non-negative');
  }
  const baseline = cropUptakeBaseline(stand.cropId);
  const shapes = cropUptakeShapes(stand.cropId);
  if (baseline === null || shapes === null) {
    throw new TypeError(`crop ${stand.cropId} has no nutrient demand profile`);
  }
  const yieldScale = cropNutrientYieldScale({
    cropId: stand.cropId,
    yieldPotentialPerAcre: stand.yieldPotentialPerAcre,
    yieldUnit: stand.yieldUnit,
  });
  const soilUptake: Record<'nitrogen' | 'phosphorus' | 'potassium', number> = {
    nitrogen: 0,
    phosphorus: 0,
    potassium: 0,
  };
  const sufficiency: Record<'nitrogen' | 'phosphorus' | 'potassium', number> = {
    nitrogen: 1,
    phosphorus: 1,
    potassium: 1,
  };
  for (const nutrient of ['nitrogen', 'phosphorus', 'potassium'] as const) {
    const total = cropPotentialNutrientUptakeKgHa(
      stand.cropId,
      nutrient,
      yieldScale,
    );
    if (total === null) {
      throw new TypeError(
        `crop ${stand.cropId} has no ${nutrient} uptake baseline`,
      );
    }
    const potential = nutrientDemandForGddInterval(
      total,
      stand.gddAccrued,
      stand.gddAccrued + gddIncrement,
      stand.gddTarget,
      shapes[nutrient],
    );
    const fixation =
      nutrient === 'nitrogen'
        ? potential * cropNitrogenFixationFraction(stand.cropId)
        : 0;
    const soilDemand = potential - fixation;
    const mineralized =
      nutrient === 'nitrogen'
        ? Math.max(0, soil.organicMatterPct - 3) * 0.125
        : 0;
    const available =
      (nutrient === 'nitrogen'
        ? soil.nitrogenKgHa
        : nutrient === 'phosphorus'
          ? soil.phosphorusKgHa
          : soil.potassiumKgHa) + mineralized;
    const uptake = Math.min(soilDemand, available);
    soilUptake[nutrient] = uptake;
    sufficiency[nutrient] = nutrientSufficiency(uptake + fixation, potential);
  }
  const updatedSoil = applyNutrientFlux(soil, {
    applied: {},
    cropUptake: {
      nitrogenKgHa: soilUptake.nitrogen,
      phosphorusKgHa: soilUptake.phosphorus,
      potassiumKgHa: soilUptake.potassium,
    },
    losses: {},
  });
  const totalNitrogen =
    cropPotentialNutrientUptakeKgHa(stand.cropId, 'nitrogen', yieldScale) ?? 0;
  const totalPhosphorus =
    cropPotentialNutrientUptakeKgHa(stand.cropId, 'phosphorus', yieldScale) ??
    0;
  const totalPotassium =
    cropPotentialNutrientUptakeKgHa(stand.cropId, 'potassium', yieldScale) ?? 0;
  const burns = burnFactorsForSoil({
    soilNitrogenKgHa: soil.nitrogenKgHa,
    soilPhosphorusKgHa: soil.phosphorusKgHa,
    soilPotassiumKgHa: soil.potassiumKgHa,
    totalNitrogen,
    totalPhosphorus,
    totalPotassium,
  });
  // Fruit-set coupling for pumpkins/dry beans (same provisional curve).
  let fruitSet = 1;
  if (
    (stand.cropId === 'pumpkin' || stand.cropId === 'dry_bean') &&
    totalNitrogen > 0
  ) {
    const ratio = soil.nitrogenKgHa / totalNitrogen;
    fruitSet = ratio <= 1.25 ? 1 : Math.max(0.5, 1 - (ratio - 1.25) * 0.35);
  }
  return {
    soil: updatedSoil,
    nutrientQuality:
      Math.min(
        sufficiency.nitrogen,
        sufficiency.phosphorus,
        sufficiency.potassium,
      ) *
      burns.burnFactor *
      burns.phosphorusBurn *
      burns.potassiumBurn *
      fruitSet,
    soilUptakeKgHa: {
      nitrogenKgHa: soilUptake.nitrogen,
      phosphorusKgHa: soilUptake.phosphorus,
      potassiumKgHa: soilUptake.potassium,
    },
  };
}

/** Per-zone nutrient-quality distribution (no mean-dilution). */
export function nutrientQualityByZone(
  zones: readonly { readonly id: string; readonly nutrientQuality: number }[],
): Readonly<Record<string, number>> {
  const out: Record<string, number> = {};
  for (const zone of zones) out[zone.id] = zone.nutrientQuality;
  return out;
}

/**
 * Per-cell water + leaching/volatilization (same `updateSoil` math as the
 * legacy tick, scoped to one cell). The tile/drainage raster modifier is the
 * legacy `drainedWaterloggingFactor` selected by the cell's drainage class —
 * no new magnitudes, just per-cell scope.
 */
export function cellSoilAfterWeather(
  soil: SoilState,
  update: SoilUpdate,
): SoilState {
  return updateSoil(soil, update);
}

/** Per-cell waterlogging factor with the legacy tile/drainage modifier. */
export function waterloggingFactorForCell(
  saturation01: number,
  drainage?: FieldDrainage,
): number {
  const saturation = Math.max(0, Math.min(1, saturation01));
  if (drainage === undefined) return waterloggingStressFactor(saturation);
  return drainedWaterloggingFactor(saturation, drainage);
}

/**
 * Live per-cell waterlogging from the cell's dynamic water-filled pore space
 * (plus any transient ponding), routed through the same tile relief curve.
 * This replaces the static saturation constant at the realism gate.
 */
export function waterloggingFactorForSoilCell(
  soil: SoilState,
  drainage?: FieldDrainage,
  pondedWaterMm = 0,
): number {
  const wfps = waterFilledPoreSpace(soil, pondedWaterMm);
  return waterloggingFactorForCell(wfps, drainage);
}

/** Per-cell water stress (0 = no stress), same helper as the field path. */
export function waterStressForCell(soil: SoilState): number {
  return waterStress(soil);
}

/* ---------------- Fertilizer per zone (no mean-dilution) ---------------- */

/**
 * Full-rate-equivalent cap for a partially worked pass. A 2x rate over half
 * a field must not deposit twice the full-rate concentration on the covered
 * half: the worked fraction scales the rate used by every zone application.
 * Omitted fraction keeps the caller's explicit rate (legacy/precision
 * prescriptions are unaffected).
 */
export function coverageCappedRate(
  rate: number,
  workedFraction?: number,
): number {
  if (!Number.isFinite(rate) || rate < 0) {
    throw new RangeError('rate must be finite and non-negative');
  }
  if (workedFraction === undefined) return rate;
  if (
    !Number.isFinite(workedFraction) ||
    workedFraction < 0 ||
    workedFraction > 1
  ) {
    throw new RangeError('workedFraction must be within [0, 1]');
  }
  return rate * Math.min(1, workedFraction);
}

/**
 * Full-rate application for covered zones only. Unlike the legacy
 * field wrapper (rate × treatedAreaFraction), untouched zones keep their
 * soil — the clean half of a half-field pass never dilutes.
 */
export function fertilizerZoneApplication(
  productId: FertilizerProductId,
  rateLbPerAcre: number,
): NutrientApplication {
  return fertilizerNutrientApplication(productId, rateLbPerAcre, 1);
}

/** Apply fertilizer to zones. */
export function applyFertilizerToZones(
  zones: readonly ZonePlot[],
  input: {
    readonly fieldId: string;
    readonly workOrderId: string;
    readonly productId: FertilizerProductId;
    readonly rateLbPerAcre: number;
    readonly targetZoneIds: readonly string[];
    readonly yearIndex: number;
    readonly day: number;
    readonly nitrogenEfficacy?: number;
    /** Worked fraction of the pass; caps the rate at full-rate equivalent. */
    readonly workedFraction?: number;
  },
): {
  readonly zones: readonly ZonePlot[];
  readonly log: readonly ZoneApplicationLogEntry[];
} {
  if (input.rateLbPerAcre <= 0 || !Number.isFinite(input.rateLbPerAcre)) {
    throw new RangeError('fertilizer rate must be finite and positive');
  }
  const effectiveRate = coverageCappedRate(
    input.rateLbPerAcre,
    input.workedFraction,
  );
  if (!(effectiveRate > 0)) return { zones, log: [] };
  const targets = new Set(input.targetZoneIds);
  const base = fertilizerZoneApplication(input.productId, effectiveRate);
  const application: NutrientApplication =
    input.nitrogenEfficacy !== undefined &&
    input.nitrogenEfficacy !== 1 &&
    base.nitrogenKgHa !== undefined
      ? {
          ...base,
          nitrogenKgHa: base.nitrogenKgHa * input.nitrogenEfficacy,
        }
      : base;
  const next = zones.map((zone) => {
    if (!targets.has(zone.id)) return zone;
    return {
      ...zone,
      soil: applyNutrientFlux(zone.soil, {
        applied: application,
        cropUptake: {},
        losses: {},
      }),
    };
  });
  const log: ZoneApplicationLogEntry[] = [...targets].map((zoneId) => ({
    zoneId,
    fieldId: input.fieldId,
    workOrderId: input.workOrderId,
    productId: input.productId,
    kind: 'fertilizer' as const,
    ratePerAcre: effectiveRate,
    rateUnit: 'lb/ac',
    ...(input.workedFraction === undefined
      ? {}
      : { workedFraction: input.workedFraction }),
    yearIndex: input.yearIndex,
    day: input.day,
  }));
  return { zones: next, log };
}

/* ---------------- Spray per cell/zone ----------------------------------- */

/** Structured wind-driven drift transport for one spray pass. */
export interface SprayDriftTransport {
  readonly driftLossFactor: number;
  readonly downwindDepositLPerAcre: number;
  readonly driftRisk: number;
  readonly warnings: readonly string[];
}

/**
 * Drift transport from the live wind speed rather than a caller-supplied
 * constant. Higher wind and boom height increase off-target loss; distance to
 * a sensitive receptor increases exposure but reduces delivered downwind load.
 * Feeds the per-cell deposit and the neighbour-drift complaint seam.
 */
export function sprayDriftTransport(input: {
  readonly windMs: number;
  readonly rateLPerAcre: number;
  readonly distanceToSensitiveM?: number;
  readonly boomHeightM?: number;
  readonly dropletDriftProne?: boolean;
}): SprayDriftTransport {
  if (!Number.isFinite(input.windMs) || input.windMs < 0) {
    throw new RangeError('wind speed must be finite and non-negative');
  }
  if (!Number.isFinite(input.rateLPerAcre) || input.rateLPerAcre < 0) {
    throw new RangeError('spray rate must be finite and non-negative');
  }
  const windShare = Math.max(0, Math.min(0.65, (input.windMs - 3) / 12));
  const height = Math.max(
    0.8,
    1 + Math.max(0, (input.boomHeightM ?? 0.5) - 0.5) * 0.4,
  );
  const prone = input.dropletDriftProne === true ? 1.25 : 1;
  const distance = Math.max(
    0,
    input.distanceToSensitiveM === undefined
      ? 1
      : 1 / (1 + Math.max(0, input.distanceToSensitiveM) / 25),
  );
  const driftLossFactor = Math.max(
    0,
    Math.min(0.75, windShare * height * prone * (0.4 + 0.6 * distance)),
  );
  const warnings: string[] = [];
  if (input.windMs > 8) {
    warnings.push('spray_stop:wind_above_8_ms_drift_risk');
  }
  if (input.distanceToSensitiveM !== undefined && distance > 0.5) {
    warnings.push('spray_setback:sensitive_receptor_downwind');
  }
  return {
    driftLossFactor: Math.round(driftLossFactor * 1000) / 1000,
    downwindDepositLPerAcre:
      Math.round(input.rateLPerAcre * driftLossFactor * 1000) / 1000,
    driftRisk: Math.round(driftLossFactor * distance * 1000) / 1000,
    warnings,
  };
}

/**
 * Deposit raster value: rate × calibration × setup × drift retention.
 * At nominal calibration/setup/drift this equals the label rate exactly, so
 * 1-zone uniform input matches the legacy scalar.
 */
export function sprayDepositLPerAcre(input: {
  readonly rateLPerAcre: number;
  readonly calibrationErrorPct?: number;
  readonly setupFactor?: number;
  readonly driftLossFactor?: number;
}): number {
  if (!Number.isFinite(input.rateLPerAcre) || input.rateLPerAcre < 0) {
    throw new RangeError('spray rate must be finite and non-negative');
  }
  const calib = 1 + (input.calibrationErrorPct ?? 0);
  if (!Number.isFinite(calib) || calib < 0) {
    throw new RangeError(
      'calibration error must keep a non-negative multiplier',
    );
  }
  const setup = input.setupFactor ?? 1;
  const driftLoss = Math.max(0, Math.min(1, input.driftLossFactor ?? 0));
  return Math.max(0, input.rateLPerAcre * calib * setup * (1 - driftLoss));
}

/** Per-cell spray damage — identical trigger/curve to the legacy scalar. */
export function sprayDamageForDeposit(input: {
  readonly depositLPerAcre: number;
  readonly labelMaxRateLPerAcre: number | undefined;
  readonly priorDamage?: number;
  readonly largeWeedPenalty?: number;
}): number {
  const prior = Math.max(0, input.priorDamage ?? 0);
  const penalty = Math.max(0, input.largeWeedPenalty ?? 0);
  if (
    input.labelMaxRateLPerAcre === undefined ||
    input.labelMaxRateLPerAcre <= 0
  ) {
    return Math.min(SPRAY_DAMAGE_CAP, prior + penalty);
  }
  const overRate = input.depositLPerAcre / input.labelMaxRateLPerAcre;
  if (overRate <= SPRAY_OVER_RATE_TRIGGER && penalty <= 0) return prior;
  return Math.min(
    SPRAY_DAMAGE_CAP,
    prior +
      (overRate > SPRAY_OVER_RATE_TRIGGER
        ? (overRate - SPRAY_OVER_RATE_TRIGGER) * SPRAY_BURN_SLOPE
        : 0) +
      penalty,
  );
}

/** Structured cell spray result exchanged between spatial nutrients spray health callers. */
export interface CellSprayResult {
  readonly depositLPerAcre: number;
  readonly overRate: number;
  readonly damage: number;
  readonly efficacyFactor: number;
  readonly weedStage: WeedStage;
  readonly weedSeedbankAfter: number;
}

/** Per-cell spray outcome: deposit, burn, weed-stage efficacy. */
export function sprayOutcomeForCell(input: {
  readonly rateLPerAcre: number;
  readonly productId: string;
  readonly calibrationErrorPct?: number;
  readonly setupFactor?: number;
  readonly driftLossFactor?: number;
  readonly seedbank: number;
  readonly cropId: string;
  readonly tool?: WeedTool;
  readonly scoutingFactor?: number;
  readonly priorDamage?: number;
}): CellSprayResult {
  const label = CROP_PROTECTION_LABELS[input.productId];
  const deposit = sprayDepositLPerAcre({
    rateLPerAcre: input.rateLPerAcre,
    ...(input.calibrationErrorPct === undefined
      ? {}
      : { calibrationErrorPct: input.calibrationErrorPct }),
    ...(input.setupFactor === undefined
      ? {}
      : { setupFactor: input.setupFactor }),
    ...(input.driftLossFactor === undefined
      ? {}
      : { driftLossFactor: input.driftLossFactor }),
  });
  const overRate =
    label === undefined || label.maxRateLPerAcre <= 0
      ? 1
      : deposit / label.maxRateLPerAcre;
  const stage = weedStageFromSeedbank(input.seedbank);
  const isHerbicide = input.productId.toLowerCase().includes('herbicide');
  const largeWeedPenalty = stage === 'large' && isHerbicide ? 0.08 : 0;
  const damage = sprayDamageForDeposit({
    depositLPerAcre: deposit,
    labelMaxRateLPerAcre: label?.maxRateLPerAcre,
    ...(input.priorDamage === undefined
      ? {}
      : { priorDamage: input.priorDamage }),
    largeWeedPenalty,
  });
  const subLabel =
    label === undefined
      ? { efficacyFactor: 1, underDosed: false }
      : subLabelRateOutcome(deposit, label.maxRateLPerAcre);
  const scouting = input.scoutingFactor ?? 1;
  // Coverage chain mirrors the legacy scalar: setup × scout × sub-label,
  // minus drift steal. Weed-stage gates chemistry vs steel per
  const tool = input.tool ?? 'herbicide';
  const decision = weedToolDecision({ tool, stage, cropId: input.cropId });
  const stageGate = tool === 'herbicide' ? 1 : decision.efficacy;
  const efficacyFactor =
    Math.max(
      0,
      Math.min(
        1,
        1 * (input.setupFactor ?? 1) * scouting * subLabel.efficacyFactor -
          Math.max(0, input.driftLossFactor ?? 0) * 0.15,
      ),
    ) * stageGate;
  // Seedbank: under-dosed/streaky escapes compound; large-weed herbicide
  // passes leave escapes even at full rate (legacy magnitudes).
  let weedSeedbankAfter = input.seedbank;
  if (subLabel.underDosed || efficacyFactor < 0.85) {
    weedSeedbankAfter = Math.min(
      1,
      input.seedbank + 0.08 * (1 - efficacyFactor + 0.5),
    );
  } else if (stage === 'large' && isHerbicide) {
    weedSeedbankAfter = Math.min(
      1,
      Math.max(0.35, input.seedbank * (1 - 0.3 * efficacyFactor)),
    );
  }
  return {
    depositLPerAcre: Math.round(deposit * 1000) / 1000,
    overRate: Math.round(overRate * 1000) / 1000,
    damage: Math.round(damage * 1000) / 1000,
    efficacyFactor: Math.round(efficacyFactor * 1000) / 1000,
    weedStage: stage,
    weedSeedbankAfter: Math.round(weedSeedbankAfter * 1000) / 1000,
  };
}

/** Structured zone spray input exchanged between spatial nutrients spray health callers. */
export interface ZoneSprayInput {
  readonly fieldId: string;
  readonly workOrderId: string;
  readonly productId: string;
  readonly rateLPerAcre: number;
  readonly targetZoneIds: readonly string[];
  readonly yearIndex: number;
  readonly day: number;
  readonly windMs?: number;
  readonly calibrationErrorPct?: number;
  readonly driftLossFactor?: number;
  readonly scouted?: boolean;
  readonly tool?: WeedTool;
  readonly cropId?: string;
  /** Worked fraction of the pass; caps the rate at full-rate equivalent. */
  readonly workedFraction?: number;
}

/** Zone-scoped spray: full deposit on covered zones, untouched zones clean. */
export function applySprayToZones(
  zones: readonly ZonePlot[],
  input: ZoneSprayInput,
): {
  readonly zones: readonly ZonePlot[];
  readonly log: readonly ZoneApplicationLogEntry[];
} {
  const label = CROP_PROTECTION_LABELS[input.productId];
  const targets = new Set(input.targetZoneIds);
  const effectiveRate = coverageCappedRate(
    input.rateLPerAcre,
    input.workedFraction,
  );
  const setupFactor = sprayerCoverageFactor({});
  const scoutingFactor = scoutingEfficacyFactor(input.scouted ?? true);
  const driftTransport =
    input.driftLossFactor === undefined && input.windMs !== undefined
      ? sprayDriftTransport({
          windMs: input.windMs,
          rateLPerAcre: effectiveRate,
        })
      : null;
  const driftLossFactor =
    input.driftLossFactor ?? driftTransport?.driftLossFactor;
  const next = zones.map((zone) => {
    if (!targets.has(zone.id)) return zone;
    const outcome = sprayOutcomeForCell({
      rateLPerAcre: effectiveRate,
      productId: input.productId,
      ...(input.calibrationErrorPct === undefined
        ? {}
        : { calibrationErrorPct: input.calibrationErrorPct }),
      setupFactor,
      ...(driftLossFactor === undefined ? {} : { driftLossFactor }),
      seedbank: zone.weedSeedbank ?? 0.15,
      cropId: input.cropId ?? 'corn',
      ...(input.tool === undefined ? {} : { tool: input.tool }),
      scoutingFactor,
      ...(zone.sprayDamage === undefined
        ? {}
        : { priorDamage: zone.sprayDamage }),
    });
    const priorRates =
      zone.sprayRateYearIndex === input.yearIndex
        ? (zone.sprayRateByProduct ?? {})
        : {};
    const moa = moaForProduct(input.productId);
    const priorResistance = zone.resistanceByMoa?.[moa] ?? 0;
    const subLabel =
      label === undefined
        ? { underDosed: false }
        : subLabelRateOutcome(outcome.depositLPerAcre, label.maxRateLPerAcre);
    const resistance = resistanceFactorAfterSpray(priorResistance, {
      underDosed: subLabel.underDosed,
      sameModeStreak: (zone.sprayApplications ?? 0) >= 2 ? 2 : 0,
      tankMixConflict: false,
    });
    const reiUntilTick =
      label === undefined
        ? undefined
        : reiUntilTickFromHours(input.day * 4, 12);
    return {
      ...zone,
      sprayDamage: outcome.damage,
      weedSeedbank: outcome.weedSeedbankAfter,
      sprayApplications: (zone.sprayApplications ?? 0) + 1,
      sprayRateYearIndex: input.yearIndex,
      sprayRateByProduct: {
        ...priorRates,
        [input.productId]:
          (priorRates[input.productId] ?? 0) + outcome.depositLPerAcre,
      },
      resistanceByMoa: { ...(zone.resistanceByMoa ?? {}), [moa]: resistance },
      ...(reiUntilTick === undefined ? {} : { reiUntilTick }),
      ...(label === undefined
        ? {}
        : { phiUntilDay: input.day + label.phiDays }),
    };
  });
  const log: ZoneApplicationLogEntry[] = [...targets].map((zoneId) => {
    const zone = zones.find((candidate) => candidate.id === zoneId);
    const deposit = sprayDepositLPerAcre({
      rateLPerAcre: effectiveRate,
      ...(input.calibrationErrorPct === undefined
        ? {}
        : { calibrationErrorPct: input.calibrationErrorPct }),
      setupFactor,
      ...(driftLossFactor === undefined ? {} : { driftLossFactor }),
    });
    void zone;
    return {
      zoneId,
      fieldId: input.fieldId,
      workOrderId: input.workOrderId,
      productId: input.productId,
      kind: 'spray' as const,
      ratePerAcre: effectiveRate,
      rateUnit: 'L/ac',
      ...(input.workedFraction === undefined
        ? {}
        : { workedFraction: input.workedFraction }),
      yearIndex: input.yearIndex,
      day: input.day,
      ...(input.windMs === undefined ? {} : { windMs: input.windMs }),
      ...(label === undefined
        ? {}
        : { phiUntilDay: input.day + label.phiDays }),
      ...(label === undefined
        ? {}
        : { reiUntilTick: reiUntilTickFromHours(input.day * 4, 12) }),
      moa: moaForProduct(input.productId),
      depositLPerAcre: Math.round(deposit * 1000) / 1000,
      ...(driftTransport === null
        ? {}
        : {
            driftLossFactor: driftTransport.driftLossFactor,
            downwindDepositLPerAcre: driftTransport.downwindDepositLPerAcre,
          }),
    };
  });
  return { zones: next, log };
}

/* ---------------- Label / REI / PHI / buffers / MOA per zone ------------ */

/** Zone-scoped label check: same label, per-zone annual rate + setback. */
export function zoneLabelCheck(input: {
  readonly productId: string;
  readonly rateLPerAcre: number;
  readonly zoneAnnualAppliedLPerAcre: number;
  readonly distanceToSensitiveM?: number;
  readonly windMph: number;
  readonly windTowardSensitive?: boolean;
  readonly inversion?: boolean;
  readonly hoursSinceRain: number;
  readonly temperatureF: number;
  readonly day: number;
  readonly harvestDay?: number;
  readonly hoursSinceApplication?: number;
  readonly cropStage?: string;
  readonly bloomActive?: boolean;
  readonly coloniesForaging?: boolean;
  readonly applicatorCertified?: boolean;
  readonly plantBackElapsedDays?: number;
}): LabelCheck {
  const label = CROP_PROTECTION_LABELS[input.productId];
  if (label === undefined) return { allowed: true };
  const full = protectionProductLabel(input.productId, label);
  return checkApplicationLabel(full, {
    windMph: input.windMph,
    ...(input.windTowardSensitive === undefined
      ? {}
      : { windTowardSensitive: input.windTowardSensitive }),
    ...(input.inversion === undefined ? {} : { inversion: input.inversion }),
    hoursSinceRain: input.hoursSinceRain,
    temperatureF: input.temperatureF,
    day: input.day,
    ...(input.harvestDay === undefined ? {} : { harvestDay: input.harvestDay }),
    ...(input.hoursSinceApplication === undefined
      ? {}
      : { hoursSinceApplication: input.hoursSinceApplication }),
    ...(input.distanceToSensitiveM === undefined
      ? {}
      : { distanceToSensitiveM: input.distanceToSensitiveM }),
    ...(input.cropStage === undefined ? {} : { cropStage: input.cropStage }),
    stageLadder: [...CROP_STAGE_LADDER],
    ...(input.bloomActive === undefined
      ? {}
      : { bloomActive: input.bloomActive }),
    ...(input.coloniesForaging === undefined
      ? {}
      : { coloniesForaging: input.coloniesForaging }),
    ...(input.applicatorCertified === undefined
      ? {}
      : { applicatorCertified: input.applicatorCertified }),
    rateLbPerAcre: input.rateLPerAcre,
    annualAppliedLbPerAcre: input.zoneAnnualAppliedLPerAcre,
    ...(input.plantBackElapsedDays === undefined
      ? {}
      : { plantBackElapsedDays: input.plantBackElapsedDays }),
  });
}

/** Buffer/setback mask for one zone: true means the pass is blocked there. */
export function bufferMaskBlocked(
  distanceToSensitiveM: number | undefined,
  bufferM: number,
): boolean {
  if (bufferM < 0) throw new RangeError('buffer must be non-negative');
  if (distanceToSensitiveM === undefined) return false;
  return distanceToSensitiveM < bufferM;
}

/* ---------------- Manure / lime per zone -------------------------------- */

/** Apply manure to zones. */
export function applyManureToZones(
  zones: readonly ZonePlot[],
  input: {
    readonly fieldId: string;
    readonly workOrderId: string;
    readonly speciesId: string;
    readonly manureKg: number;
    readonly targetZoneIds: readonly string[];
    readonly targetAcres: number;
    readonly fieldAcres: number;
    readonly applicationMethod: ManureApplicationMethod;
    readonly yearIndex: number;
    readonly day: number;
    readonly distanceToWaterM?: number;
    readonly distanceToWellM?: number;
    readonly distanceToHouseM?: number;
    readonly hoursToIncorporation?: number;
    /** Worked fraction of the pass; caps the mass at full-rate equivalent. */
    readonly workedFraction?: number;
  },
): {
  readonly zones: readonly ZonePlot[];
  readonly log: readonly ZoneApplicationLogEntry[];
  readonly setbackBreach: boolean;
  readonly winterBan: boolean;
  readonly efficacyFactor: number;
} {
  const targets = new Set(input.targetZoneIds);
  const effectiveKg = coverageCappedRate(input.manureKg, input.workedFraction);
  const calc = calculateManureNutrients({
    speciesId: input.speciesId,
    manureKg: effectiveKg,
    acres: input.targetAcres,
    fieldAcres: input.fieldAcres,
    applicationMethod: input.applicationMethod,
  });
  if (calc === null) {
    throw new TypeError(`species ${input.speciesId} has no manure profile`);
  }
  const setback = manureSetbackCheck({
    ...(input.distanceToWaterM === undefined
      ? {}
      : { distanceToWaterM: input.distanceToWaterM }),
    ...(input.distanceToWellM === undefined
      ? {}
      : { distanceToWellM: input.distanceToWellM }),
    ...(input.distanceToHouseM === undefined
      ? {}
      : { distanceToHouseM: input.distanceToHouseM }),
  });
  const timing = manureIncorporationTiming({
    applicationMethod: input.applicationMethod,
    ...(input.hoursToIncorporation === undefined
      ? {}
      : { hoursToIncorporation: input.hoursToIncorporation }),
  });
  const winterBan = isWithinProvisionalWinterManureBan(input.day);
  const efficacyFactor =
    setback.efficacyFactor * timing.efficacyFactor * (winterBan ? 0.5 : 1);
  // N credit flows to the covered zones' next crop: scale the soil
  // application by efficacy (runoff/winter/incorporation losses).
  const scaled: NutrientApplication = {
    ...(calc.soilApplication.nitrogenKgHa === undefined
      ? {}
      : {
          nitrogenKgHa: calc.soilApplication.nitrogenKgHa * efficacyFactor,
        }),
    ...(calc.soilApplication.phosphorusKgHa === undefined
      ? {}
      : {
          phosphorusKgHa: calc.soilApplication.phosphorusKgHa * efficacyFactor,
        }),
    ...(calc.soilApplication.potassiumKgHa === undefined
      ? {}
      : {
          potassiumKgHa: calc.soilApplication.potassiumKgHa * efficacyFactor,
        }),
  };
  const next = zones.map((zone) => {
    if (!targets.has(zone.id)) return zone;
    // Covered cells also gain organic matter (provisional 0.02 pts/pass).
    const fed = applyNutrientFlux(zone.soil, {
      applied: scaled,
      cropUptake: {},
      losses: {},
    });
    return {
      ...zone,
      soil: {
        ...fed,
        organicMatterPct: Math.min(8, fed.organicMatterPct + 0.02),
      },
    };
  });
  const log: ZoneApplicationLogEntry[] = [...targets].map((zoneId) => ({
    zoneId,
    fieldId: input.fieldId,
    workOrderId: input.workOrderId,
    productId: `manure:${input.speciesId}`,
    kind: 'manure' as const,
    ratePerAcre: Math.round((effectiveKg / input.targetAcres) * 100) / 100,
    rateUnit: 'kg/ac',
    ...(input.workedFraction === undefined
      ? {}
      : { workedFraction: input.workedFraction }),
    yearIndex: input.yearIndex,
    day: input.day,
  }));
  return {
    zones: next,
    log,
    setbackBreach: setback.breach,
    winterBan,
    efficacyFactor: Math.round(efficacyFactor * 1000) / 1000,
  };
}

/** Apply lime to zones. */
export function applyLimeToZones(
  zones: readonly ZonePlot[],
  input: {
    readonly fieldId: string;
    readonly workOrderId: string;
    readonly tonsPerAcre: number;
    readonly targetZoneIds: readonly string[];
    readonly incorporationPlanned: boolean;
    readonly yearIndex: number;
    readonly day: number;
  },
): {
  readonly zones: readonly ZonePlot[];
  readonly log: readonly ZoneApplicationLogEntry[];
} {
  if (!Number.isFinite(input.tonsPerAcre) || input.tonsPerAcre <= 0) {
    throw new RangeError('lime rate must be finite and positive');
  }
  const targets = new Set(input.targetZoneIds);
  // Surface-applied lime without incorporation earns ~30% now (legacy).
  const effective =
    input.incorporationPlanned === false
      ? Math.max(0.05, input.tonsPerAcre * 0.3)
      : input.tonsPerAcre;
  const next = zones.map((zone) => {
    if (!targets.has(zone.id)) return zone;
    return { ...zone, soil: applyLime(zone.soil, effective) };
  });
  const log: ZoneApplicationLogEntry[] = [...targets].map((zoneId) => ({
    zoneId,
    fieldId: input.fieldId,
    workOrderId: input.workOrderId,
    productId: 'lime',
    kind: 'lime' as const,
    ratePerAcre: input.tonsPerAcre,
    rateUnit: 't/ac',
    yearIndex: input.yearIndex,
    day: input.day,
  }));
  return { zones: next, log };
}

/* ---------------- Health per cell/zone ---------------------------------- */

/**
 * q_day for one cell: Π Qc^sc. Closed at Night only by the caller;
 * tick samples are diagnostics, never separate multipliers.
 */
export function qDayForCell(
  acc: CellQualityAccumulators,
  sensitivities?: Partial<Record<keyof CellQualityAccumulators, number>>,
): number {
  const keys: (keyof CellQualityAccumulators)[] = [
    'water',
    'nutrient',
    'thermal',
    'pest',
    'physical',
    'management',
  ];
  const weights = keys.map((key) => sensitivities?.[key] ?? 1 / keys.length);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  if (Math.abs(total - 1) > 1e-6) {
    throw new RangeError('sensitivities must sum to 1');
  }
  // Geometric quality blend: each channel contributes value^weight so a single
  // failed channel drives the product (and the stand) toward zero.
  let blendedQuality = 1;
  keys.forEach((key, index) => {
    const value = Math.max(0, Math.min(1, acc[key]));
    const weight = weights[index] ?? 0;
    blendedQuality *= value ** weight;
  });
  return Math.max(0, Math.min(1, blendedQuality));
}

/**
 * Rolls per-cell daily quality (`q_day`) into zone and field means.
 *
 * Each zone mean is the arithmetic mean of its cells; the field mean weights
 * zone means by zone acres. Empty inputs default to 1 (no quality penalty).
 */
export function qDayRollup(input: {
  readonly cellsByZone: Readonly<Record<string, readonly number[]>>;
  readonly zoneAcres: Readonly<Record<string, number>>;
}): {
  readonly byZone: Readonly<Record<string, number>>;
  readonly field: number;
} {
  const byZone: Record<string, number> = {};
  let weightedQualitySum = 0;
  let totalZoneAcres = 0;
  for (const [zoneId, cells] of Object.entries(input.cellsByZone)) {
    const mean =
      cells.length === 0
        ? 1
        : cells.reduce((sum, value) => sum + value, 0) / cells.length;
    byZone[zoneId] = Math.round(mean * 1e6) / 1e6;
    const zoneAcres = input.zoneAcres[zoneId] ?? 0;
    weightedQualitySum += mean * zoneAcres;
    totalZoneAcres += zoneAcres;
  }
  return {
    byZone,
    field: totalZoneAcres <= 0 ? 1 : weightedQualitySum / totalZoneAcres,
  };
}

/**
 * Zone-to-zone pest and disease spillover: seeded draws, capped per
 * tick in per-tick hazard form. Caller supplies the seeded uniform draw.
 */
export function spreadPestZoneToZone(input: {
  readonly fromPressure: number;
  readonly toPressure: number;
  readonly seededDraw01: number;
  readonly windAlignment01?: number;
  readonly sharedEquipment?: boolean;
}): number {
  const from = Math.max(0, Math.min(1, input.fromPressure));
  const to = Math.max(0, Math.min(1, input.toPressure));
  const draw = Math.max(0, Math.min(1, input.seededDraw01));
  const alignment = Math.max(0, Math.min(1, input.windAlignment01 ?? 0.5));
  const equipment = input.sharedEquipment === true ? 1.5 : 1;
  // Per-tick hazard form keeps Night ticks from compounding chaotically.
  const hazard = Math.min(
    INTER_ZONE_SPILLOVER_CAP,
    from * 0.1 * alignment * equipment,
  );
  if (draw > hazard * 10) return to;
  return Math.max(0, Math.min(1, to + hazard * draw * 10));
}

/* ---------------- Helpers shared with legacy wrappers ------------------- */

/** Is row crop id. */
export function isRowCropId(cropId: string): boolean {
  return isRowCrop(cropId);
}

export type { WeedStage, WeedTool };
export { mechanicalSeedbankAfter, weedStageFromSeedbank, weedToolDecision };
