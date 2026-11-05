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
}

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
  if (normal === undefined) throw new RangeError('invalid month');
  const u1 = uniform(seed, 'weather', day, 'day', 0);
  const u2 = uniform(seed, 'weather', day, 'day', 1);
  const u3 = uniform(seed, 'weather', day, 'day', 2);
  const tMean = (normal.tMin + normal.tMax) / 2;
  const swing = (normal.tMax - normal.tMin) / 2;
  const tMaxC = tMean + swing * (0.6 + 0.4 * u1) - 3 * u2;
  const tMinC = tMean - swing * (0.6 + 0.4 * u3);
  const precipMm = Math.max(0, (normal.precip / 30) * (u2 > 0.6 ? 4 * u2 : 0));
  const et0Mm = Math.max(0.5, (tMean + 10) / 5 + 0.5 * u1);
  const solarMj = Math.max(2, 8 + 12 * Math.sin((day / 365) * Math.PI));
  const windMs = 2 + 3 * uniform(seed, 'weather', day, 'day', 3);
  return {
    day,
    tMinC: Math.round(tMinC * 10) / 10,
    tMaxC: Math.round(tMaxC * 10) / 10,
    precipMm: Math.round(precipMm * 10) / 10,
    et0Mm: Math.round(et0Mm * 10) / 10,
    solarMj: Math.round(solarMj * 10) / 10,
    windMs: Math.round(windMs * 10) / 10,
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
  const errorScale = 0.05 + 0.12 * horizonDays;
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
