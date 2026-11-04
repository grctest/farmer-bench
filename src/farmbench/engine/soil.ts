export interface SoilState {
  readonly texture: 'sand' | 'loam' | 'clay';
  readonly organicMatterPct: number;
  readonly waterMm: number;
  readonly fieldCapacityMm: number;
  readonly wiltingPointMm: number;
  readonly temperatureC: number;
}

export interface SoilUpdate {
  readonly precipMm: number;
  readonly et0Mm: number;
  readonly airTempC: number;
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

/** Creates a soil profile for a given texture. */
export function createSoil(texture: SoilState['texture']): SoilState {
  const fieldCapacityMm = CAPACITY[texture];
  const wiltingPointMm = WILTING[texture];
  return {
    texture,
    organicMatterPct: 3,
    waterMm: fieldCapacityMm * 0.7,
    fieldCapacityMm,
    wiltingPointMm,
    temperatureC: 10,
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
  return { ...soil, waterMm, temperatureC };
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
