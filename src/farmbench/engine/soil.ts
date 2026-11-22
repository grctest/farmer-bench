/** Models soil water, nutrients, trafficability, and daily soil-state changes.
 *
 * Soil-layer decision (chunk 21): nitrate is a single 0–15 cm pool
 * (`nitrateNitrogenKgHa`); Darcy multi-layer transport is a future chunk, not
 * this one. Leaching, denitrification and uptake all draw on the one pool.
 */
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
}

/** User-supplied baseline profiles; nitrate and ammonium ranges remain explicit. */
export const SOIL_NITROGEN_BASELINES = {
  sand: {
    bulkDensityGcm3: 1.55,
    saturation: 0.415,
    activeOrganicNitrogenKgHa: 1200,
    nitrateNitrogenKgHa: { min: 10, max: 25 },
    ammoniumNitrogenKgHa: { min: 5, max: 15 },
  },
  sandy_loam: {
    bulkDensityGcm3: 1.45,
    saturation: 0.435,
    activeOrganicNitrogenKgHa: 1800,
    nitrateNitrogenKgHa: { min: 15, max: 35 },
    ammoniumNitrogenKgHa: { min: 8, max: 20 },
  },
  loam: {
    bulkDensityGcm3: 1.35,
    saturation: 0.463,
    activeOrganicNitrogenKgHa: 2500,
    nitrateNitrogenKgHa: { min: 20, max: 50 },
    ammoniumNitrogenKgHa: { min: 10, max: 25 },
  },
  silt_loam: {
    bulkDensityGcm3: 1.3,
    saturation: 0.485,
    activeOrganicNitrogenKgHa: 3200,
    nitrateNitrogenKgHa: { min: 25, max: 60 },
    ammoniumNitrogenKgHa: { min: 15, max: 30 },
  },
  clay_loam: {
    bulkDensityGcm3: 1.32,
    saturation: 0.471,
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
  sand: 120,
  sandy_loam: 120,
  loam: 200,
  silt_loam: 200,
  clay_loam: 260,
  clay: 260,
};

const WILTING: Record<SoilTexture, number> = {
  sand: 40,
  sandy_loam: 40,
  loam: 80,
  silt_loam: 80,
  clay_loam: 110,
  clay: 110,
};

const INITIAL_NUTRIENTS: Record<
  SoilTexture,
  { p: number; k: number; ph: number }
> = {
  sand: { p: 10, k: 90, ph: 6.4 },
  sandy_loam: { p: 10, k: 90, ph: 6.4 },
  loam: { p: 18, k: 130, ph: 6.5 },
  silt_loam: { p: 18, k: 130, ph: 6.5 },
  clay_loam: { p: 20, k: 150, ph: 6.6 },
  clay: { p: 20, k: 150, ph: 6.6 },
};

// @lat: [[crops#Crops and soil#Soil]]
/** Creates a soil profile for a given texture. */
export function createSoil(texture: SoilTexture): SoilState {
  const fieldCapacityMm = CAPACITY[texture];
  const wiltingPointMm = WILTING[texture];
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

/** Estimates infiltration capacity for a texture and organic matter level. */
export function infiltrationCapacityMm(
  texture: SoilTexture,
  organicMatterPct = 3,
): number {
  return hydraulicConductivityMmPerHour(texture, organicMatterPct) * 2;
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

/** Returns the organic-matter water-retention bonus for a texture. */
export function organicMatterWaterRetentionBonusMm(
  texture: SoilTexture,
  organicMatterPct: number,
): number {
  if (!Number.isFinite(organicMatterPct) || organicMatterPct < 0) {
    throw new RangeError('organic matter must be finite and non-negative');
  }
  return Math.round(
    fieldCapacityMmForTexture(texture) * (organicMatterPct / 100) * 0.1,
  );
}

/** Reports a compaction factor from bulk density. */
export function compactionFactor(bulkDensityGcm3: number): number {
  if (!Number.isFinite(bulkDensityGcm3) || bulkDensityGcm3 <= 0) {
    throw new RangeError('bulk density must be finite and positive');
  }
  return Math.max(0, Math.min(1, 1.6 / bulkDensityGcm3));
}

/** Returns a trafficability reason for the current soil state. */
export function soilTrafficabilityReason(soil: SoilState): string {
  if (soil.waterMm >= soil.fieldCapacityMm * 0.95) return 'saturated';
  if (soil.temperatureC <= 0) return 'frozen';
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

/** Advances soil water and temperature by one day and reports nutrient losses. */
export function updateSoilWithFlux(
  soil: SoilState,
  update: SoilUpdate,
): SoilUpdateResult {
  validateWaterInputs(soil, update);
  const infiltrated = Math.min(update.precipMm, 50);
  const runoff = update.precipMm - infiltrated;
  const retention = Math.max(
    0,
    Math.min(0.9, update.drainageRetentionFactor ?? 0),
  );
  const drainage =
    Math.max(0, soil.waterMm + infiltrated - soil.fieldCapacityMm) *
    (1 - retention);
  const waterAfterDrain = soil.waterMm + infiltrated - drainage;
  const et = Math.min(waterAfterDrain - soil.wiltingPointMm, update.et0Mm);
  const evapotranspiration = Math.max(0, et);
  const waterMm = Math.max(
    soil.wiltingPointMm,
    waterAfterDrain - evapotranspiration,
  );
  const temperatureC =
    soil.temperatureC + (update.airTempC - soil.temperatureC) * 0.3;
  if (!Number.isFinite(temperatureC)) {
    throw new RangeError('updated soil temperature must be finite');
  }
  const waterFlux: SoilWaterFlux = {
    precipitationMm: update.precipMm,
    infiltrationMm: infiltrated,
    runoffMm: runoff,
    drainageMm: drainage,
    evapotranspirationMm: evapotranspiration,
  };
  const leachingFactor = Math.min(0.15, drainage / 50);
  const mineralizationKgHa = dailyNitrogenMineralizationKgHa({
    activeOrganicNitrogenKgHa: soil.activeOrganicNitrogenKgHa,
    soilTemperatureC: temperatureC,
    waterContent: waterMm / 1000,
    wiltingPoint: soil.wiltingPointMm / 1000,
    fieldCapacity: soil.fieldCapacityMm / 1000,
    saturation: soil.saturation,
  });
  const transientWaterContent = Math.min(
    soil.saturation,
    (soil.waterMm + infiltrated) / 1000,
  );
  const denitrificationKgHa = dailyDenitrificationLossKgHa({
    nitrateNitrogenKgHa: soil.nitrateNitrogenKgHa,
    soilTemperatureC: temperatureC,
    waterFilledPoreSpace: transientWaterContent / soil.saturation,
  });
  const leachableNitrateKgHa = Math.max(
    0,
    soil.nitrateNitrogenKgHa - denitrificationKgHa,
  );
  const leachingKgHa = leachableNitrateKgHa * leachingFactor;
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
  const updatedSoil: SoilState = {
    ...soilAfterLosses,
    activeOrganicNitrogenKgHa:
      soil.activeOrganicNitrogenKgHa - mineralizationKgHa,
    ammoniumNitrogenKgHa:
      soilAfterLosses.ammoniumNitrogenKgHa + mineralizationKgHa,
    nitrogenKgHa: soilAfterLosses.nitrogenKgHa + mineralizationKgHa,
  };
  return {
    soil: updatedSoil,
    waterFlux,
    nutrientFlux,
    nitrogenProcessFlux: {
      mineralizationKgHa,
      denitrificationKgHa,
      leachingKgHa,
    },
  };
}

/** Advances soil water and temperature by one day. */
export function updateSoil(soil: SoilState, update: SoilUpdate): SoilState {
  return updateSoilWithFlux(soil, update).soil;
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

/** Returns whether the field is trafficable (not too wet/frozen). */
export function isTrafficable(soil: SoilState): boolean {
  if (soil.temperatureC < 2) {
    return false;
  }
  const fraction =
    (soil.waterMm - soil.wiltingPointMm) /
    (soil.fieldCapacityMm - soil.wiltingPointMm);
  return fraction < 0.95;
}

// @lat: [[crops#Crops and soil#Nutrients and fertilizer]]
/** Applies a nutrient application to the soil. */
export function applyNutrients(
  soil: SoilState,
  application: NutrientApplication,
): SoilState {
  return applyNutrientFlux(soil, {
    applied: application,
    cropUptake: {},
    losses: {},
  });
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
  return {
    ...soil,
    organicMatterPct: Math.min(
      8,
      Math.max(0, soil.organicMatterPct + deltaPct),
    ),
  };
}

/**
 * Applies agricultural lime (t/acre): pH moves partway toward neutral 6.8.
 * Provisional rate response; acidifying nitrogen is applied separately.
 */
export function applyLime(soil: SoilState, tonsPerAcre: number): SoilState {
  if (!Number.isFinite(tonsPerAcre) || tonsPerAcre <= 0) {
    throw new RangeError('lime rate must be finite and positive');
  }
  const shift = Math.min(1, tonsPerAcre / 2) * 0.3;
  return {
    ...soil,
    ph: Math.min(8.5, soil.ph + (6.8 - soil.ph) * shift),
  };
}

/**
 * Yield factor from soil pH: 1 inside [6.0, 7.0], falling to 0.7 at pH 5.0
 * or 8.0 (provisional linear limbs). Neutral soils are unaffected.
 */
export function phQualityFactor(ph: number): number {
  if (!Number.isFinite(ph)) {
    throw new RangeError('soil pH must be finite');
  }
  if (ph >= 6 && ph <= 7) return 1;
  if (ph < 6) return Math.max(0.7, 1 - ((6 - ph) / 1) * 0.3);
  return Math.max(0.7, 1 - ((ph - 7) / 1) * 0.3);
}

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
  const ammoniumRemoved = nitrogenRemoved - nitrateRemoved;

  return {
    ...soil,
    ...updated,
    nitrateNitrogenKgHa: nitrateAvailable - nitrateRemoved,
    ammoniumNitrogenKgHa: soil.ammoniumNitrogenKgHa - ammoniumRemoved,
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
  if (nitrate === 0 || input.waterFilledPoreSpace <= 0.6) return 0;
  const anaerobicFactor = ((input.waterFilledPoreSpace - 0.6) / 0.4) ** 2;
  const loss =
    rate *
    nitrate *
    Math.exp(0.08 * (input.soilTemperatureC - 15)) *
    anaerobicFactor;
  return Math.min(nitrate, loss);
}

/** Estimates nitrogen credit from a terminated cover crop. */
export function coverCropNitrogenCredit(
  biomassKgHa: number,
  nitrogenConcentrationPct: number = 3,
): number {
  return Math.round(biomassKgHa * (nitrogenConcentrationPct / 100));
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

/** Advances weed seedbank pressure 0..1 from escapes and control. */
export function advanceWeedSeedbank(input: {
  readonly current: number;
  readonly escaped: boolean;
  readonly controlled: boolean;
  readonly coverCrop: boolean;
}): number {
  const current = Math.max(0, Math.min(1, input.current));
  const growth = input.escaped ? 0.06 : 0.01;
  const control = input.controlled ? 0.18 : 0;
  const cover = input.coverCrop ? 0.05 : 0;
  return Math.max(0, Math.min(1, current + growth - control - cover));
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

/**
 * Phosphorus/potassium runoff and erosion loss above agronomic sufficiency.
 * Only high soil-test pools lose material; cover and gentle slopes protect.
 */
export function phosphorusPotassiumRunoffKgHa(input: {
  readonly phosphorusKgHa: number;
  readonly potassiumKgHa: number;
  readonly precipMm: number;
  readonly slopePct: number;
  readonly coverPct: number;
}): { readonly phosphorusKgHa: number; readonly potassiumKgHa: number } {
  const phosphorus = validateFluxAmount(
    input.phosphorusKgHa,
    'soil phosphorus',
  );
  const potassium = validateFluxAmount(input.potassiumKgHa, 'soil potassium');
  const rain = Math.max(0, input.precipMm);
  const transport =
    Math.min(1, rain / 40) *
    (0.3 + Math.max(0, Math.min(30, input.slopePct)) * 0.1) *
    Math.max(0.1, 1 - Math.max(0, Math.min(1, input.coverPct)));
  const phosphorusLoss = Math.min(
    phosphorus * 0.05,
    Math.max(0, phosphorus - 120) * 0.01 * transport,
  );
  const potassiumLoss = Math.min(
    potassium * 0.05,
    Math.max(0, potassium - 500) * 0.01 * transport,
  );
  return {
    phosphorusKgHa: Math.round(phosphorusLoss * 1000) / 1000,
    potassiumKgHa: Math.round(potassiumLoss * 1000) / 1000,
  };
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
  LIME_STALE_SEASONS,
  limeStaleStatus,
  SOIL_CLASS_YIELD_MULT,
  STONE_SENSITIVE_CROPS,
  soilClassYieldMultiplier,
  soilClassYieldTableProvenance,
  stoneBruiseDockagePct,
  stoneDamageProbability,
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
