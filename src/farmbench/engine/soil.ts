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

/** Advances soil water and temperature by one day. */
export function updateSoil(soil: SoilState, update: SoilUpdate): SoilState {
  const infiltrated = Math.min(update.precipMm, 50);
  const drainage = Math.max(
    0,
    soil.waterMm + infiltrated - soil.fieldCapacityMm,
  );
  const waterAfterDrain = soil.waterMm + infiltrated - drainage;
  const et = Math.min(waterAfterDrain - soil.wiltingPointMm, update.et0Mm);
  const waterMm = Math.max(
    soil.wiltingPointMm,
    waterAfterDrain - Math.max(0, et),
  );
  const temperatureC =
    soil.temperatureC + (update.airTempC - soil.temperatureC) * 0.3;
  const leachingFactor = Math.min(0.15, drainage / 50);
  const nitrogenKgHa = Math.max(0, soil.nitrogenKgHa * (1 - leachingFactor));
  return { ...soil, waterMm, temperatureC, nitrogenKgHa };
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
  return {
    ...soil,
    nitrogenKgHa: soil.nitrogenKgHa + (application.nitrogenKgHa ?? 0),
    phosphorusKgHa: soil.phosphorusKgHa + (application.phosphorusKgHa ?? 0),
    potassiumKgHa: soil.potassiumKgHa + (application.potassiumKgHa ?? 0),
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
  appliedN: number,
  uptakeN: number,
  leachedN: number,
): number {
  return (
    before.nitrogenKgHa + appliedN - uptakeN - leachedN - after.nitrogenKgHa
  );
}
