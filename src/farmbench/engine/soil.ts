export interface SoilState {
  readonly texture: 'sand' | 'loam' | 'clay';
  readonly organicMatterPct: number;
  readonly waterMm: number;
  readonly fieldCapacityMm: number;
  readonly wiltingPointMm: number;
  readonly temperatureC: number;
  readonly nitrogenKgHa: number;
  readonly phosphorusKgHa: number;
  readonly potassiumKgHa: number;
  readonly ph: number;
}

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
}

export interface SoilWaterFlux {
  readonly precipitationMm: number;
  readonly infiltrationMm: number;
  readonly runoffMm: number;
  readonly drainageMm: number;
  readonly evapotranspirationMm: number;
}

type NutrientField = 'nitrogenKgHa' | 'phosphorusKgHa' | 'potassiumKgHa';

const NUTRIENT_FIELDS: readonly NutrientField[] = [
  'nitrogenKgHa',
  'phosphorusKgHa',
  'potassiumKgHa',
];

const CAPACITY: Record<SoilState['texture'], number> = {
  sand: 120,
  loam: 200,
  clay: 260,
};

const WILTING: Record<SoilState['texture'], number> = {
  sand: 40,
  loam: 80,
  clay: 110,
};

const INITIAL_NUTRIENTS: Record<
  SoilState['texture'],
  { n: number; p: number; k: number; ph: number }
> = {
  sand: { n: 15, p: 10, k: 90, ph: 6.4 },
  loam: { n: 25, p: 18, k: 130, ph: 6.5 },
  clay: { n: 22, p: 20, k: 150, ph: 6.6 },
};

/** Creates a soil profile for a given texture. */
export function createSoil(texture: SoilState['texture']): SoilState {
  const fieldCapacityMm = CAPACITY[texture];
  const wiltingPointMm = WILTING[texture];
  const nutrients = INITIAL_NUTRIENTS[texture];
  return {
    texture,
    organicMatterPct: 3,
    waterMm: fieldCapacityMm * 0.7,
    fieldCapacityMm,
    wiltingPointMm,
    temperatureC: 10,
    nitrogenKgHa: nutrients.n,
    phosphorusKgHa: nutrients.p,
    potassiumKgHa: nutrients.k,
    ph: nutrients.ph,
  };
}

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
  const nutrientFlux: NutrientFlux = {
    applied: {},
    cropUptake: {},
    losses: {
      nitrogenKgHa: soil.nitrogenKgHa * leachingFactor,
    },
  };
  const updatedSoil = applyNutrientFlux(
    { ...soil, waterMm, temperatureC },
    nutrientFlux,
  );
  return { soil: updatedSoil, waterFlux, nutrientFlux };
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

  return {
    ...soil,
    ...updated,
  };
}

/** Returns 0..1 nitrogen stress (0 = no stress). */
export function nitrogenStress(soil: SoilState, demandKgHa: number): number {
  if (demandKgHa <= 0) return 0;
  const ratio = soil.nitrogenKgHa / demandKgHa;
  return Math.max(0, Math.min(1, 1 - ratio));
}

/** Estimates nitrogen credit from a terminated cover crop. */
export function coverCropNitrogenCredit(
  biomassKgHa: number,
  nitrogenConcentrationPct: number = 3,
): number {
  return Math.round(biomassKgHa * (nitrogenConcentrationPct / 100));
}
export function nutrientMassBalance(
  before: SoilState,
  after: SoilState,
  flux: NutrientFlux,
): NutrientMassBalance;
export function nutrientMassBalance(
  before: SoilState,
  after: SoilState,
  appliedN: number,
  uptakeN: number,
  leachedN: number,
): number;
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
      before.nitrogenKgHa + applied - uptake - leached - after.nitrogenKgHa
    );
  }

  const flux = fluxOrAppliedN;
  const applied = validateApplication(flux.applied, 'applied');
  const cropUptake = validateApplication(flux.cropUptake, 'crop uptake');
  const losses = validateApplication(flux.losses, 'losses');
  return {
    nitrogenKgHa:
      before.nitrogenKgHa +
      applied.nitrogenKgHa -
      cropUptake.nitrogenKgHa -
      losses.nitrogenKgHa -
      after.nitrogenKgHa,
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

function validateNutrientPools(soil: SoilState): void {
  for (const field of NUTRIENT_FIELDS) {
    if (!Number.isFinite(soil[field]) || soil[field] < 0) {
      throw new RangeError(`soil ${field} must be a finite non-negative value`);
    }
  }
}

function validateWaterInputs(soil: SoilState, update: SoilUpdate): void {
  if (
    !Number.isFinite(soil.waterMm) ||
    !Number.isFinite(soil.fieldCapacityMm) ||
    !Number.isFinite(soil.wiltingPointMm) ||
    !Number.isFinite(soil.temperatureC) ||
    soil.wiltingPointMm < 0 ||
    soil.fieldCapacityMm <= soil.wiltingPointMm ||
    soil.waterMm < soil.wiltingPointMm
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
