/** Estimates standing-crop moisture changes from weather before harvest. */
import {
  CALIBRATED_DRYDOWN,
  calibratedDrydownRatePctPerDay,
  soybeanEmcMoisturePct,
  soybeanShatterBushelsPerAcre,
} from './calibrated-weather.ts';
import { type DailyWeather, NEUTRAL_RELATIVE_HUMIDITY_PCT } from './weather.ts';

export {
  calibratedDrydownRatePctPerDay,
  soybeanEmcMoisturePct,
  soybeanShatterBushelsPerAcre,
};

const FIELD_REWET_CEILING_PCT = 35;

/** Structured field harvest moisture input exchanged between harvest moisture callers. */
export interface FieldHarvestMoistureInput {
  readonly maturityMoisturePct: number;
  readonly drydownRatePctPerDay: number;
  readonly rewetPctPerMm: number;
  readonly baseTemperatureC: number;
  readonly weatherDays: readonly DailyWeather[];
}

// @lat: [[crop-operations#Crop operations#Valuation and moisture]]
// @lat: [[marketing-channels#Marketing channels#Elevator and freight]]
/** Estimates standing grain moisture from maturity through the harvest day. */
export function estimateFieldHarvestMoisturePct(
  input: FieldHarvestMoistureInput,
): number {
  validateMoistureInput(input);
  let moisturePct = input.maturityMoisturePct;
  for (const weather of input.weatherDays) {
    const meanTemperatureC = (weather.tMinC + weather.tMaxC) / 2;
    const temperatureFactor = Math.max(
      0,
      (meanTemperatureC - input.baseTemperatureC) /
        (20 - input.baseTemperatureC),
    );
    // Humidity is not emitted yet: rain pauses drying; dry days use neutral VPD.
    const vpdFactor = weather.precipMm > 0 ? 0 : 1;
    const drydownPct =
      input.drydownRatePctPerDay * temperatureFactor * vpdFactor;
    const rewettingRoomPct = Math.max(0, FIELD_REWET_CEILING_PCT - moisturePct);
    const rewetPct = Math.min(
      rewettingRoomPct,
      weather.precipMm * input.rewetPctPerMm,
    );
    moisturePct = Math.max(0, moisturePct - drydownPct + rewetPct);
  }
  return Math.round(moisturePct * 10) / 10;
}

/** Checks harvest-moisture inputs before they are used in crop calculations. */
function validateMoistureInput(input: FieldHarvestMoistureInput): void {
  if (
    !Number.isFinite(input.maturityMoisturePct) ||
    input.maturityMoisturePct < 0 ||
    input.maturityMoisturePct > 100
  ) {
    throw new RangeError('maturity moisture must be between 0 and 100');
  }
  if (
    !Number.isFinite(input.drydownRatePctPerDay) ||
    input.drydownRatePctPerDay < 0
  ) {
    throw new RangeError('field drydown rate must be non-negative');
  }
  if (!Number.isFinite(input.rewetPctPerMm) || input.rewetPctPerMm < 0) {
    throw new RangeError('field rewet rate must be non-negative');
  }
  if (
    !Number.isFinite(input.baseTemperatureC) ||
    input.baseTemperatureC >= 20
  ) {
    throw new RangeError('crop base temperature must be below 20 C');
  }
  for (const weather of input.weatherDays) {
    if (
      !Number.isFinite(weather.tMinC) ||
      !Number.isFinite(weather.tMaxC) ||
      !Number.isFinite(weather.precipMm) ||
      weather.precipMm < 0
    ) {
      throw new RangeError('field weather values are invalid');
    }
    // Days from the humidity-aware generator carry RH; legacy hand-built
    // days omit it and fall back to neutral VPD downstream.
    if (
      weather.relativeHumidityPct !== undefined &&
      (!Number.isFinite(weather.relativeHumidityPct) ||
        weather.relativeHumidityPct < 0 ||
        weather.relativeHumidityPct > 100)
    ) {
      throw new RangeError('field weather relative humidity is invalid');
    }
  }
}

/** Saturation vapor pressure in kPa via the Magnus approximation. */
export function saturationVaporPressureKpa(meanTempC: number): number {
  if (!Number.isFinite(meanTempC) || meanTempC < -40 || meanTempC > 60) {
    throw new RangeError('mean temperature must be between -40 and 60 C');
  }
  return 0.6108 * Math.exp((17.27 * meanTempC) / (meanTempC + 237.3));
}

/** Vapor-pressure deficit in kPa from mean temperature and relative humidity. */
export function vaporPressureDeficitKpa(
  meanTempC: number,
  relativeHumidityPct: number,
): number {
  if (
    !Number.isFinite(relativeHumidityPct) ||
    relativeHumidityPct < 0 ||
    relativeHumidityPct > 100
  ) {
    throw new RangeError('relative humidity must be between 0 and 100');
  }
  const saturation = saturationVaporPressureKpa(meanTempC);
  return Math.max(0, saturation * (1 - relativeHumidityPct / 100));
}

/** Structured humid harvest moisture input exchanged between harvest moisture callers. */
export interface HumidHarvestMoistureInput extends FieldHarvestMoistureInput {
  readonly relativeHumidityPct: readonly number[];
}

/**
 * Standing-crop moisture with humidity-driven drydown: each day's VPD scales
 * the drydown rate, replacing the neutral-VPD assumption. Rain still pauses
 * drying and rewets toward the field ceiling.
 */
export function estimateFieldHarvestMoistureWithHumidityPct(
  input: HumidHarvestMoistureInput,
): number {
  validateMoistureInput(input);
  if (input.relativeHumidityPct.length !== input.weatherDays.length) {
    throw new RangeError(
      'relative humidity series must match the weather-day series',
    );
  }
  let moisturePct = input.maturityMoisturePct;
  for (const [index, weather] of input.weatherDays.entries()) {
    const humidity = input.relativeHumidityPct[index];
    if (humidity === undefined) {
      throw new RangeError(`relative humidity is missing for day ${index}`);
    }
    const meanTemperatureC = (weather.tMinC + weather.tMaxC) / 2;
    const temperatureFactor = Math.max(
      0,
      (meanTemperatureC - input.baseTemperatureC) /
        (20 - input.baseTemperatureC),
    );
    const vpdFactor =
      weather.precipMm > 0
        ? 0
        : Math.min(
            1.5,
            vaporPressureDeficitKpa(meanTemperatureC, humidity) / 1.5,
          );
    const drydownPct =
      input.drydownRatePctPerDay * temperatureFactor * vpdFactor;
    const rewettingRoomPct = Math.max(0, FIELD_REWET_CEILING_PCT - moisturePct);
    const rewetPct = Math.min(
      rewettingRoomPct,
      weather.precipMm * input.rewetPctPerMm,
    );
    moisturePct = Math.max(0, moisturePct - drydownPct + rewetPct);
  }
  return Math.round(moisturePct * 10) / 10;
}

/** Hay moisture bands and pre-cut weather used for a standing forage cut. */
export interface HayHarvestMoistureInput {
  readonly idealMoisturePct: number;
  readonly safeMoisturePct: number;
  readonly typicalMoisturePct: number;
  readonly weatherDays: readonly DailyWeather[];
  readonly relativeHumidityPct: readonly number[];
}

/**
 * Field moisture of a hay cut: dry windows cure to the ideal band while rain
 * in the days before cutting rews the standing forage toward the typical band.
 * Owner: harvest moisture; Sync: bands come from the hay handling profile.
 */
export function estimateHayHarvestMoisturePct(
  input: HayHarvestMoistureInput,
): number {
  const estimate = estimateFieldHarvestMoistureWithHumidityPct({
    maturityMoisturePct: input.idealMoisturePct,
    drydownRatePctPerDay: 0.4,
    rewetPctPerMm: 0.6,
    baseTemperatureC: 5,
    weatherDays: input.weatherDays,
    relativeHumidityPct: input.relativeHumidityPct,
  });
  return Math.min(
    input.typicalMoisturePct,
    Math.max(input.idealMoisturePct - 1, estimate),
  );
}

/** Mean temperature and VPD over humid, rain-free field drydown days. */
export function harvestDrydownRegime(
  weatherDays: readonly DailyWeather[],
  relativeHumidityPct: readonly (number | undefined)[],
): { readonly meanTemperatureC: number; readonly meanVpdKpa: number } | null {
  const dryHumidDays = weatherDays
    .map((weather, index) => ({
      weather,
      humidity: relativeHumidityPct[index],
    }))
    .filter(
      (day): day is { weather: DailyWeather; humidity: number } =>
        day.humidity !== undefined && day.weather.precipMm <= 0,
    );
  if (dryHumidDays.length === 0) return null;
  let temperatureC = 0;
  let vpdKpa = 0;
  for (const day of dryHumidDays) {
    const meanTempC = (day.weather.tMinC + day.weather.tMaxC) / 2;
    temperatureC += meanTempC;
    vpdKpa += vaporPressureDeficitKpa(meanTempC, day.humidity);
  }
  return {
    meanTemperatureC: temperatureC / dryHumidDays.length,
    meanVpdKpa: vpdKpa / dryHumidDays.length,
  };
}

/** Calibrated corn drydown rate from a field's humid, rain-free days. */
export function calibratedFieldDrydownRate(
  cropId: string,
  weatherDays: readonly DailyWeather[],
  relativeHumidityPct: readonly (number | undefined)[],
): number | undefined {
  const regime = harvestDrydownRegime(weatherDays, relativeHumidityPct);
  if (
    regime === null ||
    regime === undefined ||
    (cropId !== 'corn' && cropId !== 'corn_early')
  ) {
    return undefined;
  }
  return calibratedDrydownRatePctPerDay(
    'corn',
    regime.meanTemperatureC,
    regime.meanVpdKpa,
  );
}

/** Inputs for the calibrated standing-crop harvest moisture estimate. */
export interface CalibratedHarvestMoistureInput {
  readonly cropId: string;
  readonly baseDrydownRatePctPerDay: number;
  readonly calibratedDrydownRatePctPerDay?: number;
  readonly drydownRateOverridePctPerDay?: number;
  readonly maturityMoisturePct: number;
  readonly rewetPctPerMm: number;
  readonly baseTemperatureC: number;
  readonly weatherDays: readonly DailyWeather[];
  readonly relativeHumidityPct: readonly (number | undefined)[];
}

/** Estimates harvest moisture with calibrated corn drydown and soybean EMC. */
export function estimateCalibratedHarvestMoisturePct(
  input: CalibratedHarvestMoistureInput,
): number {
  const humidDays = input.weatherDays
    .map((weather, index) => ({
      weather,
      humidity: input.relativeHumidityPct[index],
    }))
    .filter(
      (day): day is { weather: DailyWeather; humidity: number } =>
        day.humidity !== undefined,
    );
  const dryHumidDays = humidDays.filter((day) => day.weather.precipMm <= 0);
  const estimateInput = {
    maturityMoisturePct: input.maturityMoisturePct,
    drydownRatePctPerDay:
      input.drydownRateOverridePctPerDay ??
      input.calibratedDrydownRatePctPerDay ??
      input.baseDrydownRatePctPerDay,
    rewetPctPerMm: input.rewetPctPerMm,
    baseTemperatureC: input.baseTemperatureC,
    weatherDays: input.weatherDays,
  };
  const estimate =
    input.relativeHumidityPct.length === input.weatherDays.length &&
    input.relativeHumidityPct.every((humidity) => humidity !== undefined)
      ? estimateFieldHarvestMoistureWithHumidityPct({
          ...estimateInput,
          relativeHumidityPct: input.relativeHumidityPct as readonly number[],
        })
      : estimateFieldHarvestMoisturePct(estimateInput);
  if (input.cropId !== 'soybean') return estimate;
  const lowRhHours = dryHumidDays.reduce(
    (hours, day) =>
      hours + (day.humidity <= CALIBRATED_DRYDOWN.soybean.lowRhPct ? 24 : 0),
    0,
  );
  if (lowRhHours === 0) return estimate;
  return Math.min(
    estimate,
    Math.max(
      CALIBRATED_DRYDOWN.soybean.targetMoisturePct,
      soybeanEmcMoisturePct(input.maturityMoisturePct, lowRhHours),
    ),
  );
}

/**
 * ADVISORY drydown-humidity resolver — NOT the lot-aeration boundary.
 *
 * It reports caller RH first, then generated weather RH, then neutral VPD, and
 * records the source for provenance. That is the pre-harvest moisture estimate
 * policy only. The live bin-aeration path is `storage-logistics.ts#storageAirForDay`
 * (used by `drying.ts#aerateGrainLot`): it must resolve RH through this helper
 * with the caller override *ignored* and echoed in `ignoredArgs`, mapping
 * `'neutral'` to its existing default. Callers must never pass a caller RH here
 * to decide fan air. Kept reachable for that wiring and its parity tests.
 */
export function resolveAerationHumidity(input: {
  readonly callerRelativeHumidityPct?: number;
  readonly weatherRelativeHumidityPct?: number;
}): {
  readonly relativeHumidityPct: number;
  readonly source: 'caller' | 'weather' | 'neutral';
} {
  for (const [label, value] of [
    ['caller humidity', input.callerRelativeHumidityPct],
    ['weather humidity', input.weatherRelativeHumidityPct],
  ] as const) {
    if (
      value !== undefined &&
      (!Number.isFinite(value) || value < 0 || value > 100)
    ) {
      throw new RangeError(`${label} must be between 0 and 100`);
    }
  }
  if (input.callerRelativeHumidityPct !== undefined) {
    return {
      relativeHumidityPct: input.callerRelativeHumidityPct,
      source: 'caller',
    };
  }
  if (input.weatherRelativeHumidityPct !== undefined) {
    return {
      relativeHumidityPct: input.weatherRelativeHumidityPct,
      source: 'weather',
    };
  }
  return {
    relativeHumidityPct: NEUTRAL_RELATIVE_HUMIDITY_PCT,
    source: 'neutral',
  };
}

/** Structured moisture harvest loss input exchanged between harvest moisture callers. */
export interface MoistureHarvestLossInput {
  readonly moisturePct: number;
  readonly safeMoisturePct: number;
  readonly dryShatterMoisturePct: number;
  readonly daysDelayed: number;
  readonly baseLossPct: number;
}

/**
 * Harvest loss following moisture and timing: wet grain above the safe
 * threshold adds handling loss, over-dry grain shatters, and delay compounds
 * both. Returns lost percentage points of standing yield.
 */
export function moistureCoupledHarvestLossPct(
  input: MoistureHarvestLossInput,
): number {
  for (const [label, value] of [
    ['moisture', input.moisturePct],
    ['safe moisture', input.safeMoisturePct],
    ['dry-shatter moisture', input.dryShatterMoisturePct],
  ] as const) {
    if (!Number.isFinite(value) || value < 0 || value > 100) {
      throw new RangeError(`${label} must be between 0 and 100`);
    }
  }
  if (
    !Number.isFinite(input.daysDelayed) ||
    input.daysDelayed < 0 ||
    !Number.isFinite(input.baseLossPct) ||
    input.baseLossPct < 0
  ) {
    throw new RangeError('delay and base loss must be finite and non-negative');
  }
  const wetPenalty =
    Math.max(0, input.moisturePct - input.safeMoisturePct) * 0.4;
  const dryPenalty =
    Math.max(0, input.dryShatterMoisturePct - input.moisturePct) * 0.5;
  const delayPenalty = input.daysDelayed * 0.3;
  return Math.max(
    0,
    Math.min(100, input.baseLossPct + wetPenalty + dryPenalty + delayPenalty),
  );
}

/**
 * Musty-bale grade cap from windrow moisture and curing age. Purpose: the
 * drying-module mycotoxin helper prices bin mould; a musty bale must downgrade
 * through the bale-grade path instead of only the bin path. Owner: harvest
 * moisture; Sync: consumed by the forage bale loop; a dry fresh bale is
 * unaffected and caps never upgrade a grade.
 */
export function baleMustinessGradeCap(
  moisturePct: number | null | undefined,
  curingDays: number,
): 'US No. 2' | 'sample' | null {
  if (typeof moisturePct !== 'number' || !Number.isFinite(moisturePct)) {
    return null;
  }
  const days = Math.max(0, curingDays);
  if (moisturePct >= 22 || (moisturePct >= 18 && days > 3)) return 'sample';
  if (moisturePct >= 16 && days > 7) return 'US No. 2';
  return null;
}

/** Applies a mustiness cap worse-wins over the baled grade. */
export function applyBaleGradeCap(
  grade: string | null,
  cap: 'US No. 2' | 'sample' | null,
): string | null {
  if (cap === null || grade === null) return grade;
  const rank: Readonly<Record<string, number>> = {
    'US No. 1': 3,
    'US No. 2': 2,
    sample: 1,
  };
  const current = rank[grade] ?? 3;
  const capped = rank[cap] ?? 1;
  return capped >= current ? grade : cap;
}
