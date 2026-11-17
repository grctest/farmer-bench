/** Estimates standing-crop moisture changes from weather before harvest. */
import { type DailyWeather, NEUTRAL_RELATIVE_HUMIDITY_PCT } from './weather.ts';

export {
  calibratedDrydownRatePctPerDay,
  soybeanEmcMoisturePct,
  soybeanShatterBushelsPerAcre,
} from './calibrated-weather.ts';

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

/**
 * Aeration humidity source decision (M7-19 follow-up): caller-supplied
 * bin-air RH wins, generated weather RH is the fallback now that the weather
 * path emits it (task C), and neutral VPD is the last resort. Returns the
 * chosen RH plus where it came from so callers can log provenance.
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
