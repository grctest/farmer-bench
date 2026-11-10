/** Generates deterministic daily and field-local weather from run coordinates. */
import { calendarDateFromRunDay } from '../core/calendar.ts';
import { normal, uniform } from '../core/rng.ts';

export interface DailyWeather {
  readonly day: number;
  readonly tMinC: number;
  readonly tMaxC: number;
  readonly precipMm: number;
  readonly et0Mm: number;
  readonly solarMj: number;
  readonly windMs: number;
  /** Direction the wind blows toward, degrees clockwise from north (0=N). */
  readonly windDirectionDeg: number;
}

export interface ForecastInterval {
  readonly p10: number;
  readonly p50: number;
  readonly p90: number;
}

export interface WeatherForecast {
  readonly targetDay: number;
  readonly horizonDays: number;
  readonly point: DailyWeather;
  readonly confidence: {
    readonly tMinC: ForecastInterval;
    readonly tMaxC: ForecastInterval;
    readonly precipMm: ForecastInterval;
    readonly et0Mm: ForecastInterval;
    readonly solarMj: ForecastInterval;
    readonly windMs: ForecastInterval;
  };
}

const CENTRAL_80_Z = 1.2815515655446004;

const MONTHLY_NORMALS: readonly {
  tMin: number;
  tMax: number;
  precip: number;
}[] = [
  { tMin: -8, tMax: 1, precip: 25 },
  { tMin: -6, tMax: 4, precip: 25 },
  { tMin: -1, tMax: 10, precip: 45 },
  { tMin: 5, tMax: 17, precip: 80 },
  { tMin: 11, tMax: 23, precip: 105 },
  { tMin: 16, tMax: 28, precip: 115 },
  { tMin: 18, tMax: 30, precip: 100 },
  { tMin: 17, tMax: 29, precip: 100 },
  { tMin: 12, tMax: 25, precip: 80 },
  { tMin: 6, tMax: 18, precip: 60 },
  { tMin: -1, tMax: 9, precip: 40 },
  { tMin: -6, tMax: 3, precip: 30 },
];

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const RAIN_INTENSITY_MEAN = 1.28;
const RAIN_SCORE_THRESHOLD = 0.2533471031357997;
const TEMPERATURE_PERSISTENCE = 0.65;
const TEMPERATURE_PERSISTENCE_DAYS = 5;

/** Maps a crop-year day to its corresponding weather month. */
export function weatherMonthForRunDay(day: number): number {
  return calendarDateFromRunDay(day).month;
}

/** Generates the daily weather path; pure function of (seed, day). */
export function dailyWeather(seed: string, day: number): DailyWeather {
  if (day < 1 || day > 365) {
    throw new RangeError('day must be between 1 and 365');
  }
  const month = weatherMonthForRunDay(day);
  const normal = MONTHLY_NORMALS[month - 1];
  const daysInMonth = DAYS_IN_MONTH[month - 1];
  if (normal === undefined || daysInMonth === undefined) {
    throw new RangeError('invalid month');
  }
  const u1 = uniform(seed, 'weather', day, 'day', 0);
  const u2 = uniform(seed, 'weather', day, 'day', 1);
  const u3 = uniform(seed, 'weather', day, 'day', 2);
  const u4 = uniform(seed, 'weather', day, 'day', 3);
  const tMean = (normal.tMin + normal.tMax) / 2;
  const commonTemperatureOffset = persistentTemperatureOffset(seed, day, u4);
  const tMaxC = normal.tMax + commonTemperatureOffset + (u1 - 0.5) * 2;
  const tMinC = normal.tMin + commonTemperatureOffset + (u3 - 0.5) * 2;
  const isWet =
    persistentNormal(seed, day, 'rain-occurrence') > RAIN_SCORE_THRESHOLD;
  const rainIntensity = isWet
    ? (4 * (0.6 + 0.4 * u2)) / RAIN_INTENSITY_MEAN
    : 0;
  const precipMm = (normal.precip / daysInMonth) * rainIntensity;
  const et0Mm = Math.max(0.5, (tMean + 10) / 5 + 0.5 * u1);
  const solarMj = Math.max(2, 8 + 12 * Math.sin((day / 365) * Math.PI));
  const windMs = 2 + 3 * uniform(seed, 'weather', day, 'day', 4);
  const windDirectionDeg = Math.round(
    uniform(seed, 'weather', day, 'day', 5) * 360,
  );
  return {
    day,
    tMinC: Math.round(tMinC * 10) / 10,
    tMaxC: Math.round(tMaxC * 10) / 10,
    precipMm: Math.round(precipMm * 10) / 10,
    et0Mm: Math.round(et0Mm * 10) / 10,
    solarMj: Math.round(solarMj * 10) / 10,
    windMs: Math.round(windMs * 10) / 10,
    windDirectionDeg,
  };
}

/** Generates a forecast for a future day with horizon-dependent error. */
export function forecastWeather(
  seed: string,
  targetDay: number,
  horizonDays: number,
  issuedDay: number = targetDay - horizonDays,
): DailyWeather {
  if (!Number.isSafeInteger(targetDay) || targetDay < 1 || targetDay > 365) {
    throw new RangeError('targetDay must be between 1 and 365');
  }
  if (
    !Number.isSafeInteger(horizonDays) ||
    horizonDays < 0 ||
    horizonDays > 7
  ) {
    throw new RangeError('horizonDays must be an integer between 0 and 7');
  }
  if (
    !Number.isSafeInteger(issuedDay) ||
    issuedDay < 1 ||
    issuedDay > targetDay ||
    targetDay - issuedDay !== horizonDays
  ) {
    throw new RangeError('issuedDay must match targetDay and horizonDays');
  }
  const truth = dailyWeather(seed, targetDay);
  const errorScale = forecastErrorScale(horizonDays);
  const tNoise =
    normal(seed, 'weather', issuedDay, `forecast-${targetDay}`, 0) *
    errorScale *
    5;
  const pNoise =
    normal(seed, 'weather', issuedDay, `forecast-${targetDay}`, 1) *
    errorScale *
    20;
  return {
    day: targetDay,
    tMinC: Math.round((truth.tMinC + tNoise) * 10) / 10,
    tMaxC: Math.round((truth.tMaxC + tNoise) * 10) / 10,
    precipMm: Math.max(0, Math.round((truth.precipMm + pNoise) * 10) / 10),
    et0Mm: Math.max(0.1, Math.round((truth.et0Mm + tNoise * 0.2) * 10) / 10),
    solarMj: Math.max(1, Math.round((truth.solarMj + tNoise * 0.3) * 10) / 10),
    windMs: Math.max(0, Math.round((truth.windMs + tNoise * 0.1) * 10) / 10),
    windDirectionDeg: truth.windDirectionDeg,
  };
}

/** Returns the point forecast and approximate central 80% error bands. */
export function forecastWeatherWithConfidence(
  seed: string,
  targetDay: number,
  horizonDays: number,
  issuedDay: number = targetDay - horizonDays,
): WeatherForecast {
  const point = forecastWeather(seed, targetDay, horizonDays, issuedDay);
  const temperatureSd = forecastErrorScale(horizonDays) * 5;
  const precipitationSd = forecastErrorScale(horizonDays) * 20;
  return {
    targetDay,
    horizonDays,
    point,
    confidence: {
      tMinC: forecastInterval(point.tMinC, temperatureSd),
      tMaxC: forecastInterval(point.tMaxC, temperatureSd),
      precipMm: forecastInterval(point.precipMm, precipitationSd, 0),
      et0Mm: forecastInterval(point.et0Mm, temperatureSd * 0.2, 0.1),
      solarMj: forecastInterval(point.solarMj, temperatureSd * 0.3, 1),
      windMs: forecastInterval(point.windMs, temperatureSd * 0.1, 0),
    },
  };
}

/** Applies per-field spatial variability to a regional daily weather value. */
export function fieldWeather(
  weather: DailyWeather,
  seed: string,
  fieldId: string,
  day: number,
): DailyWeather {
  if (!Number.isSafeInteger(day) || day < 1 || day > 365) {
    throw new RangeError('day must be between 1 and 365');
  }
  if (weather.day !== day) {
    throw new RangeError('weather day must match the requested field day');
  }
  if (fieldId.length === 0) {
    throw new RangeError('fieldId must not be empty');
  }
  const u = uniform(seed, 'weather', day, fieldId, 0);
  const tempOffset = (u - 0.5) * 2;
  const precipFactor = 0.8 + 0.4 * uniform(seed, 'weather', day, fieldId, 1);
  return {
    ...weather,
    tMinC: Math.round((weather.tMinC + tempOffset) * 10) / 10,
    tMaxC: Math.round((weather.tMaxC + tempOffset) * 10) / 10,
    precipMm: Math.max(
      0,
      Math.round(weather.precipMm * precipFactor * 10) / 10,
    ),
  };
}
/** Generates the full year path. */
export function weatherYear(seed: string): DailyWeather[] {
  const out: DailyWeather[] = [];
  for (let day = 1; day <= 365; day += 1) {
    out.push(dailyWeather(seed, day));
  }
  return out;
}

/** Returns the forecast uncertainty applied at the requested lead time. */
function forecastErrorScale(horizonDays: number): number {
  return 0.05 + 0.12 * horizonDays;
}

/** Calculates the range of plausible forecast values around the central estimate. */
function forecastInterval(
  median: number,
  standardDeviation: number,
  minimum = Number.NEGATIVE_INFINITY,
): ForecastInterval {
  const halfWidth = CENTRAL_80_Z * standardDeviation;
  const round = (value: number) => Math.round(value * 10) / 10;
  return {
    p10: Math.max(minimum, round(median - halfWidth)),
    p50: median,
    p90: round(median + halfWidth),
  };
}

/** Returns the persistent temperature shift for the current weather pattern. */
function persistentTemperatureOffset(
  seed: string,
  day: number,
  currentInnovation: number,
): number {
  let weightedOffset = 0;
  let weightSquared = 0;
  let weight = 1;
  for (
    let offset = 0;
    offset < TEMPERATURE_PERSISTENCE_DAYS && day - offset >= 1;
    offset += 1
  ) {
    const innovation =
      offset === 0
        ? currentInnovation
        : uniform(seed, 'weather', day - offset, 'day', 3);
    weightedOffset += weight * (innovation - 0.5) * 4;
    weightSquared += weight ** 2;
    weight *= TEMPERATURE_PERSISTENCE;
  }
  return weightedOffset / Math.sqrt(weightSquared);
}

/** Samples a stable normal value for the requested simulation coordinates. */
function persistentNormal(seed: string, day: number, phase: string): number {
  let weightedValue = 0;
  let weightSquared = 0;
  let weight = 1;
  for (
    let offset = 0;
    offset < TEMPERATURE_PERSISTENCE_DAYS && day - offset >= 1;
    offset += 1
  ) {
    weightedValue += weight * normal(seed, 'weather', day - offset, phase, 0);
    weightSquared += weight ** 2;
    weight *= TEMPERATURE_PERSISTENCE;
  }
  return weightedValue / Math.sqrt(weightSquared);
}
