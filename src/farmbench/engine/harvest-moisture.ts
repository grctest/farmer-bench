/** Estimates standing-crop moisture changes from weather before harvest. */
import type { DailyWeather } from './weather.ts';

const FIELD_REWET_CEILING_PCT = 35;

export interface FieldHarvestMoistureInput {
  readonly maturityMoisturePct: number;
  readonly drydownRatePctPerDay: number;
  readonly rewetPctPerMm: number;
  readonly baseTemperatureC: number;
  readonly weatherDays: readonly DailyWeather[];
}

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
  }
}
