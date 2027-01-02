/** Models soil water, nutrients, trafficability, and daily soil-state changes.
 *
 * Soil-layer decision (chunk 21): nitrate is a single 0–15 cm pool
 * (`nitrateNitrogenKgHa`); Darcy multi-layer transport is a future chunk, not
 * this one. Leaching, denitrification and uptake all draw on the one pool.
 */
import { poundsPerAcreToKilogramsPerHectare } from '../core/units.ts';

/** One catalog lb/acre on the soil kg/ha basis (1 lb/ac = 1.12085 kg/ha). */
const POUNDS_PER_ACRE_KG_PER_HECTARE = poundsPerAcreToKilogramsPerHectare(1);
export interface SoilState {
  readonly texture: SoilTexture;
  readonly organicMatterPct: number;
  readonly waterMm: number;
  readonly fieldCapacityMm: number;
  readonly wiltingPointMm: number;
  readonly temperatureC: number;
  readonly nitrogenKgHa: number;
  readonly activeOrganicNitrogenKgHa: number;
  readonly nitrateNitrogenKgHa: number;
  readonly ammoniumNitrogenKgHa: number;
  readonly bulkDensityGcm3: number;
  readonly saturation: number;
  readonly phosphorusKgHa: number;
  readonly potassiumKgHa: number;
  readonly ph: number;
  readonly nitrogenProcessLedger?: NitrogenProcessLedger;
  /** Last settled quarter-day N flux, used by readouts instead of re-deriving. */
  readonly lastProcessFlux?: {
    readonly mineralizationKgHa: number;
    readonly denitrificationKgHa: number;
    readonly leachingKgHa: number;
    readonly drainageMm: number;
    readonly preDrainWaterFilledPoreSpace: number;
    readonly hours?: number;
  };
}

/** Shared soil textures constant used across soil calculations. */
export const SOIL_TEXTURES = [
  'sand',
  'sandy_loam',
  'loam',
  'silt_loam',
  'clay_loam',
  'clay',
] as const;

/** Named soil texture variant used across soil. */
export type SoilTexture = (typeof SOIL_TEXTURES)[number];

/** Structured soil update exchanged between soil callers. */
export interface SoilUpdate {
  readonly precipMm: number;
  readonly et0Mm: number;
  readonly airTempC: number;
  readonly drainageRetentionFactor?: number;
  /** Hourly gravity-drainage capacity (mm/h); defaults to the texture rate. */
  readonly drainageRateMmPerHour?: number;
  /** Event duration in hours; enables texture-limited infiltration. */
  readonly hours?: number;
  /**
   * Multiplier on infiltration capacity (0..1). Compaction lowers it the same
   * way `waterCellTick` does on the grid: `1 - 0.5 * compaction01`.
   */
  readonly infiltrationFactor?: number;
  /** Transient surface ponding carried into pre-drain pore filling (mm). */
  readonly pondedWaterMm?: number;
  /** Subsurface tile capacity applied today (mm), from dailyTileDrainageMm. */
  readonly tileDrainageMm?: number;
  readonly tickKey?: string;
}

/** Structured nutrient application exchanged between soil callers. */
export interface NutrientApplication {
  readonly nitrogenKgHa?: number;
  readonly phosphorusKgHa?: number;
  readonly potassiumKgHa?: number;
}

/** Structured nutrient flux exchanged between soil callers. */
export interface NutrientFlux {
  readonly applied: NutrientApplication;
  readonly cropUptake: NutrientApplication;
  readonly losses: NutrientApplication;
}

/** Structured nutrient mass balance exchanged between soil callers. */
export interface NutrientMassBalance {
  readonly nitrogenKgHa: number;
  readonly phosphorusKgHa: number;
  readonly potassiumKgHa: number;
}

/** Structured soil update result exchanged between soil callers. */
export interface SoilUpdateResult {
  readonly soil: SoilState;
  readonly waterFlux: SoilWaterFlux;
  readonly nutrientFlux: NutrientFlux;
  readonly nitrogenProcessFlux: {
    readonly mineralizationKgHa: number;
    readonly denitrificationKgHa: number;
    readonly leachingKgHa: number;
  };
}

/** Structured soil water flux exchanged between soil callers. */
export interface SoilWaterFlux {
  readonly precipitationMm: number;
  readonly infiltrationMm: number;
  readonly runoffMm: number;
  readonly drainageMm: number;
  readonly evapotranspirationMm: number;
  /** Water temporarily ponded on the surface after the event (mm). */
  readonly pondedMm: number;
  /** Water removed by installed tile drainage (mm). */
  readonly tileDrainageMm: number;
  /** Pre-drain water-filled pore space that drove process rates. */
  readonly preDrainWaterFilledPoreSpace: number;
}

/** User-supplied baseline profiles; nitrate and ammonium ranges remain explicit. */
export const SOIL_NITROGEN_BASELINES = {
  sand: {
    bulkDensityGcm3: 1.55,
    saturation: 0.24,
    activeOrganicNitrogenKgHa: 1200,
    nitrateNitrogenKgHa: { min: 10, max: 25 },
    ammoniumNitrogenKgHa: { min: 5, max: 15 },
  },
  sandy_loam: {
    bulkDensityGcm3: 1.45,
    saturation: 0.26,
    activeOrganicNitrogenKgHa: 1800,
    nitrateNitrogenKgHa: { min: 15, max: 35 },
    ammoniumNitrogenKgHa: { min: 8, max: 20 },
  },
  loam: {
    bulkDensityGcm3: 1.35,
    saturation: 0.4,
    activeOrganicNitrogenKgHa: 2500,
    nitrateNitrogenKgHa: { min: 20, max: 50 },
    ammoniumNitrogenKgHa: { min: 10, max: 25 },
  },
  silt_loam: {
    bulkDensityGcm3: 1.3,
    saturation: 0.4,
    activeOrganicNitrogenKgHa: 3200,
    nitrateNitrogenKgHa: { min: 25, max: 60 },
    ammoniumNitrogenKgHa: { min: 15, max: 30 },
  },
  clay_loam: {
    bulkDensityGcm3: 1.32,
    saturation: 0.45,
    activeOrganicNitrogenKgHa: 3500,
    nitrateNitrogenKgHa: { min: 20, max: 45 },
    ammoniumNitrogenKgHa: { min: 15, max: 35 },
  },
  clay: {
    bulkDensityGcm3: 1.25,
    saturation: 0.51,
    activeOrganicNitrogenKgHa: 4000,
    nitrateNitrogenKgHa: { min: 15, max: 40 },
    ammoniumNitrogenKgHa: { min: 20, max: 40 },
  },
} as const;

type NutrientField = 'nitrogenKgHa' | 'phosphorusKgHa' | 'potassiumKgHa';

const NUTRIENT_FIELDS: readonly NutrientField[] = [
  'nitrogenKgHa',
  'phosphorusKgHa',
  'potassiumKgHa',
];

const P2O5_TO_P = 0.4364;
const K2O_TO_K = 0.8302;

const CAPACITY: Record<SoilTexture, number> = {
  sand: 90,
  sandy_loam: 140,
  loam: 200,
  silt_loam: 230,
  clay_loam: 260,
  clay: 300,
};

const WILTING: Record<SoilTexture, number> = {
  sand: 25,
  sandy_loam: 50,
  loam: 80,
  silt_loam: 95,
  clay_loam: 110,
  clay: 135,
};

const INITIAL_NUTRIENTS: Record<
  SoilTexture,
  { p: number; k: number; ph: number }
> = {
  sand: { p: 10, k: 90, ph: 5.7 },
  sandy_loam: { p: 10, k: 90, ph: 5.7 },
  loam: { p: 18, k: 130, ph: 5.8 },
  silt_loam: { p: 18, k: 130, ph: 5.8 },
  clay_loam: { p: 20, k: 150, ph: 5.9 },
  clay: { p: 20, k: 150, ph: 5.9 },
};

// @lat: [[crops#Crops and soil#Soil#Soil state, stress, and field settlement]]
/** Creates a soil profile for a given texture. */
export function createSoil(texture: SoilTexture): SoilState {
  const fieldCapacityMm = fieldCapacityMmForTexture(texture);
  const wiltingPointMm = wiltingPointMmForTexture(texture);
  const nutrients = INITIAL_NUTRIENTS[texture];
  const nitrogen = SOIL_NITROGEN_BASELINES[texture];
  const nitrateNitrogenKgHa =
    (nitrogen.nitrateNitrogenKgHa.min + nitrogen.nitrateNitrogenKgHa.max) / 2;
  const ammoniumNitrogenKgHa =
    (nitrogen.ammoniumNitrogenKgHa.min + nitrogen.ammoniumNitrogenKgHa.max) / 2;
  return {
    texture,
    organicMatterPct: 3,
    waterMm: fieldCapacityMm * 0.7,
    fieldCapacityMm,
    wiltingPointMm,
    temperatureC: 10,
    nitrogenKgHa: nitrateNitrogenKgHa + ammoniumNitrogenKgHa,
    activeOrganicNitrogenKgHa: nitrogen.activeOrganicNitrogenKgHa,
    nitrateNitrogenKgHa,
    ammoniumNitrogenKgHa,
    bulkDensityGcm3: nitrogen.bulkDensityGcm3,
    saturation: nitrogen.saturation,
    phosphorusKgHa: nutrients.p,
    potassiumKgHa: nutrients.k,
    ph: nutrients.ph,
  };
}

/** Migrates snapshots written before soil N pools were separated. */
export function migrateLegacySoilState(soil: SoilState): SoilState {
  const pools = [
    soil.activeOrganicNitrogenKgHa,
    soil.nitrateNitrogenKgHa,
    soil.ammoniumNitrogenKgHa,
    soil.bulkDensityGcm3,
    soil.saturation,
  ];
  if (pools.every((value) => value === undefined)) {
    const profile = SOIL_NITROGEN_BASELINES[soil.texture];
    return {
      ...soil,
      activeOrganicNitrogenKgHa: 0,
      nitrateNitrogenKgHa: soil.nitrogenKgHa,
      ammoniumNitrogenKgHa: 0,
      bulkDensityGcm3: profile.bulkDensityGcm3,
      saturation: profile.saturation,
    };
  }
  if (pools.some((value) => value === undefined)) {
    throw new TypeError('soil snapshot has incomplete nitrogen pool data');
  }
  validateNutrientPools(soil);
  return soil;
}

/** Validates the persisted soil profile and nutrient pool invariants. */
export function assertSoilState(soil: SoilState): void {
  validateNutrientPools(soil);
  if (
    !SOIL_TEXTURES.includes(soil.texture) ||
    !Number.isFinite(soil.waterMm) ||
    !Number.isFinite(soil.fieldCapacityMm) ||
    !Number.isFinite(soil.wiltingPointMm) ||
    !Number.isFinite(soil.temperatureC) ||
    soil.wiltingPointMm < 0 ||
    soil.fieldCapacityMm <= soil.wiltingPointMm ||
    soil.waterMm < soil.wiltingPointMm ||
    soil.waterMm > soil.fieldCapacityMm
  ) {
    throw new RangeError('soil water profile is invalid');
  }
}

/** Returns the provisional field capacity for a soil texture. */
export function fieldCapacityMmForTexture(texture: SoilTexture): number {
  return CAPACITY[texture];
}

/** Returns the provisional wilting point for a soil texture. */
export function wiltingPointMmForTexture(texture: SoilTexture): number {
  return WILTING[texture];
}

/** Estimates saturated hydraulic conductivity for a texture and organic matter level. */
export function hydraulicConductivityMmPerHour(
  texture: SoilTexture,
  organicMatterPct = 3,
): number {
  const base: Record<SoilTexture, number> = {
    sand: 120,
    sandy_loam: 60,
    loam: 25,
    silt_loam: 15,
    clay_loam: 8,
    clay: 3,
  };
  if (!Number.isFinite(organicMatterPct) || organicMatterPct < 0) {
    throw new RangeError('organic matter must be finite and non-negative');
  }
  return base[texture] * (1 + organicMatterPct / 100);
}

/**
 * Steady intake rate (mm/hour) per texture at 3% organic matter. Sized so a
 * quarter-day convective storm (daily rain / 4) can exceed clay's intake while
 * sand still absorbs any shipped rain day: a 50 mm day (12.5 mm event) runs
 * off clay but not sand.
 */
const INFILTRATION_INTAKE_MM_PER_HOUR: Record<SoilTexture, number> = {
  sand: 30,
  sandy_loam: 18,
  loam: 10,
  silt_loam: 6,
  clay_loam: 3,
  clay: 1.5,
};

// @lat: [[weather#Weather and climate#Field weather#Per-field weather and soil settlement#Tile drainage, soil water, and pollination]]
/** Estimates infiltration capacity for a texture and organic matter level. */
export function infiltrationCapacityMm(
  texture: SoilTexture,
  organicMatterPct = 3,
): number {
  if (!Number.isFinite(organicMatterPct) || organicMatterPct < 0) {
    throw new RangeError('organic matter must be finite and non-negative');
  }
  return (
    INFILTRATION_INTAKE_MM_PER_HOUR[texture] * (1 + organicMatterPct / 100)
  );
}

/** Estimates drainage rate for a texture. */
export function drainageRateMmPerHour(texture: SoilTexture): number {
  const base: Record<SoilTexture, number> = {
    sand: 90,
    sandy_loam: 45,
    loam: 20,
    silt_loam: 12,
    clay_loam: 6,
    clay: 2,
  };
  return base[texture];
}

/**
 * Relative gravity-drainage speed (0..1). Sand drains at full speed; clay
 * retains a floor so the quarter-day budget still conserves water, while
 * clay's surplus lingers and ponds longer after the same storm.
 */
export function textureDrainageFactor(rateMmPerHour: number): number {
  if (!Number.isFinite(rateMmPerHour) || rateMmPerHour < 0) {
    throw new RangeError('drainage rate must be finite and non-negative');
  }
  return 0.35 + 0.65 * Math.min(1, rateMmPerHour / 90);
}

/** Returns the organic-matter water-retention bonus (mm) for a texture. */
export function organicMatterWaterRetentionBonusMm(
  texture: SoilTexture,
  organicMatterPct: number,
): number {
  if (!Number.isFinite(organicMatterPct) || organicMatterPct < 0) {
    throw new RangeError('organic matter must be finite and non-negative');
  }
  return fieldCapacityMmForTexture(texture) * (organicMatterPct / 100) * 0.5;
}

/** Reports a compaction factor from bulk density. */
export function compactionFactor(bulkDensityGcm3: number): number {
  if (!Number.isFinite(bulkDensityGcm3) || bulkDensityGcm3 <= 0) {
    throw new RangeError('bulk density must be finite and positive');
  }
  return Math.max(0, Math.min(1, 1.6 / bulkDensityGcm3));
}

/** Returns the plant-available water fraction (0 at wilting point, 1 at field capacity). */
export function plantAvailableWaterFraction(soil: SoilState): number {
  const span = soil.fieldCapacityMm - soil.wiltingPointMm;
  if (span <= 0) return 0;
  return Math.max(0, (soil.waterMm - soil.wiltingPointMm) / span);
}

/** Returns total pore-space water in mm for a soil profile. */
export function saturationWaterMm(soil: SoilState): number {
  return soil.saturation * 1000;
}

// @lat: [[environmental-systems#Environmental systems#Environmental readiness integration]]
/**
 * Dynamic water-filled pore space from current water (plus transient ponding)
 * over the profile's pore volume. This replaces any static saturation constant
 * at process gates: field capacity is roughly 0.45-0.55 WFPS here, so a soaked
 * or ponded field can legitimately cross the 0.60 anaerobic onset.
 */
export function waterFilledPoreSpace(
  soil: SoilState,
  additionalWaterMm = 0,
): number {
  const poreWaterMm = saturationWaterMm(soil);
  if (!Number.isFinite(poreWaterMm) || poreWaterMm <= 0) {
    throw new RangeError('soil saturation pore volume must be positive');
  }
  const water = soil.waterMm + additionalWaterMm;
  if (!Number.isFinite(water) || water < 0) {
    throw new RangeError('soil water must be finite and non-negative');
  }
  return Math.max(0, Math.min(1, water / poreWaterMm));
}

/**
 * Pre-drain WFPS used by denitrification and waterlogging: infiltrated rain and
 * carried-over surface ponding fill pores before gravitational drainage acts.
 */
export function preDrainWaterFilledPoreSpace(
  soil: SoilState,
  infiltratedMm: number,
  pondedWaterMm = 0,
): number {
  return waterFilledPoreSpace(
    soil,
    Math.max(0, infiltratedMm) + Math.max(0, pondedWaterMm),
  );
}

/**
 * Pre-drain plant-available water fraction: stored water plus today's
 * infiltrating rain and ponding, measured against the field-capacity span.
 * Unlike profile WFPS this reaches 1.0 on shipped loams, so the waterlogging
 * yield channel can fire on rain-saturated profiles.
 */
export function preDrainPlantAvailableWaterFraction(
  soil: SoilState,
  infiltratedMm: number,
  pondedWaterMm = 0,
): number {
  const span = soil.fieldCapacityMm - soil.wiltingPointMm;
  if (span <= 0) return 0;
  const water =
    soil.waterMm +
    Math.max(0, infiltratedMm) +
    Math.max(0, pondedWaterMm) -
    soil.wiltingPointMm;
  return Math.max(0, Math.min(1, water / span));
}

/** Ponding carried into the next event: runoff minus what re-infiltrates/drains. */
export function pondingMmFromRunoff(
  runoffMm: number,
  drainageMmPerDay = 12,
): number {
  if (!Number.isFinite(runoffMm) || runoffMm < 0) {
    throw new RangeError('runoff must be finite and non-negative');
  }
  if (!Number.isFinite(drainageMmPerDay) || drainageMmPerDay < 0) {
    throw new RangeError('drainage must be finite and non-negative');
  }
  return Math.max(0, Math.min(runoffMm, runoffMm - drainageMmPerDay));
}

/**
 * Fraction of plant-available water at or above which a field is too wet to
 * traffic. Shared by the gate and its reason so wetness is priced identically
 * in both paths (CT-05).
 */
export const TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85;

/**
 * Live water-filled pore space ceiling for field traffic. Stored water is
 * clamped at field capacity, so this ceiling sits on the reachable
 * field-capacity band (~0.50 WFPS on the shipped loams, 0.58 on clay loam)
 * instead of the unreachable 0.75. A field is refused when either its
 * plant-available water fraction or its dynamic WFPS crosses the published
 * ceiling, so a soaked/ponded profile is no longer considered trafficable just
 * because its texture happens to hold more water.
 */
export const TRAFFICABILITY_MAX_WFPS = 0.5;

/** Live WFPS of a field's current soil water (no additional infiltration). */
export function fieldWaterFilledPoreSpace(soil: SoilState): number {
  return waterFilledPoreSpace(soil);
}

/**
 * Seedbed preparation quality from live WFPS. Working a wet profile smears the
 * seedbed, so the factor stays at 1 until the anaerobic onset and then falls.
 */
export function seedbedWetnessFactor(soil: SoilState): number {
  const wfps = fieldWaterFilledPoreSpace(soil);
  return Math.max(
    0.55,
    Math.min(1, 1 - Math.max(0, wfps - DENITRIFICATION_ONSET_WFPS) * 1.5),
  );
}

/**
 * Planter downforce multiplier from live WFPS: wet soil needs less downforce
 * (and a smeared furrow), dry soil needs more. Shared by engine and orders.
 */
export function downforceWetnessFactor(soil: SoilState): number {
  const wfps = fieldWaterFilledPoreSpace(soil);
  return Math.max(0.7, Math.min(1.3, 1 + (0.45 - wfps) * 0.8));
}

/** Order-creation adapter: the same seedbed factor from a field's live soil. */
export function seedbedWetnessForField(field: {
  readonly soil: SoilState;
}): number {
  return seedbedWetnessFactor(field.soil);
}

/** Order-creation adapter: the same downforce factor from a field's live soil. */
export function downforceWetnessForField(field: {
  readonly soil: SoilState;
}): number {
  return downforceWetnessFactor(field.soil);
}

/** Reachable anaerobic band: a slightly wet profile to a soaked profile. */
export const DENITRIFICATION_ONSET_WFPS = 0.46;
export const DENITRIFICATION_FULL_WFPS = 0.75;

/**
 * Explicit standing-forage floor after cover grazing, in kg/ha. This is a
 * mass-per-area residual, not the 8 cm sward height in `RESIDUAL_MIN_CM`;
 * keeping it explicit avoids reading a centimetre constant as kilograms.
 */
export const COVER_FORAGE_MIN_KG_HA = 800;

/** Returns a trafficability reason for the current soil state. */
export function soilTrafficabilityReason(soil: SoilState): string {
  if (soil.temperatureC < 2) return 'frozen';
  if (
    plantAvailableWaterFraction(soil) >=
      TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION ||
    fieldWaterFilledPoreSpace(soil) >= TRAFFICABILITY_MAX_WFPS
  ) {
    return 'saturated';
  }
  return 'trafficable';
}

/** Shared field capacity for texture constant used across soil calculations. */
export const fieldCapacityForTexture = fieldCapacityMmForTexture;
/** Shared wilting point for texture constant used across soil calculations. */
export const wiltingPointForTexture = wiltingPointMmForTexture;
/** Shared hydraulic conductivity constant used across soil calculations. */
export const hydraulicConductivity = hydraulicConductivityMmPerHour;
/** Shared infiltration capacity constant used across soil calculations. */
export const infiltrationCapacity = infiltrationCapacityMm;
/** Shared drainage rate constant used across soil calculations. */
export const drainageRate = drainageRateMmPerHour;
/** Shared organic matter water retention bonus constant used across soil calculations. */
export const organicMatterWaterRetentionBonus =
  organicMatterWaterRetentionBonusMm;
/** Shared trafficability reason constant used across soil calculations. */
export const trafficabilityReason = soilTrafficabilityReason;

export function nitrateLeachingKgHa(input: {
  readonly nitrateNitrogenKgHa: number;
  readonly drainageMm: number;
  readonly denitrificationKgHa?: number;
  readonly drainageBasisMm?: number;
}): number {
  for (const [label, value] of [
    ['nitrate', input.nitrateNitrogenKgHa],
    ['drainage', input.drainageMm],
    ['denitrification', input.denitrificationKgHa ?? 0],
    ['drainage basis', input.drainageBasisMm ?? 50],
  ] as const) {
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError(`${label} must be finite and non-negative`);
    }
  }
  const basis = input.drainageBasisMm ?? 50;
  if (basis === 0) return 0;
  const leachable = Math.max(
    0,
    input.nitrateNitrogenKgHa - (input.denitrificationKgHa ?? 0),
  );
  // Saturating drainage response: event-scale drainage keeps removing a
  // larger share of the leachable pool instead of hitting a flat 15% cap.
  return leachable * (1 - Math.exp(-input.drainageMm / basis));
}

// @lat: [[environmental-systems#Environmental systems#Weather, physics and reachability]]
/** Advances soil water and temperature by one day and reports nutrient losses. */
export function updateSoilWithFlux(
  soil: SoilState,
  update: SoilUpdate,
): SoilUpdateResult {
  validateWaterInputs(soil, update);
  const hours = update.hours;
  if (hours !== undefined && (!Number.isFinite(hours) || hours < 0)) {
    throw new RangeError('soil update hours must be finite and non-negative');
  }
  const pondedWaterMm = Math.max(0, update.pondedWaterMm ?? 0);
  const hoursScale = hours === undefined ? 1 : Math.min(1, hours / 24);
  const infiltrationFactor = Math.max(
    0,
    Math.min(1, update.infiltrationFactor ?? 1),
  );
  const infiltrationCapacityMmForEvent =
    hours === undefined
      ? undefined
      : infiltrationCapacityMm(soil.texture, soil.organicMatterPct) *
        hours *
        infiltrationFactor;
  const infiltrated = Math.min(
    update.precipMm,
    (infiltrationCapacityMmForEvent ?? 50) * infiltrationFactor,
  );
  const runoff = update.precipMm - infiltrated;
  const retention = Math.max(
    0,
    Math.min(0.9, update.drainageRetentionFactor ?? 0),
  );
  const excessWaterMm = Math.max(
    0,
    soil.waterMm + infiltrated - soil.fieldCapacityMm,
  );
  const gravityDrainageFactor =
    hours === undefined
      ? 1
      : textureDrainageFactor(
          update.drainageRateMmPerHour ?? drainageRateMmPerHour(soil.texture),
        );
  const gravityDrainage =
    excessWaterMm * (1 - retention) * hoursScale * gravityDrainageFactor;
  const undrainedExcessMm = Math.max(
    0,
    excessWaterMm * (1 - retention) * hoursScale - gravityDrainage,
  );
  const tileFloorMm =
    soil.wiltingPointMm + 0.6 * (soil.fieldCapacityMm - soil.wiltingPointMm);
  const tileDrainage =
    update.tileDrainageMm === undefined
      ? 0
      : Math.max(
          0,
          Math.min(
            update.tileDrainageMm,
            soil.waterMm + infiltrated - gravityDrainage - tileFloorMm,
          ),
        );
  const drainage = gravityDrainage + tileDrainage;
  const waterAfterDrain = soil.waterMm + infiltrated - drainage;
  const et = Math.min(waterAfterDrain - soil.wiltingPointMm, update.et0Mm);
  const evapotranspiration = Math.max(0, et);
  const waterMm = Math.min(
    soil.fieldCapacityMm,
    Math.max(soil.wiltingPointMm, waterAfterDrain - evapotranspiration),
  );
  const temperatureC =
    soil.temperatureC + (update.airTempC - soil.temperatureC) * 0.3;
  if (!Number.isFinite(temperatureC)) {
    throw new RangeError('updated soil temperature must be finite');
  }
  const preDrainWfps = preDrainWaterFilledPoreSpace(
    soil,
    infiltrated,
    pondedWaterMm,
  );
  const waterFlux: SoilWaterFlux = {
    precipitationMm: update.precipMm,
    infiltrationMm: infiltrated,
    runoffMm: runoff,
    drainageMm: drainage,
    evapotranspirationMm: evapotranspiration,
    pondedMm: pondingMmFromRunoff(
      runoff + pondedWaterMm + undrainedExcessMm,
      drainage + (drainageRateMmPerHour(soil.texture) * hoursScale) / 24,
    ),
    tileDrainageMm: tileDrainage,
    preDrainWaterFilledPoreSpace: preDrainWfps,
  };
  const mineralizationKgHa =
    dailyNitrogenMineralizationKgHa({
      activeOrganicNitrogenKgHa: soil.activeOrganicNitrogenKgHa,
      soilTemperatureC: temperatureC,
      waterContent: waterMm / 1000,
      wiltingPoint: soil.wiltingPointMm / 1000,
      fieldCapacity: soil.fieldCapacityMm / 1000,
      saturation: soil.saturation,
    }) * hoursScale;
  const denitrificationKgHa =
    dailyDenitrificationLossKgHa({
      nitrateNitrogenKgHa: soil.nitrateNitrogenKgHa,
      soilTemperatureC: temperatureC,
      waterFilledPoreSpace: preDrainWfps,
      onsetWfps: DENITRIFICATION_ONSET_WFPS,
      fullWfps: DENITRIFICATION_FULL_WFPS,
    }) * hoursScale;
  const leachingKgHa =
    nitrateLeachingKgHa({
      nitrateNitrogenKgHa: soil.nitrateNitrogenKgHa,
      drainageMm: drainage,
      denitrificationKgHa,
      drainageBasisMm: 50 * Math.max(0.25, hoursScale),
    }) * hoursScale;
  const nutrientFlux: NutrientFlux = {
    applied: {},
    cropUptake: {},
    losses: {
      nitrogenKgHa: denitrificationKgHa + leachingKgHa,
    },
  };
  const soilAfterLosses = applyNutrientFlux(
    { ...soil, waterMm, temperatureC },
    nutrientFlux,
  );
  const nitrogenProcessFlux = {
    mineralizationKgHa,
    denitrificationKgHa,
    leachingKgHa,
  };
  const tickKey =
    update.tickKey ??
    [
      soil.waterMm,
      soil.temperatureC,
      update.precipMm,
      update.et0Mm,
      update.airTempC,
      update.hours ?? 24,
      update.pondedWaterMm ?? 0,
      update.tileDrainageMm ?? -1,
    ].join('|');
  const updatedSoil: SoilState = {
    ...soilAfterLosses,
    activeOrganicNitrogenKgHa:
      soil.activeOrganicNitrogenKgHa - mineralizationKgHa,
    ammoniumNitrogenKgHa:
      soilAfterLosses.ammoniumNitrogenKgHa + mineralizationKgHa,
    nitrogenKgHa: soilAfterLosses.nitrogenKgHa + mineralizationKgHa,
    nitrogenProcessLedger: postNitrogenProcessFlux(
      soil.nitrogenProcessLedger,
      nitrogenProcessFlux,
      tickKey,
      soil.nitrogenKgHa + soil.activeOrganicNitrogenKgHa,
    ),
    lastProcessFlux: {
      mineralizationKgHa,
      denitrificationKgHa,
      leachingKgHa,
      drainageMm: drainage,
      preDrainWaterFilledPoreSpace: preDrainWfps,
      ...(hours === undefined ? {} : { hours }),
    },
  };
  assertNutrientMassBalance(soil, updatedSoil, nutrientFlux);
  return {
    soil: updatedSoil,
    waterFlux,
    nutrientFlux,
    nitrogenProcessFlux,
  };
}

/** Advances soil water and temperature by one day. */
export function updateSoil(soil: SoilState, update: SoilUpdate): SoilState {
  return updateSoilWithFlux(soil, update).soil;
}

/**
 * Projects soil temperature forward over daily mean air temperatures using the
 * same 0.3 relaxation factor `updateSoilWithFlux` applies each day, so a
 * seasonal capacity scan can prefer a week whose soil will actually have
 * warmed past the crop's cold gate instead of a cold week with free crew-days.
 */
export function projectSoilTemperatureC(
  currentC: number,
  dailyMeanAirTempsC: readonly number[],
): number {
  let projected = currentC;
  for (const meanC of dailyMeanAirTempsC) {
    if (!Number.isFinite(meanC)) continue;
    projected = projected + (meanC - projected) * 0.3;
  }
  return projected;
}

/** Returns a 0..1 water stress index (0 = no stress). */
export function waterStress(soil: SoilState): number {
  const available = soil.fieldCapacityMm - soil.wiltingPointMm;
  if (available <= 0) {
    return 1;
  }
  const fraction = (soil.waterMm - soil.wiltingPointMm) / available;
  return Math.max(0, Math.min(1, 1 - fraction));
}

// @lat: [[weather#Weather and climate#Work windows]]
/** Returns whether the field is trafficable (not too wet/frozen). */
export function isTrafficable(soil: SoilState): boolean {
  return soilTrafficabilityReason(soil) === 'trafficable';
}

// @lat: [[crops#Crops and soil#Nutrients and fertilizer]]
/** Applies a nutrient application to the soil. */
export function applyNutrients(
  soil: SoilState,
  application: NutrientApplication,
): SoilState {
  const flux: NutrientFlux = {
    applied: application,
    cropUptake: {},
    losses: {},
  };
  const updated = applyNutrientFlux(soil, flux);
  assertNutrientMassBalance(soil, updated, flux);
  return updated;
}

/**
 * Adds organic matter (percentage points, capped at 8%). Residue, manure and
 * cover terminations accrue slowly; mineralization draws it down elsewhere.
 * Provisional magnitudes.
 */
export function withOrganicMatter(
  soil: SoilState,
  deltaPct: number,
): SoilState {
  if (!Number.isFinite(deltaPct)) {
    throw new RangeError('organic matter delta must be finite');
  }
  const organicMatterPct = Math.min(
    8,
    Math.max(0, soil.organicMatterPct + deltaPct),
  );
  const retentionDelta =
    organicMatterWaterRetentionBonusMm(soil.texture, organicMatterPct) -
    organicMatterWaterRetentionBonusMm(soil.texture, soil.organicMatterPct);
  const fieldCapacityMm = Math.max(
    soil.wiltingPointMm + 1,
    soil.fieldCapacityMm + retentionDelta,
  );
  return {
    ...soil,
    organicMatterPct,
    fieldCapacityMm,
    waterMm: Math.min(
      fieldCapacityMm,
      Math.max(soil.wiltingPointMm, soil.waterMm),
    ),
  };
}

/**
 * pH agricultural lime moves soil toward. Defined with the shared lime
 * response curve in `soil-variable-rate.ts` so the recommendation, advisory
 * projection and engine response cannot drift; re-exported here.
 */
import {
  LIME_NEUTRAL_PH,
  LIME_SATURATION_TONS_PER_ACRE,
  LIME_TON_KG,
  LIME_TON_LB,
  limePhResponse,
} from './soil-variable-rate.ts';

export {
  LIME_NEUTRAL_PH,
  LIME_SATURATION_TONS_PER_ACRE,
  LIME_TON_KG,
  LIME_TON_LB,
  limePhResponse,
};

// @lat: [[crops#Crops and soil#Soil amendments and biologicals]]
/**
 * Applies agricultural lime (t/acre): pH moves partway toward neutral 6.8.
 * Provisional rate response; acidifying nitrogen is applied separately.
 */
export function applyLime(soil: SoilState, tonsPerAcre: number): SoilState {
  if (!Number.isFinite(tonsPerAcre) || tonsPerAcre <= 0) {
    throw new RangeError('lime rate must be finite and positive');
  }
  // Full incorporation credit: at a sufficient rate the pH correction reaches
  // the neutral target (shift 1). A surface pass books only 30% of the rate,
  // which resolves to a 30% correction through this same curve.
  return {
    ...soil,
    ph: limePhResponse(soil.ph, tonsPerAcre),
  };
}

/**
 * Yield factor from soil pH: 1 inside [6.0, 7.0], falling to 0.7 at pH 5.0
 * or 8.0 (provisional linear limbs). Neutral soils are unaffected.
 */
export const PH_OPTIMAL_BAND = { min: 6, max: 7 } as const;

// @lat: [[enterprise-economics#Enterprise economics#Varieties and soil grading]]
export function phQualityFactor(ph: number): number {
  if (!Number.isFinite(ph)) {
    throw new RangeError('soil pH must be finite');
  }
  if (ph >= PH_OPTIMAL_BAND.min && ph <= PH_OPTIMAL_BAND.max) return 1;
  if (ph < PH_OPTIMAL_BAND.min) {
    return Math.max(0.7, 1 - ((PH_OPTIMAL_BAND.min - ph) / 1) * 0.3);
  }
  return Math.max(0.7, 1 - ((ph - PH_OPTIMAL_BAND.max) / 1) * 0.3);
}

// @lat: [[crop-operations#Crop operations#Specialty post-harvest and protected cultivation]]
/** Applies validated application, uptake, and loss fluxes to the soil pools. */
export function applyNutrientFlux(
  soil: SoilState,
  flux: NutrientFlux,
): SoilState {
  validateNutrientPools(soil);
  const applied = validateApplication(flux.applied, 'applied');
  const cropUptake = validateApplication(flux.cropUptake, 'crop uptake');
  const losses = validateApplication(flux.losses, 'losses');
  const updated: Record<NutrientField, number> = {
    nitrogenKgHa: 0,
    phosphorusKgHa: 0,
    potassiumKgHa: 0,
  };

  for (const field of NUTRIENT_FIELDS) {
    const available = soil[field] + applied[field];
    const removed = cropUptake[field] + losses[field];
    // POST hardening: uptake+losses built as fractions of the available pool
    // can exceed it by 1 ulp in floating point (e.g. lossFraction 1 after a
    // fractional uptake). Tolerate a 1e-9 relative excess and clamp to zero
    // instead of throwing; genuine over-draws still fail closed.
    const tolerance = 1e-9 * Math.max(1, Math.abs(available));
    if (!Number.isFinite(available) || removed > available + tolerance) {
      throw new RangeError(
        `nutrient ${field} flux exceeds available soil pool`,
      );
    }
    updated[field] = Math.max(0, available - removed);
  }

  const nitrogenRemoved = cropUptake.nitrogenKgHa + losses.nitrogenKgHa;
  const nitrateAvailable = soil.nitrateNitrogenKgHa + applied.nitrogenKgHa;
  const nitrateRemoved = Math.min(nitrateAvailable, nitrogenRemoved);
  // Clamp both split pools to non-negative: subtracting a fractional removal
  // from a pool can leave a sub-1e-13 residue that validates as a negative
  // pool and crashes the next uptake tick (F01).
  const ammoniumRemoved = nitrogenRemoved - nitrateRemoved;

  return {
    ...soil,
    ...updated,
    nitrateNitrogenKgHa: Math.max(0, nitrateAvailable - nitrateRemoved),
    ammoniumNitrogenKgHa: Math.max(
      0,
      soil.ammoniumNitrogenKgHa - ammoniumRemoved,
    ),
  };
}

/** Returns 0..1 nitrogen stress (0 = no stress). */
export function nitrogenStress(soil: SoilState, demandKgHa: number): number {
  if (demandKgHa <= 0) return 0;
  const ratio = soil.nitrogenKgHa / demandKgHa;
  return Math.max(0, Math.min(1, 1 - ratio));
}

/** Returns the 0..1 fraction of potential nutrient demand met by actual uptake. */
export function nutrientSufficiency(
  actualUptakeKgHa: number,
  potentialDemandKgHa: number,
): number {
  const actual = validateFluxAmount(actualUptakeKgHa, 'actual nutrient uptake');
  const demand = validateFluxAmount(
    potentialDemandKgHa,
    'potential nutrient demand',
  );
  return demand === 0 ? 1 : Math.min(1, actual / demand);
}

/** Converts ppm to kg/ha as ppm * depth_cm * density_kg_m3 / 10,000. */
export function soilTestPpmToKgHa(
  concentrationPpm: number,
  sampleDepthCm: number,
  bulkDensityKgM3: number,
): number {
  const concentration = validateFluxAmount(
    concentrationPpm,
    'soil-test concentration',
  );
  if (!Number.isFinite(sampleDepthCm) || sampleDepthCm <= 0) {
    throw new RangeError('soil-test sample depth must be finite and positive');
  }
  if (!Number.isFinite(bulkDensityKgM3) || bulkDensityKgM3 <= 0) {
    throw new RangeError('soil bulk density must be finite and positive');
  }
  return (concentration * sampleDepthCm * bulkDensityKgM3) / 10_000;
}

/** Converts fertilizer or removal expressed as P₂O₅ to elemental phosphorus. */
export function p2o5KgHaToElementalPKgHa(p2o5KgHa: number): number {
  return validateFluxAmount(p2o5KgHa, 'P₂O₅ amount') * P2O5_TO_P;
}

/**
 * Converts elemental soil phosphorus (kg/ha) onto the catalog P₂O₅ lb/ac
 * basis so a status read can be turned into a `fertilise_field` rate.
 */
export function elementalPKgHaToP2O5LbPerAcre(elementalPKgHa: number): number {
  return (
    validateFluxAmount(elementalPKgHa, 'elemental P amount') /
    P2O5_TO_P /
    POUNDS_PER_ACRE_KG_PER_HECTARE
  );
}

/**
 * Converts elemental soil potassium (kg/ha) onto the catalog K₂O lb/ac basis
 * so a status read can be turned into a `fertilise_field` rate.
 */
export function elementalKKgHaToK2OLbPerAcre(elementalKKgHa: number): number {
  return (
    validateFluxAmount(elementalKKgHa, 'elemental K amount') /
    K2O_TO_K /
    POUNDS_PER_ACRE_KG_PER_HECTARE
  );
}

/** Converts fertilizer or removal expressed as K₂O to elemental potassium. */
export function k2oKgHaToElementalKKgHa(k2oKgHa: number): number {
  return validateFluxAmount(k2oKgHa, 'K₂O amount') * K2O_TO_K;
}

/** Calculates daily mineralization from the active organic-N pool. */
export function dailyNitrogenMineralizationKgHa(input: {
  readonly activeOrganicNitrogenKgHa: number;
  readonly soilTemperatureC: number;
  readonly waterContent: number;
  readonly wiltingPoint: number;
  readonly fieldCapacity: number;
  readonly saturation: number;
  readonly ratePerDay?: number;
}): number {
  const active = validateFluxAmount(
    input.activeOrganicNitrogenKgHa,
    'active organic nitrogen',
  );
  const rate = input.ratePerDay ?? 0.005;
  if (!Number.isFinite(rate) || rate < 0) {
    throw new RangeError('mineralization rate must be finite and non-negative');
  }
  if (
    !Number.isFinite(input.soilTemperatureC) ||
    !Number.isFinite(input.waterContent) ||
    !Number.isFinite(input.wiltingPoint) ||
    !Number.isFinite(input.fieldCapacity) ||
    !Number.isFinite(input.saturation) ||
    input.wiltingPoint < 0 ||
    input.wiltingPoint >= input.fieldCapacity ||
    input.fieldCapacity >= input.saturation ||
    input.waterContent < 0 ||
    input.waterContent > input.saturation
  ) {
    throw new RangeError('mineralization soil conditions are invalid');
  }
  if (active === 0 || input.soilTemperatureC <= 0) return 0;

  const waterFactor =
    input.waterContent < input.wiltingPoint
      ? 0
      : input.waterContent <= input.fieldCapacity
        ? (input.waterContent - input.wiltingPoint) /
          (input.fieldCapacity - input.wiltingPoint)
        : 1 -
          0.5 *
            ((input.waterContent - input.fieldCapacity) /
              (input.saturation - input.fieldCapacity));
  const temperatureFactor = Math.min(
    2.5,
    2 ** ((input.soilTemperatureC - 20) / 10),
  );
  return Math.min(active, active * rate * temperatureFactor * waterFactor);
}

/** Calculates daily denitrification loss from the nitrate-N pool. */
export function dailyDenitrificationLossKgHa(input: {
  readonly nitrateNitrogenKgHa: number;
  readonly soilTemperatureC: number;
  readonly waterFilledPoreSpace: number;
  readonly ratePerDay?: number;
  readonly onsetWfps?: number;
  readonly fullWfps?: number;
}): number {
  const nitrate = validateFluxAmount(
    input.nitrateNitrogenKgHa,
    'nitrate nitrogen',
  );
  const rate = input.ratePerDay ?? 0.04;
  if (!Number.isFinite(rate) || rate < 0) {
    throw new RangeError(
      'denitrification rate must be finite and non-negative',
    );
  }
  if (
    !Number.isFinite(input.soilTemperatureC) ||
    !Number.isFinite(input.waterFilledPoreSpace) ||
    input.waterFilledPoreSpace < 0 ||
    input.waterFilledPoreSpace > 1
  ) {
    throw new RangeError('denitrification soil conditions are invalid');
  }
  const onset = input.onsetWfps ?? 0.6;
  const full = input.fullWfps ?? 1;
  if (
    !Number.isFinite(onset) ||
    !Number.isFinite(full) ||
    full <= onset ||
    onset < 0 ||
    full > 1
  ) {
    throw new RangeError('denitrification WFPS band is invalid');
  }
  if (nitrate === 0 || input.waterFilledPoreSpace <= onset) return 0;
  const anaerobicFactor = Math.min(
    1,
    ((input.waterFilledPoreSpace - onset) / (full - onset)) ** 2,
  );
  const loss =
    rate *
    nitrate *
    Math.exp(0.08 * (input.soilTemperatureC - 15)) *
    anaerobicFactor;
  return Math.min(nitrate, loss);
}

// @lat: [[crops#Crops and soil#Tillage strategy and field plans]]
/** Estimates nitrogen credit from a terminated cover crop. */
export function coverCropNitrogenCredit(
  biomassKgHa: number,
  nitrogenConcentrationPct: number = 3,
): number {
  return Math.round(biomassKgHa * (nitrogenConcentrationPct / 100));
}

/** Residue fate for terminated cover biomass. */
export type ResidueFate = 'returned' | 'removed';

/** Nitrogen credit honoring residue fate: removing rather than returning biomass forfeits the N credit and its weed/organic legacy instead of silently granting it. ADVISORY until a termination caller threads fate; the live settlement path stays `coverCropNitrogenCredit` alone. Do not post both, which would double-count the N credit. */
export function residueFateNitrogenCreditKgHa(
  biomassKgHa: number,
  fate: ResidueFate,
  nitrogenConcentrationPct: number = 3,
): number {
  if (fate === 'removed') return 0;
  return coverCropNitrogenCredit(biomassKgHa, nitrogenConcentrationPct);
}

/**
 * Weed-seedbank multiplier honoring residue fate. Purpose: returned residue
 * suppresses the seedbank while removed residue forfeits the suppression.
 * Owner: soil (pure rule); Sync: mirrors the 0.85 termination suppression
 * factor; `removed` keeps the bank intact (1.0).
 */
export function residueFateWeedSeedbankFactor(fate: ResidueFate): number {
  return fate === 'removed' ? 1 : 0.85;
}

export interface ResidueFateCredit {
  readonly fate: ResidueFate;
  readonly nitrogenCreditKgHa: number;
  readonly weedSeedbankFactor: number;
}

export function residueFateCreditForBiomass(
  biomassKgHa: number,
  fate: ResidueFate,
  nitrogenConcentrationPct: number = 3,
): ResidueFateCredit {
  return {
    fate,
    nitrogenCreditKgHa: residueFateNitrogenCreditKgHa(
      biomassKgHa,
      fate,
      nitrogenConcentrationPct,
    ),
    weedSeedbankFactor: residueFateWeedSeedbankFactor(fate),
  };
}
/** Checks or calculates nutrient mass entering, leaving, and remaining in the soil. */
export function nutrientMassBalance(
  before: SoilState,
  after: SoilState,
  flux: NutrientFlux,
): NutrientMassBalance;
/** Checks or calculates nutrient mass entering, leaving, and remaining in the soil. */
export function nutrientMassBalance(
  before: SoilState,
  after: SoilState,
  appliedN: number,
  uptakeN: number,
  leachedN: number,
): number;
/** Checks or calculates nutrient mass entering, leaving, and remaining in the soil. */
export function nutrientMassBalance(
  before: SoilState,
  after: SoilState,
  fluxOrAppliedN: NutrientFlux | number,
  uptakeN?: number,
  leachedN?: number,
): NutrientMassBalance | number {
  validateNutrientPools(before);
  validateNutrientPools(after);
  if (typeof fluxOrAppliedN === 'number') {
    const applied = validateFluxAmount(fluxOrAppliedN, 'applied nitrogen');
    const uptake = validateFluxAmount(uptakeN, 'nitrogen uptake');
    const leached = validateFluxAmount(leachedN, 'leached nitrogen');
    return (
      before.nitrogenKgHa +
      before.activeOrganicNitrogenKgHa +
      applied -
      uptake -
      leached -
      after.nitrogenKgHa -
      after.activeOrganicNitrogenKgHa
    );
  }

  const flux = fluxOrAppliedN;
  const applied = validateApplication(flux.applied, 'applied');
  const cropUptake = validateApplication(flux.cropUptake, 'crop uptake');
  const losses = validateApplication(flux.losses, 'losses');
  return {
    nitrogenKgHa:
      before.nitrogenKgHa +
      before.activeOrganicNitrogenKgHa +
      applied.nitrogenKgHa -
      cropUptake.nitrogenKgHa -
      losses.nitrogenKgHa -
      after.nitrogenKgHa -
      after.activeOrganicNitrogenKgHa,
    phosphorusKgHa:
      before.phosphorusKgHa +
      applied.phosphorusKgHa -
      cropUptake.phosphorusKgHa -
      losses.phosphorusKgHa -
      after.phosphorusKgHa,
    potassiumKgHa:
      before.potassiumKgHa +
      applied.potassiumKgHa -
      cropUptake.potassiumKgHa -
      losses.potassiumKgHa -
      after.potassiumKgHa,
  };
}

/** Season-to-date total of the N process fluxes reported by soil updates. */
export interface NitrogenProcessLedger {
  readonly mineralizedKgHa: number;
  readonly denitrifiedKgHa: number;
  readonly leachedKgHa: number;
  readonly events: number;
  readonly tickKey?: string;
  /** Total N in the profile when the ledger opened (for residual checks). */
  readonly openingNitrogenKgHa?: number;
}

/** Empty ledger for a field at the start of a season. */
export function emptyNitrogenProcessLedger(
  openingNitrogenKgHa?: number,
): NitrogenProcessLedger {
  return {
    mineralizedKgHa: 0,
    denitrifiedKgHa: 0,
    leachedKgHa: 0,
    events: 0,
    ...(openingNitrogenKgHa === undefined ? {} : { openingNitrogenKgHa }),
  };
}

/** Adds one soil update's process flux to a season ledger. */
export function accumulateNitrogenProcessFlux(
  ledger: NitrogenProcessLedger,
  flux: SoilUpdateResult['nitrogenProcessFlux'],
): NitrogenProcessLedger {
  return {
    mineralizedKgHa: ledger.mineralizedKgHa + flux.mineralizationKgHa,
    denitrifiedKgHa: ledger.denitrifiedKgHa + flux.denitrificationKgHa,
    leachedKgHa: ledger.leachedKgHa + flux.leachingKgHa,
    events: ledger.events + 1,
  };
}

export function postNitrogenProcessFlux(
  ledger: NitrogenProcessLedger | undefined,
  flux: SoilUpdateResult['nitrogenProcessFlux'],
  tickKey: string,
  openingNitrogenKgHa?: number,
): NitrogenProcessLedger {
  if (ledger?.tickKey === tickKey) return ledger;
  const base =
    ledger ??
    emptyNitrogenProcessLedger(
      openingNitrogenKgHa === undefined
        ? undefined
        : Math.round(openingNitrogenKgHa * 1000) / 1000,
    );
  return {
    ...accumulateNitrogenProcessFlux(base, flux),
    tickKey,
  };
}

/**
 * Fails closed when a soil update does not conserve N/P/K within tolerance.
 * Call from the nightly soil write-back so a silent pool drain cannot hide.
 */
export function assertNutrientMassBalance(
  before: SoilState,
  after: SoilState,
  flux: NutrientFlux,
  toleranceKgHa = 1e-6,
): void {
  const residual = nutrientMassBalance(before, after, flux);
  for (const nutrient of NUTRIENT_FIELDS) {
    if (Math.abs(residual[nutrient]) > toleranceKgHa) {
      throw new RangeError(
        `soil ${nutrient} mass balance residual ${residual[nutrient]} exceeds tolerance`,
      );
    }
  }
}

/** Checks soil nutrient pools for valid, non-negative quantities. */
function validateNutrientPools(soil: SoilState): void {
  for (const field of NUTRIENT_FIELDS) {
    if (!Number.isFinite(soil[field]) || soil[field] < 0) {
      throw new RangeError(`soil ${field} must be a finite non-negative value`);
    }
  }
  if (
    !Number.isFinite(soil.activeOrganicNitrogenKgHa) ||
    soil.activeOrganicNitrogenKgHa < 0 ||
    !Number.isFinite(soil.nitrateNitrogenKgHa) ||
    soil.nitrateNitrogenKgHa < 0 ||
    !Number.isFinite(soil.ammoniumNitrogenKgHa) ||
    soil.ammoniumNitrogenKgHa < 0 ||
    Math.abs(
      soil.nitrogenKgHa - soil.nitrateNitrogenKgHa - soil.ammoniumNitrogenKgHa,
    ) > 1e-8 ||
    !Number.isFinite(soil.saturation) ||
    soil.saturation <= soil.fieldCapacityMm / 1000 ||
    soil.saturation > 1 ||
    !Number.isFinite(soil.bulkDensityGcm3) ||
    soil.bulkDensityGcm3 <= 0
  ) {
    throw new RangeError('soil nitrogen or physical pools are invalid');
  }
}

/** Rejects invalid water amounts before soil-water calculations. */
function validateWaterInputs(soil: SoilState, update: SoilUpdate): void {
  validateNutrientPools(soil);
  if (
    !Number.isFinite(soil.waterMm) ||
    !Number.isFinite(soil.fieldCapacityMm) ||
    !Number.isFinite(soil.wiltingPointMm) ||
    !Number.isFinite(soil.temperatureC) ||
    soil.wiltingPointMm < 0 ||
    soil.fieldCapacityMm <= soil.wiltingPointMm ||
    soil.waterMm < soil.wiltingPointMm ||
    soil.waterMm > soil.fieldCapacityMm
  ) {
    throw new RangeError('soil water profile is invalid');
  }
  if (
    !Number.isFinite(update.precipMm) ||
    update.precipMm < 0 ||
    !Number.isFinite(update.et0Mm) ||
    update.et0Mm < 0 ||
    !Number.isFinite(update.airTempC)
  ) {
    throw new RangeError(
      'soil update requires finite temperature and non-negative water inputs',
    );
  }
}

/** Checks that an applied nutrient quantity is valid for the target pool. */
function validateApplication(
  application: NutrientApplication,
  label: string,
): Record<NutrientField, number> {
  const values: Record<NutrientField, number> = {
    nitrogenKgHa: validateFluxAmount(
      application.nitrogenKgHa,
      label,
      'nitrogen',
    ),
    phosphorusKgHa: validateFluxAmount(
      application.phosphorusKgHa,
      label,
      'phosphorus',
    ),
    potassiumKgHa: validateFluxAmount(
      application.potassiumKgHa,
      label,
      'potassium',
    ),
  };
  return values;
}

/** Ensures a nutrient flux is finite and non-negative. */
function validateFluxAmount(
  value: number | undefined,
  label: string,
  nutrient = '',
): number {
  const amount = value ?? 0;
  if (!Number.isFinite(amount) || amount < 0) {
    const name = nutrient.length > 0 ? `${nutrient} ` : '';
    throw new RangeError(`${label} ${name}must be finite and non-negative`);
  }
  return amount;
}

/**
 * Provisional annual erosion loss (kg/ha) from slope, rainfall and cover.
 * Bare, steep ground loses the most; residue and living cover protect it.
 */
export function erosionLossKgHaPerYear(input: {
  readonly slopePct: number;
  readonly annualRainMm: number;
  readonly coverPct: number;
  readonly residueKgHa: number;
}): number {
  const slope = Math.max(0, Math.min(30, input.slopePct));
  const rain = Math.max(0, input.annualRainMm);
  const cover = Math.max(0, Math.min(1, input.coverPct));
  const residue = Math.max(0, Math.min(1, input.residueKgHa / 4000));
  const slopeFactor = 0.2 + slope * 0.12;
  const rainFactor = rain / 800;
  const protection = Math.max(0.05, 1 - 0.7 * cover - 0.25 * residue);
  return Math.round(2_000 * slopeFactor * rainFactor * protection * 10) / 10;
}

/** Event-step growth per day for an escaped (planted, un-weeded) stand. */
export const WEED_SEEDBANK_ESCAPE_GROWTH_PER_DAY = 0.06;
/** Event-step growth per day for bare or recently weeded ground. */
export const WEED_SEEDBANK_BASELINE_GROWTH_PER_DAY = 0.01;
/** Seedbank removed by one completed control pass. */
export const WEED_SEEDBANK_CONTROL_PER_PASS = 0.18;
/** Cover-crop suppression per day. */
export const WEED_SEEDBANK_COVER_SUPPRESSION_PER_DAY = 0.05;
/** Crop-year length a projection season stands for. */
export const WEED_SEEDBANK_SEASON_DAYS = 365;

/** Advances weed seedbank pressure 0..1 from escapes and control. */
export function advanceWeedSeedbank(input: {
  readonly current: number;
  readonly escaped: boolean;
  readonly controlled: boolean;
  readonly coverCrop: boolean;
  /** Number of days this call represents; growth scales with elapsed days. */
  readonly days?: number;
}): number {
  const days = input.days ?? 1;
  if (!Number.isFinite(days) || days < 0) {
    throw new RangeError('seedbank days must be finite and non-negative');
  }
  const current = Math.max(0, Math.min(1, input.current));
  const growth =
    (input.escaped
      ? WEED_SEEDBANK_ESCAPE_GROWTH_PER_DAY
      : WEED_SEEDBANK_BASELINE_GROWTH_PER_DAY) * days;
  const control = input.controlled ? WEED_SEEDBANK_CONTROL_PER_PASS : 0;
  const cover = input.coverCrop
    ? WEED_SEEDBANK_COVER_SUPPRESSION_PER_DAY * days
    : 0;
  return Math.max(0, Math.min(1, current + growth - control - cover));
}

/**
 * Published basis for one advisory seedbank projection. Purpose: the
 * projection replays a small number of event-steps per season (one live day
 * each), never the full 365-day tick run, so the assumed escape and control
 * counts must travel with the forecast. Owner: engine/soil.
 * Sync: `projectWeedSeedbank` reads the same event-step constants.
 */
export function weedSeedbankProjectionBasis(input: {
  readonly seasons: number;
  readonly escapesPerSeason?: number;
  readonly controlsPerSeason?: number;
  readonly coverCrop?: boolean;
}) {
  const escapesPerSeason = input.escapesPerSeason ?? 1;
  const controlsPerSeason = input.controlsPerSeason ?? 1;
  return {
    label:
      controlsPerSeason === 0
        ? 'uncontrolled growth forecast: assumes no weed-control pass and one escape day per season; ignores the other 364 baseline days'
        : `growth forecast: assumes ${escapesPerSeason} escape day(s) and ${controlsPerSeason} control pass(es) per season; ignores the other ${Math.max(0, WEED_SEEDBANK_SEASON_DAYS - escapesPerSeason - controlsPerSeason)} baseline days`,
    seasons: input.seasons,
    escapesPerSeason,
    controlsPerSeason,
    coverCrop: input.coverCrop ?? false,
    seasonDays: WEED_SEEDBANK_SEASON_DAYS,
    modelledDaysPerSeason: escapesPerSeason + controlsPerSeason,
    escapeGrowthPerDay: WEED_SEEDBANK_ESCAPE_GROWTH_PER_DAY,
    baselineGrowthPerDay: WEED_SEEDBANK_BASELINE_GROWTH_PER_DAY,
    controlPerPass: WEED_SEEDBANK_CONTROL_PER_PASS,
    settlementInput: false as const,
  };
}

/**
 * Multi-season weed-seedbank projection (M5-08): applies the nightly tick
 * helper per escape/control event each season so resistance/rotation pressure
 * compounds across years. Returns end-of-season seedbank after each season.
 */
export function projectWeedSeedbank(input: {
  readonly initial?: number;
  readonly seasons: number;
  readonly escapesPerSeason?: number;
  readonly controlsPerSeason?: number;
  readonly coverCrop?: boolean;
}): readonly number[] {
  if (!Number.isSafeInteger(input.seasons) || input.seasons < 0) {
    throw new RangeError('seasons must be a non-negative safe integer');
  }
  for (const [label, value] of [
    ['escapes per season', input.escapesPerSeason ?? 0],
    ['controls per season', input.controlsPerSeason ?? 0],
  ] as const) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError(`${label} must be a non-negative safe integer`);
    }
  }
  let current = Math.max(0, Math.min(1, input.initial ?? 0.15));
  const trajectory: number[] = [];
  for (let season = 0; season < input.seasons; season += 1) {
    for (
      let escapeEvent = 0;
      escapeEvent < (input.escapesPerSeason ?? 1);
      escapeEvent += 1
    ) {
      current = advanceWeedSeedbank({
        current,
        escaped: true,
        controlled: false,
        coverCrop: input.coverCrop ?? false,
      });
    }
    for (
      let controlPass = 0;
      controlPass < (input.controlsPerSeason ?? 1);
      controlPass += 1
    ) {
      current = advanceWeedSeedbank({
        current,
        escaped: false,
        controlled: true,
        coverCrop: input.coverCrop ?? false,
      });
    }
    trajectory.push(Math.round(current * 10_000) / 10_000);
  }
  return trajectory;
}

/** Nightly herbicide-carryover decay; higher organic matter clears faster. */
export function decayHerbicideCarryover(
  current: number,
  organicMatterPct: number,
  days = 1,
): number {
  if (!Number.isFinite(current) || current < 0) {
    throw new RangeError('carryover must be finite and non-negative');
  }
  if (!Number.isFinite(organicMatterPct) || organicMatterPct < 0) {
    throw new RangeError('organic matter must be finite and non-negative');
  }
  if (!Number.isFinite(days) || days < 0) {
    throw new RangeError('days must be finite and non-negative');
  }
  const daily = Math.min(0.5, 0.02 + organicMatterPct * 0.006);
  return Math.max(0, Math.min(1, current * (1 - daily) ** days));
}

/** Carryover band word published beside the residue value. */
export function herbicideCarryoverBand(
  carryover: number,
): 'clear' | 'low' | 'caution' | 'restricted' {
  return carryover < 0.1
    ? 'clear'
    : carryover < 0.4
      ? 'low'
      : carryover < 0.7
        ? 'caution'
        : 'restricted';
}

/**
 * Whole days for the residue to decay to the clear band (below 0.1) under the
 * field's own organic-matter decay curve. Shared by observation and the
 * plant-back gate so both publish the same horizon.
 */
export function herbicideDaysToSafe(
  carryover: number,
  organicMatterPct: number,
  threshold = 0.1,
): number {
  let days = 0;
  let remaining = Math.max(0, carryover);
  while (remaining >= threshold && days < 3650) {
    remaining = decayHerbicideCarryover(remaining, organicMatterPct, 1);
    days += 1;
  }
  return days;
}

/** Phosphorus stratification 0..1 under surface application/no-till vs tillage. */
export function updatePhosphorusStratification(input: {
  readonly current: number;
  readonly surfaceApplied: boolean;
  readonly tillage: boolean;
}): number {
  const current = Math.max(0, Math.min(1, input.current));
  const surface = input.surfaceApplied ? 0.02 : 0;
  const mixed = input.tillage ? 0.15 : 0;
  return Math.max(0, Math.min(1, current + surface - mixed));
}

/** Soil-test P above this pool is agronomically excessive and can run off. */
export const PHOSPHORUS_RUNOFF_THRESHOLD_KGHA = 12;
/** Soil-test K above this pool is agronomically excessive and can run off. */
export const POTASSIUM_RUNOFF_THRESHOLD_KGHA = 90;

/** Settlement runoff depth for one quarter-day event, shared by reads and settlement. */
export function runoffDepthForEvent(input: {
  readonly precipMm: number;
  readonly runoffMm?: number;
  readonly drought?: boolean;
}): number {
  const quarter = input.drought === true ? 0 : Math.max(0, input.precipMm) / 4;
  return Math.max(quarter, Math.max(0, input.runoffMm ?? 0));
}

export function slopePctForField(field: {
  readonly soilClass: string;
}): number {
  return field.soilClass.startsWith('C')
    ? 6
    : field.soilClass.startsWith('B')
      ? 3
      : 1;
}

export function coverFractionForField(field: {
  readonly cropStand?: unknown;
  readonly residueKgHa?: number;
}): number {
  return (
    (field.cropStand === undefined ? 0.05 : 0.6) +
    Math.min(0.2, (field.residueKgHa ?? 0) / 20000)
  );
}

// @lat: [[land-water#Land, leases, and water#Drainage]]
export function runoffForField(input: {
  readonly field: {
    readonly soilClass: string;
    readonly cropStand?: unknown;
    readonly residueKgHa?: number;
    readonly soil: SoilState;
  };
  readonly precipMm: number;
  readonly runoffMm?: number;
  readonly residueKgHa?: number;
  readonly phosphorusKgHa?: number;
  readonly potassiumKgHa?: number;
}): { readonly phosphorusKgHa: number; readonly potassiumKgHa: number } {
  return phosphorusPotassiumRunoffKgHa({
    phosphorusKgHa: input.phosphorusKgHa ?? input.field.soil.phosphorusKgHa,
    potassiumKgHa: input.potassiumKgHa ?? input.field.soil.potassiumKgHa,
    precipMm: input.precipMm,
    ...(input.runoffMm === undefined ? {} : { runoffMm: input.runoffMm }),
    slopePct: slopePctForField(input.field),
    coverPct:
      input.residueKgHa === undefined
        ? coverFractionForField(input.field)
        : coverFractionForField({
            ...input.field,
            residueKgHa: input.residueKgHa,
          }),
  });
}

/**
 * Phosphorus/potassium runoff from the dissolved-and-attached excess above an
 * agronomic soil-test band. Thresholds are in the reachable kg/ha range of
 * default and fertilized pools; a high-P field loses material on a heavy rain
 * while a low-test field keeps the historical zero.
 */
export function phosphorusPotassiumRunoffKgHa(input: {
  readonly phosphorusKgHa: number;
  readonly potassiumKgHa: number;
  readonly precipMm: number;
  readonly slopePct: number;
  readonly coverPct: number;
  /** Actual surface runoff depth; falls back to precipitation if omitted. */
  readonly runoffMm?: number;
}): { readonly phosphorusKgHa: number; readonly potassiumKgHa: number } {
  const phosphorus = validateFluxAmount(
    input.phosphorusKgHa,
    'soil phosphorus',
  );
  const potassium = validateFluxAmount(input.potassiumKgHa, 'soil potassium');
  const transportDepth = Math.max(
    0,
    input.runoffMm ?? Math.max(0, input.precipMm),
  );
  const transport =
    Math.min(1, transportDepth / 25) *
    (0.3 + Math.max(0, Math.min(30, input.slopePct)) * 0.1) *
    Math.max(0.1, 1 - Math.max(0, Math.min(1, input.coverPct)));
  const phosphorusLoss = Math.min(
    phosphorus * 0.08,
    Math.max(0, phosphorus - PHOSPHORUS_RUNOFF_THRESHOLD_KGHA) *
      0.02 *
      transport,
  );
  const potassiumLoss = Math.min(
    potassium * 0.08,
    Math.max(0, potassium - POTASSIUM_RUNOFF_THRESHOLD_KGHA) * 0.02 * transport,
  );
  return {
    phosphorusKgHa: Math.round(phosphorusLoss * 1000) / 1000,
    potassiumKgHa: Math.round(potassiumLoss * 1000) / 1000,
  };
}

/** Structured topsoil/N/OM loss from an erosion event. */
export interface ErosionSoilDebit {
  readonly soil: SoilState;
  readonly soilLostKgHa: number;
  readonly organicMatterLostPct: number;
  readonly losses: NutrientApplication;
}

/**
 * Turns an annual erosion-rate snapshot into a real one-tick topsoil debit:
 * the eroded mass carries an enriched share of surface P/K, mineral N and
 * organic matter out of the field, so conservation changes fertility rather
 * than only a yield multiplier. Losses are pool-capped and bounded.
 */
export function applyErosionSoilDebit(
  soil: SoilState,
  erosionLossKgHa: number,
  surfaceEnrichment = 2,
  lossFractionOverride?: number,
): ErosionSoilDebit {
  if (!Number.isFinite(erosionLossKgHa) || erosionLossKgHa < 0) {
    throw new RangeError('erosion loss must be finite and non-negative');
  }
  if (!Number.isFinite(surfaceEnrichment) || surfaceEnrichment < 1) {
    throw new RangeError('surface enrichment must be at least 1');
  }
  if (
    lossFractionOverride !== undefined &&
    (!Number.isFinite(lossFractionOverride) || lossFractionOverride < 0)
  ) {
    throw new RangeError(
      'erosion loss fraction must be finite and non-negative',
    );
  }
  const lossFraction = Math.min(
    0.2,
    lossFractionOverride ?? erosionLossKgHa / 20_000,
  );
  const organicMatterLostPct = Math.min(
    soil.organicMatterPct,
    soil.organicMatterPct * lossFraction * 1.5,
  );
  const losses: NutrientApplication = {
    nitrogenKgHa: Math.min(
      soil.nitrateNitrogenKgHa,
      soil.nitrateNitrogenKgHa * lossFraction * surfaceEnrichment,
    ),
    phosphorusKgHa: Math.min(
      soil.phosphorusKgHa,
      soil.phosphorusKgHa * lossFraction * surfaceEnrichment,
    ),
    potassiumKgHa: Math.min(
      soil.potassiumKgHa,
      soil.potassiumKgHa * lossFraction * surfaceEnrichment,
    ),
  };
  const eroded = applyNutrientFlux(soil, {
    applied: {},
    cropUptake: {},
    losses,
  });
  const debit: ErosionSoilDebit = {
    soil: {
      ...withOrganicMatter(eroded, -organicMatterLostPct),
      activeOrganicNitrogenKgHa: Math.max(
        0,
        eroded.activeOrganicNitrogenKgHa * (1 - lossFraction),
      ),
    },
    soilLostKgHa: erosionLossKgHa,
    organicMatterLostPct,
    losses,
  };
  return debit;
}

/**
 * Acidifying-N pH response (provisional band). Sized so repeated acidifying
 * applications within one season can move a neutral opening toward the pH
 * sufficiency limb, making lime a real one-year lever.
 */
export function acidificationPhDelta(rateLbNPerAcre: number): number {
  if (!Number.isFinite(rateLbNPerAcre) || rateLbNPerAcre < 0) {
    throw new RangeError('nitrogen rate must be finite and non-negative');
  }
  return Math.min(0.5, rateLbNPerAcre * 0.0015);
}

/** Active-organic-N estimate derived from an organic-matter percentage. */
export function activeOrganicNitrogenFromOrganicMatterPct(
  organicMatterPct: number,
  texture: SoilTexture,
): number {
  if (!Number.isFinite(organicMatterPct) || organicMatterPct < 0) {
    throw new RangeError('organic matter must be finite and non-negative');
  }
  const baseline = SOIL_NITROGEN_BASELINES[texture].activeOrganicNitrogenKgHa;
  return Math.round(baseline * (organicMatterPct / 3));
}

/**
 * Field-level yield multiplier from management-zone potential. Zones weight by
 * their own acres; a missing/zero area falls back to the field average (1).
 */
export function managementZoneYieldFactor(
  zones:
    | readonly {
        readonly acres: number;
        readonly yieldPotentialPct?: number;
      }[]
    | undefined,
): number {
  if (zones === undefined || zones.length === 0) return 1;
  let weighted = 0;
  let totalAcres = 0;
  for (const zone of zones) {
    if (!Number.isFinite(zone.acres) || zone.acres <= 0) continue;
    weighted +=
      (Math.max(0, Math.min(200, zone.yieldPotentialPct ?? 100)) / 100) *
      zone.acres;
    totalAcres += zone.acres;
  }
  return totalAcres <= 0 ? 1 : weighted / totalAcres;
}

export type { LimeStaleness, LimeStalenessInput } from './soil-grading.ts';
export {
  compactionUplift,
  isStoneSensitiveCrop,
  LIME_STALE_SEASONS,
  limeStaleStatus,
  SMALL_GRAIN_STONE_SENSITIVE_CROPS,
  SOIL_CLASS_YIELD_MULT,
  STONE_SENSITIVE_CROPS,
  soilClassYieldMultiplier,
  soilClassYieldTableProvenance,
  stoneBruiseDockagePct,
  stoneDamageProbability,
  stoneDockageSensitivityForCrop,
} from './soil-grading.ts';
export type {
  ManagementZone,
  PrescriptionNutrient,
  SoilSample,
  VariableRateApplication,
  VariableRateController,
  VariableRatePrescription,
} from './soil-variable-rate.ts';
export {
  applyVariableRatePrescription,
  buildManagementZones,
  limeRecommendationTonsPerAcre,
  phosphorusRecommendationKgHa,
  potassiumRecommendationKgHa,
  prescriptionRatePerAcre,
  variableRatePrescription,
} from './soil-variable-rate.ts';
