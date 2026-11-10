/** Models soil water, nutrients, trafficability, and daily soil-state changes. */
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

export const SOIL_TEXTURES = [
  'sand',
  'sandy_loam',
  'loam',
  'silt_loam',
  'clay_loam',
  'clay',
] as const;

export type SoilTexture = (typeof SOIL_TEXTURES)[number];

export interface SoilUpdate {
  readonly precipMm: number;
  readonly et0Mm: number;
  readonly airTempC: number;
}

export interface NutrientApplication {
  readonly nitrogenKgHa?: number;
  readonly phosphorusKgHa?: number;
  readonly potassiumKgHa?: number;
}

export interface NutrientFlux {
  readonly applied: NutrientApplication;
  readonly cropUptake: NutrientApplication;
  readonly losses: NutrientApplication;
}

export interface NutrientMassBalance {
  readonly nitrogenKgHa: number;
  readonly phosphorusKgHa: number;
  readonly potassiumKgHa: number;
}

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

export const fieldCapacityForTexture = fieldCapacityMmForTexture;
export const wiltingPointForTexture = wiltingPointMmForTexture;
export const hydraulicConductivity = hydraulicConductivityMmPerHour;
export const infiltrationCapacity = infiltrationCapacityMm;
export const drainageRate = drainageRateMmPerHour;
export const organicMatterWaterRetentionBonus =
  organicMatterWaterRetentionBonusMm;
export const trafficabilityReason = soilTrafficabilityReason;

/** Advances soil water and temperature by one day and reports nutrient losses. */
export function updateSoilWithFlux(
  soil: SoilState,
  update: SoilUpdate,
): SoilUpdateResult {
  validateWaterInputs(soil, update);
  const infiltrated = Math.min(update.precipMm, 50);
  const runoff = update.precipMm - infiltrated;
  const drainage = Math.max(
    0,
    soil.waterMm + infiltrated - soil.fieldCapacityMm,
  );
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
    if (!Number.isFinite(available) || removed > available) {
      throw new RangeError(
        `nutrient ${field} flux exceeds available soil pool`,
      );
    }
    updated[field] = available - removed;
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

/** Weighted prescription rate per acre for one product across zones. */
export function prescriptionRatePerAcre(input: {
  readonly prescriptions:
    | readonly {
        readonly productId: string;
        readonly ratePerAcre: number;
        readonly zoneId: string;
        readonly status: string;
      }[]
    | undefined;
  readonly zones:
    | readonly { readonly id: string; readonly acres: number }[]
    | undefined;
  readonly productId: string;
}): number | null {
  const lines = (input.prescriptions ?? []).filter(
    (line) => line.productId === input.productId && line.status !== 'failed',
  );
  if (lines.length === 0) return null;
  const zones = input.zones ?? [];
  if (zones.length === 0) {
    return (
      lines.reduce((sum, line) => sum + line.ratePerAcre, 0) / lines.length
    );
  }
  let weighted = 0;
  let acres = 0;
  for (const zone of zones) {
    const line = lines.find((candidate) => candidate.zoneId === zone.id);
    if (line === undefined) continue;
    weighted += line.ratePerAcre * zone.acres;
    acres += zone.acres;
  }
  return acres <= 0 ? null : weighted / acres;
}

/** One geo-referenced soil sample used to build management zones. */
export interface SoilSample {
  readonly id?: string;
  readonly phosphorusKgHa: number;
  readonly potassiumKgHa: number;
  readonly ph: number;
  readonly organicMatterPct?: number;
  readonly xM?: number;
  readonly yM?: number;
}

/** A contiguous management zone with averaged soil-test values. */
export interface ManagementZone {
  readonly id: string;
  readonly acres: number;
  readonly sampleCount: number;
  readonly phosphorusKgHa: number;
  readonly potassiumKgHa: number;
  readonly ph: number;
  readonly organicMatterPct: number;
}

/**
 * Builds 1..maxZones management zones by sorting samples on phosphorus and
 * splitting them into equal-acre quantile groups. Zones are deterministic for
 * a given sample set, so prescriptions replay exactly.
 */
export function buildManagementZones(input: {
  readonly acres: number;
  readonly samples: readonly SoilSample[];
  readonly maxZones?: number;
}): readonly ManagementZone[] {
  if (!Number.isFinite(input.acres) || input.acres <= 0) {
    throw new RangeError('zone acres must be finite and positive');
  }
  if (input.samples.length === 0) {
    throw new RangeError('at least one soil sample is required');
  }
  for (const sample of input.samples) {
    for (const [label, value] of [
      ['phosphorus', sample.phosphorusKgHa],
      ['potassium', sample.potassiumKgHa],
      ['pH', sample.ph],
      ['organic matter', sample.organicMatterPct ?? 3],
    ] as const) {
      if (!Number.isFinite(value) || value < 0) {
        throw new RangeError(`sample ${label} must be finite and non-negative`);
      }
    }
  }
  const requested = Math.max(1, Math.min(6, input.maxZones ?? 3));
  const zoneCount = Math.max(1, Math.min(requested, input.samples.length));
  const sorted = [...input.samples].sort(
    (left, right) =>
      left.phosphorusKgHa - right.phosphorusKgHa ||
      left.potassiumKgHa - right.potassiumKgHa ||
      (left.id ?? '').localeCompare(right.id ?? ''),
  );
  const zones: ManagementZone[] = [];
  for (let zoneIndex = 0; zoneIndex < zoneCount; zoneIndex += 1) {
    const start = Math.floor((zoneIndex * sorted.length) / zoneCount);
    const end = Math.floor(((zoneIndex + 1) * sorted.length) / zoneCount);
    const group = sorted.slice(start, Math.max(start + 1, end));
    const mean = (pick: (sample: SoilSample) => number) =>
      group.reduce((sum, sample) => sum + pick(sample), 0) / group.length;
    zones.push({
      id: `Z${zoneIndex + 1}`,
      acres: Math.round((input.acres / zoneCount) * 1000) / 1000,
      sampleCount: group.length,
      phosphorusKgHa:
        Math.round(mean((sample) => sample.phosphorusKgHa) * 100) / 100,
      potassiumKgHa:
        Math.round(mean((sample) => sample.potassiumKgHa) * 100) / 100,
      ph: Math.round(mean((sample) => sample.ph) * 100) / 100,
      organicMatterPct:
        Math.round(mean((sample) => sample.organicMatterPct ?? 3) * 100) / 100,
    });
  }
  return zones;
}

export type PrescriptionNutrient = 'nitrogen' | 'phosphorus' | 'potassium';
/** Build-to-sufficiency P rate (kg P2O5-equivalent elemental P) by soil test. */
export function phosphorusRecommendationKgHa(soilTestKgHa: number): number {
  if (!Number.isFinite(soilTestKgHa) || soilTestKgHa < 0) {
    throw new RangeError('soil phosphorus must be finite and non-negative');
  }
  if (soilTestKgHa < 12) return 45;
  if (soilTestKgHa < 20) return 28;
  if (soilTestKgHa < 30) return 14;
  if (soilTestKgHa < 45) return 5;
  return 0;
}
/** Build-to-sufficiency K rate (kg K2O-equivalent elemental K) by soil test. */
export function potassiumRecommendationKgHa(soilTestKgHa: number): number {
  if (!Number.isFinite(soilTestKgHa) || soilTestKgHa < 0) {
    throw new RangeError('soil potassium must be finite and non-negative');
  }
  if (soilTestKgHa < 90) return 70;
  if (soilTestKgHa < 130) return 45;
  if (soilTestKgHa < 170) return 20;
  if (soilTestKgHa < 220) return 8;
  return 0;
}
/** Lime needed to move pH toward a crop target using a buffer-pH style curve. */
export function limeRecommendationTonsPerAcre(input: {
  readonly ph: number;
  readonly targetPh: number;
  readonly bufferPh?: number;
}): number {
  if (!Number.isFinite(input.ph) || !Number.isFinite(input.targetPh)) {
    throw new RangeError('pH values must be finite');
  }
  if (input.ph >= input.targetPh) return 0;
  const buffer = Math.max(0, Math.min(1, (input.bufferPh ?? 6.8) / 8));
  const gap = input.targetPh - input.ph;
  return Math.round(gap * (1 + buffer) * 2 * 100) / 100;
}
/** A per-zone variable-rate prescription and its total product. */
export interface VariableRatePrescription {
  readonly nutrient: PrescriptionNutrient;
  readonly zones: readonly {
    readonly zoneId: string;
    readonly acres: number;
    readonly rateKgHa: number;
    readonly totalKg: number;
  }[];
  readonly totalKg: number;
  /** Blanket rate that would apply the same total over the field. */
  readonly uniformRateKgHa: number;
}
/** Builds a variable-rate prescription from management-zone test values. */
export function variableRatePrescription(input: {
  readonly zones: readonly ManagementZone[];
  readonly nutrient: PrescriptionNutrient;
}): VariableRatePrescription {
  if (input.zones.length === 0) {
    throw new RangeError('at least one management zone is required');
  }
  const zones = input.zones.map((zone) => {
    const rateKgHa =
      input.nutrient === 'phosphorus'
        ? phosphorusRecommendationKgHa(zone.phosphorusKgHa)
        : input.nutrient === 'potassium'
          ? potassiumRecommendationKgHa(zone.potassiumKgHa)
          : Math.max(0, 160 - zone.organicMatterPct * 15);
    return {
      zoneId: zone.id,
      acres: zone.acres,
      rateKgHa,
      totalKg: Math.round(rateKgHa * zone.acres * 2.47105 * 1000) / 1000,
    };
  });
  const totalKg = zones.reduce((sum, zone) => sum + zone.totalKg, 0);
  const totalAcres = input.zones.reduce((sum, zone) => sum + zone.acres, 0);
  return {
    nutrient: input.nutrient,
    zones,
    totalKg: Math.round(totalKg * 1000) / 1000,
    uniformRateKgHa:
      totalAcres <= 0
        ? 0
        : Math.round((totalKg / (totalAcres * 2.47105)) * 1000) / 1000,
  };
}
/** Controller/calibration faults that make a prescription miss its target. */
export interface VariableRateController {
  /** Calibrated flow error, percent (positive = over-application). */
  readonly flowErrorPct?: number;
  /** Zone that is plugged and receives no product. */
  readonly cloggedZoneId?: string;
  /** Controller ignores the map and applies this blanket rate instead. */
  readonly fallbackRateKgHa?: number;
  /** Response lag means the first zone gets the previous rate. */
  readonly lagZones?: number;
}
export interface VariableRateApplication {
  readonly zones: readonly {
    readonly zoneId: string;
    readonly commandedRateKgHa: number;
    readonly appliedRateKgHa: number;
    readonly applicationFactor: number;
  }[];
  readonly totalAppliedKg: number;
  readonly targetKg: number;
  readonly errorPct: number;
  readonly faults: readonly string[];
}
/**
 * Applies controller faults to a prescription. Over-application burns input and
 * can injure the crop; under-application leaves yield on the table, so the
 * same map can be right agronomically and wrong economically.
 */
export function applyVariableRatePrescription(input: {
  readonly prescription: VariableRatePrescription;
  readonly controller?: VariableRateController;
}): VariableRateApplication {
  const controller = input.controller ?? {};
  const faultList: string[] = [];
  const flowFactor =
    1 + Math.max(-0.5, Math.min(0.5, (controller.flowErrorPct ?? 0) / 100));
  if ((controller.flowErrorPct ?? 0) !== 0) {
    faultList.push('flow_calibration_error');
  }
  if (controller.fallbackRateKgHa !== undefined) {
    faultList.push('controller_fallback_map');
  }
  if (controller.cloggedZoneId !== undefined) {
    faultList.push('clogged_zone');
  }
  if ((controller.lagZones ?? 0) > 0) faultList.push('controller_lag');
  const zones = input.prescription.zones.map((zone, index) => {
    const lagged =
      controller.lagZones !== undefined && index < controller.lagZones
        ? input.prescription.zones[Math.max(0, index - 1)]
        : undefined;
    const commandedRateKgHa =
      controller.fallbackRateKgHa ?? lagged?.rateKgHa ?? zone.rateKgHa;
    const clogged = controller.cloggedZoneId === zone.zoneId;
    const appliedRateKgHa = clogged ? 0 : commandedRateKgHa * flowFactor;
    return {
      zoneId: zone.zoneId,
      commandedRateKgHa,
      appliedRateKgHa: Math.round(appliedRateKgHa * 1000) / 1000,
      applicationFactor:
        zone.rateKgHa <= 0
          ? 1
          : Math.round((appliedRateKgHa / zone.rateKgHa) * 1000) / 1000,
    };
  });
  const totalAppliedKg = zones.reduce(
    (sum, zone) =>
      sum +
      (input.prescription.zones.find(
        (candidate) => candidate.zoneId === zone.zoneId,
      )?.acres ?? 0) *
        2.47105 *
        zone.appliedRateKgHa,
    0,
  );
  const targetKg = input.prescription.totalKg;
  return {
    zones,
    totalAppliedKg: Math.round(totalAppliedKg * 1000) / 1000,
    targetKg,
    errorPct:
      targetKg <= 0
        ? 0
        : Math.round(((totalAppliedKg - targetKg) / targetKg) * 1000) / 10,
    faults: faultList,
  };
}
