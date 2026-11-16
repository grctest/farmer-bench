/** Generates deterministic daily and field-local weather from run coordinates. */
import type {
  ClimateCatalog,
  ClimateRegimeDefinition,
} from '../catalog/schemas.ts';

import { calendarDateFromRunDay } from '../core/calendar.ts';
import { compareCodeUnits } from '../core/canonical.ts';
import { normal, uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import type { ClimateRegimeState, ClimateState } from './state/types.ts';
import type { TickSystem } from './tick.ts';
import { FROST_TENDER_CROPS } from './water-rights.ts';

// @lat: [[weather#Weather and climate#Daily weather]]
/** Structured daily weather exchanged between weather callers. */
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
  /**
   * Daily-mean relative humidity in percent (0..100). Deterministic
   * generator output (provisional diurnal model, pending M13-10 review);
   * consumers must tolerate legacy days that omit it via the neutral
   * fallback (`NEUTRAL_RELATIVE_HUMIDITY_PCT`).
   */
  readonly relativeHumidityPct: number;
}

/** Neutral relative humidity (%) used when a weather day carries no RH reading. */
export const NEUTRAL_RELATIVE_HUMIDITY_PCT = 65;

// @lat: [[weather#Weather and climate#Forecasts]]
/** Structured forecast interval exchanged between weather callers. */
export interface ForecastInterval {
  readonly p10: number;
  readonly p50: number;
  readonly p90: number;
}

/** Structured weather forecast exchanged between weather callers. */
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
    readonly relativeHumidityPct: ForecastInterval;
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
    relativeHumidityPct: relativeHumidityForDay(seed, day, {
      tMinC,
      tMaxC,
      precipMm,
    }),
  };
}

/**
 * Deterministic daily-mean relative humidity (%) for a weather day.
 * Provisional diurnal model pending M13-10 review: humid baseline, minus
 * diurnal-range ventilation and heat drying, plus a wet-day bump and a
 * seeded anomaly. Bounded 30..98. Uses its own `humidity` RNG coordinate so
 * existing temperature/precipitation draws are bit-identical.
 */
export function relativeHumidityForDay(
  seed: string,
  day: number,
  weather: {
    readonly tMinC: number;
    readonly tMaxC: number;
    readonly precipMm: number;
  },
): number {
  if (!Number.isSafeInteger(day) || day < 1 || day > 365) {
    throw new RangeError('day must be between 1 and 365');
  }
  for (const [label, value] of [
    ['minimum temperature', weather.tMinC],
    ['maximum temperature', weather.tMaxC],
    ['precipitation', weather.precipMm],
  ] as const) {
    if (!Number.isFinite(value)) {
      throw new RangeError(`${label} must be finite`);
    }
  }
  const meanC = (weather.tMinC + weather.tMaxC) / 2;
  const diurnalRange = Math.max(0, weather.tMaxC - weather.tMinC);
  const anomaly = (uniform(seed, 'weather', day, 'humidity', 0) - 0.5) * 16;
  const humidity =
    78 -
    diurnalRange * 1.2 -
    Math.max(0, meanC - 20) * 1.5 +
    (weather.precipMm > 0 ? 12 : 0) +
    anomaly;
  return Math.round(Math.max(30, Math.min(98, humidity)) * 10) / 10;
}

/** Rejects out-of-range relative humidity from untrusted weather input. */
export function validateRelativeHumidityPct(value: number): void {
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    throw new RangeError('relative humidity must be between 0 and 100');
  }
}

/** Validates a full daily weather record, including its humidity reading. */
export function validateDailyWeather(weather: DailyWeather): void {
  if (
    !Number.isSafeInteger(weather.day) ||
    weather.day < 1 ||
    weather.day > 365
  ) {
    throw new RangeError('weather day must be an integer within 1-365');
  }
  for (const [label, value] of [
    ['minimum temperature', weather.tMinC],
    ['maximum temperature', weather.tMaxC],
    ['evapotranspiration', weather.et0Mm],
    ['solar radiation', weather.solarMj],
    ['wind speed', weather.windMs],
  ] as const) {
    if (!Number.isFinite(value)) {
      throw new RangeError(`weather ${label} must be finite`);
    }
  }
  if (!Number.isFinite(weather.precipMm) || weather.precipMm < 0) {
    throw new RangeError(
      'weather precipitation must be finite and non-negative',
    );
  }
  if (
    !Number.isFinite(weather.windDirectionDeg) ||
    weather.windDirectionDeg < 0 ||
    weather.windDirectionDeg > 360
  ) {
    throw new RangeError('wind direction must be within 0-360 degrees');
  }
  validateRelativeHumidityPct(weather.relativeHumidityPct);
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
  const humidityNoise =
    normal(seed, 'weather', issuedDay, `forecast-${targetDay}`, 2) *
    errorScale *
    30;
  return {
    day: targetDay,
    tMinC: Math.round((truth.tMinC + tNoise) * 10) / 10,
    tMaxC: Math.round((truth.tMaxC + tNoise) * 10) / 10,
    precipMm: Math.max(0, Math.round((truth.precipMm + pNoise) * 10) / 10),
    et0Mm: Math.max(0.1, Math.round((truth.et0Mm + tNoise * 0.2) * 10) / 10),
    solarMj: Math.max(1, Math.round((truth.solarMj + tNoise * 0.3) * 10) / 10),
    windMs: Math.max(0, Math.round((truth.windMs + tNoise * 0.1) * 10) / 10),
    windDirectionDeg: truth.windDirectionDeg,
    relativeHumidityPct:
      Math.round(
        Math.max(0, Math.min(100, truth.relativeHumidityPct + humidityNoise)) *
          10,
      ) / 10,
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
  const humiditySd = forecastErrorScale(horizonDays) * 30;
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
      relativeHumidityPct: forecastInterval(
        point.relativeHumidityPct,
        humiditySd,
        0,
      ),
    },
  };
}

/** A point on the farm plane in metres, used for swath and drift geometry. */
export interface FieldLocation {
  readonly xM: number;
  readonly yM: number;
}

/**
 * Published microclimate attributes for a field.
 * All effects are additive on top of the regional weather path and default to
 * neutral so unprofiled fields keep their historical weather series.
 */
export interface FieldWeatherProfile {
  /** Elevation relative to the farm/regional reference, metres. */
  readonly relativeElevationM?: number;
  /** Additional overnight cold from a low-lying frost pocket, °C. */
  readonly frostPocketOffsetC?: number;
  /** Field drydown rate for harvest-moisture planning, moisture points/day. */
  readonly drydownRatePctPerDay?: number;
  /** Multiplier on regional hail damage (0 = sheltered, >1 = exposed). */
  readonly hailRiskMultiplier?: number;
  /** Field centroid on the local farm plane for hail/drift geometry. */
  readonly locationM?: FieldLocation;
}

/** Multi-year climate regimes layered over the monthly normals. */
export type ClimateRegime = 'neutral' | 'drought' | 'wet' | 'heat' | 'cool';

// @lat: [[weather#Weather and climate#Field weather]]
/** Applies per-field spatial variability to a regional daily weather value. */
export function fieldWeather(
  weather: DailyWeather,
  seed: string,
  fieldId: string,
  day: number,
  profile?: FieldWeatherProfile,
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
  const temperatureNoiseDraw = uniform(seed, 'weather', day, fieldId, 0);
  const tempOffset = (temperatureNoiseDraw - 0.5) * 2;
  let precipFactor = 0.8 + 0.4 * uniform(seed, 'weather', day, fieldId, 1);
  let tMinC = weather.tMinC + tempOffset;
  let tMaxC = weather.tMaxC + tempOffset;
  if (profile !== undefined) {
    const elevation = profile.relativeElevationM ?? 0;
    if (!Number.isFinite(elevation)) {
      throw new RangeError('relative elevation must be finite');
    }
    // Ridges run slightly warmer and drier; low pockets run colder and wetter.
    const elevationTemp = Math.max(-1.5, Math.min(1.5, elevation * 0.01));
    tMinC += elevationTemp;
    tMaxC += elevationTemp;
    const pocket = profile.frostPocketOffsetC ?? 0;
    if (!Number.isFinite(pocket)) {
      throw new RangeError('frost pocket offset must be finite');
    }
    tMinC += pocket;
    precipFactor *= Math.max(0.5, Math.min(1.5, 1 - elevation * 0.01));
  }
  return {
    ...weather,
    tMinC: Math.round(tMinC * 10) / 10,
    tMaxC: Math.round(tMaxC * 10) / 10,
    precipMm: Math.max(
      0,
      Math.round(weather.precipMm * precipFactor * 10) / 10,
    ),
  };
}

// @lat: [[weather#Weather and climate#Climate regimes]]
/**
 * Deterministic climate regime for a crop year. Year zero stays neutral so the
 * shipped baseline scenario and replay goldens are unchanged; later years draw
 * persistent drought, wet, heat or cool spells from the weather stream.
 */
export function climateRegimeForYear(
  seed: string,
  yearIndex: number,
  catalog?: ClimateCatalog,
): ClimateRegime {
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('year index must be a non-negative safe integer');
  }
  if (yearIndex === 0) return 'neutral';
  const draw = uniform(seed, 'weather', yearIndex, 'climate-regime', 0);
  if (catalog !== undefined) {
    let cumulative = 0;
    for (const regime of catalog.regimes) {
      cumulative += Math.max(0, Math.min(1, regime.annual_probability));
      if (draw < cumulative) {
        return regime.kind === 'variable' ? 'neutral' : regime.kind;
      }
    }
    return 'neutral';
  }
  if (draw < 0.12) return 'drought';
  if (draw < 0.24) return 'wet';
  if (draw < 0.34) return 'heat';
  if (draw < 0.45) return 'cool';
  return 'neutral';
}

/** Returns the regime sequence for a multi-year run (mostly neutral anchors). */
export function climateRegimeSequence(
  seed: string,
  years: number,
  catalog?: ClimateCatalog,
): readonly ClimateRegime[] {
  if (!Number.isSafeInteger(years) || years < 0) {
    throw new RangeError('years must be a non-negative safe integer');
  }
  const out: ClimateRegime[] = [];
  for (let yearIndex = 0; yearIndex < years; yearIndex += 1) {
    out.push(climateRegimeForYear(seed, yearIndex, catalog));
  }
  return out;
}

/** Duration bands and weather shifts for each deterministic regime. */
const CLIMATE_REGIME_SHAPE: Readonly<
  Record<
    ClimateRegime,
    {
      readonly minYears: number;
      readonly maxYears: number;
      readonly precipitationMultiplier: number;
      readonly temperatureDeltaC: number;
      readonly growingSeasonShiftDays: number;
    }
  >
> = {
  neutral: {
    minYears: 2,
    maxYears: 5,
    precipitationMultiplier: 1,
    temperatureDeltaC: 0,
    growingSeasonShiftDays: 0,
  },
  drought: {
    minYears: 1,
    maxYears: 4,
    precipitationMultiplier: 0.7,
    temperatureDeltaC: 1.5,
    growingSeasonShiftDays: -7,
  },
  wet: {
    minYears: 1,
    maxYears: 3,
    precipitationMultiplier: 1.35,
    temperatureDeltaC: -0.5,
    growingSeasonShiftDays: 5,
  },
  heat: {
    minYears: 1,
    maxYears: 2,
    precipitationMultiplier: 0.9,
    temperatureDeltaC: 2.5,
    growingSeasonShiftDays: 10,
  },
  cool: {
    minYears: 1,
    maxYears: 3,
    precipitationMultiplier: 1.1,
    temperatureDeltaC: -2,
    growingSeasonShiftDays: -4,
  },
};

/** Builds a persisted regime record for a crop year from the weather stream. */
function climateRegimeStateForYear(
  seed: string,
  yearIndex: number,
  catalog?: ClimateCatalog,
): ClimateRegimeState {
  const kind = climateRegimeForYear(seed, yearIndex, catalog);
  const definition: ClimateRegimeDefinition | undefined = catalog?.regimes.find(
    (regime) => regime.kind === kind,
  );
  const fallback = CLIMATE_REGIME_SHAPE[kind];
  const shape =
    definition === undefined
      ? fallback
      : {
          minYears: definition.min_years,
          maxYears: definition.max_years,
          precipitationMultiplier: definition.precipitation_multiplier,
          temperatureDeltaC: definition.temperature_delta_c,
          growingSeasonShiftDays: definition.growing_season_shift_days,
        };
  const durationDraw = uniform(
    seed,
    'weather',
    yearIndex,
    'climate-duration',
    0,
  );
  const duration =
    shape.minYears +
    Math.min(
      shape.maxYears - shape.minYears,
      Math.floor(durationDraw * (shape.maxYears - shape.minYears + 1)),
    );
  const severity =
    Math.round(
      (0.6 + 0.4 * uniform(seed, 'weather', yearIndex, 'climate-severity', 0)) *
        1000,
    ) / 1000;
  return {
    id: `CLIMATE-${yearIndex}`,
    regimeId: definition?.id ?? `climate-${kind}`,
    kind,
    startedYearIndex: yearIndex,
    startedDay: 1,
    endsYearIndex: yearIndex + duration - 1,
    endsDay: 365,
    severity,
    precipitationMultiplier: shape.precipitationMultiplier,
    temperatureDeltaC: shape.temperatureDeltaC,
    growingSeasonShiftDays: shape.growingSeasonShiftDays,
  };
}

/**
 * Advances persisted multi-year climate state. Year zero stays absent so the
 * canonical opening state and opening hashes are unchanged; from year one the
 * regime is written once and rolled into bounded history when it expires.
 */
export function advanceClimateState(
  climate: ClimateState | undefined,
  clock: SimClock,
  seed: string,
  catalog?: ClimateCatalog,
): ClimateState | undefined {
  const active = climate?.regime;
  const activeStillRunning =
    active !== undefined &&
    !(
      active.endsYearIndex < clock.yearIndex ||
      (active.endsYearIndex === clock.yearIndex && active.endsDay < clock.day)
    );
  if (activeStillRunning) return climate;
  if (clock.yearIndex === 0 && active === undefined) return climate;
  const nextRegime = climateRegimeStateForYear(seed, clock.yearIndex, catalog);
  const history =
    active === undefined
      ? (climate?.history ?? [])
      : [...(climate?.history ?? []), active].slice(-12);
  return {
    regime: nextRegime,
    ...(history.length === 0 ? {} : { history }),
    lastUpdateYearIndex: clock.yearIndex,
    lastUpdateDay: clock.day,
  };
}

/**
 * Canonical climate tick system (runs before the scheduler). It rolls the
 * persisted regime with the post-tick clock: `runTick` advances the clock
 * before running systems, so `state.clock` already reflects the tick being
 * completed. Rolling here — rather than only in agronomy, which runs after
 * the scheduler asserts invariants — keeps an expired regime from reaching
 * the scheduler on the tick that crosses a regime boundary.
 */
export function createClimateSystem(catalog?: ClimateCatalog): TickSystem {
  return {
    name: 'climate',
    run: (state, context) => {
      const seed =
        typeof context.seed === 'string' ? context.seed : 'farmbench';
      const climate = advanceClimateState(
        state.climate,
        state.clock,
        seed,
        catalog,
      );
      if (climate === undefined || climate === state.climate) return state;
      return { ...state, climate };
    },
  };
}

/** Applies a persistent climate regime to one day of regional weather. */
export function applyClimateRegime(
  weather: DailyWeather,
  regime: ClimateRegime,
): DailyWeather {
  let tMinC = weather.tMinC;
  let tMaxC = weather.tMaxC;
  let precipMm = weather.precipMm;
  let et0Mm = weather.et0Mm;
  switch (regime) {
    case 'drought':
      tMinC += 0.5;
      tMaxC += 2;
      precipMm *= 0.35;
      et0Mm *= 1.25;
      break;
    case 'wet':
      tMinC += 0.5;
      tMaxC -= 1;
      precipMm *= 1.45;
      et0Mm *= 0.9;
      break;
    case 'heat':
      tMinC += 2;
      tMaxC += 4;
      precipMm *= 0.8;
      et0Mm *= 1.3;
      break;
    case 'cool':
      tMinC -= 2;
      tMaxC -= 3;
      precipMm *= 1.1;
      et0Mm *= 0.85;
      break;
    case 'neutral':
      break;
  }
  return {
    ...weather,
    tMinC: Math.round(tMinC * 10) / 10,
    tMaxC: Math.round(tMaxC * 10) / 10,
    precipMm: Math.max(0, Math.round(precipMm * 10) / 10),
    et0Mm: Math.max(0.1, Math.round(et0Mm * 10) / 10),
  };
}

/** Probability that a low-lying field collects a damaging frost pocket. */
export function frostPocketRisk(input: {
  readonly relativeElevationM: number;
  readonly frostPocketOffsetC?: number;
  readonly soilSaturation?: number;
}): number {
  if (!Number.isFinite(input.relativeElevationM)) {
    throw new RangeError('relative elevation must be finite');
  }
  const low = Math.max(0, -input.relativeElevationM);
  const pocket = Math.max(0, input.frostPocketOffsetC ?? 0);
  const wet = Math.max(0, Math.min(1, input.soilSaturation ?? 0));
  return Math.max(0, Math.min(1, low / 10 + pocket / 6 + wet * 0.2));
}

/** Structured frost harvest gate exchanged between weather callers. */
export interface FrostHarvestGate {
  readonly gated: boolean;
  readonly requiresOverride: boolean;
  readonly qualityRisk: number;
  readonly warnings: readonly string[];
}

/**
 * Forecast-aware harvest frost gate for tender crops (helper
 * only). Lifting frost-damaged tubers/beans/pods into the bin discounts the
 * grade instead of killing a stand, so the gate warns with an explicit
 * override and a bounded quality risk rather than blocking the pass. Shares
 * the planting gate's tender list and 2 C trigger. Wiring into harvest
 * creation belongs to the harvest owner (seam request).
 */
export function frostHarvestGate(input: {
  readonly cropId: string;
  readonly forecastMinC?: number;
  readonly override?: boolean;
}): FrostHarvestGate {
  if (!FROST_TENDER_CROPS.includes(input.cropId)) {
    return {
      gated: false,
      requiresOverride: false,
      qualityRisk: 0,
      warnings: [],
    };
  }
  const forecast = input.forecastMinC ?? 5;
  if (!Number.isFinite(forecast)) {
    throw new RangeError('forecast minimum temperature must be finite');
  }
  if (forecast > 2) {
    return {
      gated: false,
      requiresOverride: false,
      qualityRisk: 0,
      warnings: [],
    };
  }
  const severe = forecast <= 0;
  const qualityRisk = severe ? 0.4 : 0.15;
  if (input.override === true) {
    return {
      gated: true,
      requiresOverride: false,
      qualityRisk,
      warnings: ['frost_override:harvested_into_forecast_frost_grade_at_risk'],
    };
  }
  return {
    gated: true,
    requiresOverride: true,
    qualityRisk,
    warnings: [
      severe
        ? 'frost_gate:freeze_forecast_harvest_requires_explicit_override'
        : 'frost_gate:frost_forecast_harvest_requires_explicit_override',
    ],
  };
}

/** Deterministic field centroid derived from a stable field id. */
export function fieldLocationFromId(fieldId: string): FieldLocation {
  if (fieldId.length === 0) {
    throw new RangeError('fieldId must not be empty');
  }
  let hash = 2166136261;
  for (let index = 0; index < fieldId.length; index += 1) {
    hash = Math.imul(hash ^ fieldId.charCodeAt(index), 16777619) >>> 0;
  }
  return {
    xM: (hash % 10_000) - 5_000,
    yM: (Math.floor(hash / 10_000) % 10_000) - 5_000,
  };
}

/**
 * Hail swath intensity for a field on a given storm day. The swath is a
 * seeded banded footprint oriented along the storm motion; fields outside the
 * band stay undamaged, so two fields kilometres apart do not share a hit.
 * Returns 0..1 where 0 = no hail.
 */
export function hailSwathIntensity(input: {
  readonly seed: string;
  readonly day: number;
  readonly fieldId: string;
  readonly windDirectionDeg?: number;
  readonly swathWidthM?: number;
  readonly locationM?: FieldLocation;
}): number {
  if (!Number.isSafeInteger(input.day) || input.day < 1 || input.day > 365) {
    throw new RangeError('day must be between 1 and 365');
  }
  if (input.fieldId.length === 0) {
    throw new RangeError('fieldId must not be empty');
  }
  const width = Math.max(50, input.swathWidthM ?? 600);
  const location = input.locationM ?? fieldLocationFromId(input.fieldId);
  const direction = ((input.windDirectionDeg ?? 90) * Math.PI) / 180;
  const alongX = Math.cos(direction);
  const alongY = Math.sin(direction);
  // Seeded band offset perpendicular to the storm track and along-track
  // position; the geometry is replayed deterministically for a seed/day.
  const perpendicularOffset =
    (uniform(input.seed, 'weather', input.day, 'hail-swath', 0) - 0.5) * 6_000;
  const alongOffset =
    (uniform(input.seed, 'weather', input.day, 'hail-swath', 1) - 0.5) * 20_000;
  const relativeX =
    location.xM - alongOffset * alongX + perpendicularOffset * -alongY;
  const relativeY =
    location.yM - alongOffset * alongY + perpendicularOffset * alongX;
  const perpendicular = Math.abs(relativeX * -alongY + relativeY * alongX);
  if (perpendicular > width / 2) return 0;
  if (perpendicular > width) return 0;
  const bandStrength = 1 - perpendicular / (width / 2);
  const core = uniform(input.seed, 'weather', input.day, 'hail-swath', 2);
  return Math.max(
    0,
    Math.min(1, (0.35 + 0.65 * bandStrength) * (0.5 + 0.5 * core)),
  );
}

/** Applies optional hail exposure to a field's regional storm intensity. */
export function hailDamageForField(input: {
  readonly regionalIntensity: number;
  readonly swathIntensity: number;
  readonly hailRiskMultiplier?: number;
}): number {
  const regional = Math.max(0, Math.min(1, input.regionalIntensity));
  const swath = Math.max(0, Math.min(1, input.swathIntensity));
  const multiplier = Math.max(0, input.hailRiskMultiplier ?? 1);
  return Math.max(0, Math.min(1, regional * swath * multiplier));
}

/** Angular difference between two compass bearings in degrees (0..180). */
function bearingDifferenceDeg(left: number, right: number): number {
  const difference = Math.abs(((left - right) % 360) + 360) % 360;
  return difference > 180 ? 360 - difference : difference;
}

/**
 * Fraction of spray droplets landing on a target from a source, using full
 * wind/direction/distance/buffer geometry. Winds blowing away from the target
 * or a target inside the label setback receive nothing.
 */
export function driftDepositionFactor(input: {
  readonly windMs: number;
  readonly windDirectionDeg: number;
  readonly sourceM: FieldLocation;
  readonly targetM: FieldLocation;
  readonly bufferM: number;
  readonly maxDistanceM?: number;
}): number {
  if (!Number.isFinite(input.windMs) || input.windMs < 0) {
    throw new RangeError('wind speed must be finite and non-negative');
  }
  if (!Number.isFinite(input.bufferM) || input.bufferM < 0) {
    throw new RangeError('buffer must be finite and non-negative');
  }
  const dx = input.targetM.xM - input.sourceM.xM;
  const dy = input.targetM.yM - input.sourceM.yM;
  const distance = Math.hypot(dx, dy);
  if (distance <= input.bufferM || distance === 0) return 0;
  const targetBearing =
    (((90 - (Math.atan2(dy, dx) * 180) / Math.PI) % 360) + 360) % 360;
  const alignment = bearingDifferenceDeg(targetBearing, input.windDirectionDeg);
  if (alignment > 60) return 0;
  const directional = Math.cos((alignment * Math.PI) / 180) ** 2;
  const maxDistance = Math.max(distance, input.maxDistanceM ?? 2_000);
  const distanceDecay = Math.max(0, 1 - distance / maxDistance);
  const windPush = Math.min(1, input.windMs / 12);
  return Math.max(
    0,
    Math.min(1, directional * distanceDecay * (0.4 + 0.6 * windPush)),
  );
}

/** Label setback needed given wind speed: more wind, wider no-spray buffer. */
export function driftSetbackDistanceM(input: {
  readonly baseBufferM: number;
  readonly windMs: number;
}): number {
  if (!Number.isFinite(input.baseBufferM) || input.baseBufferM < 0) {
    throw new RangeError('base buffer must be finite and non-negative');
  }
  if (!Number.isFinite(input.windMs) || input.windMs < 0) {
    throw new RangeError('wind speed must be finite and non-negative');
  }
  return Math.round(input.baseBufferM + Math.max(0, input.windMs - 5) * 6);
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

/**
 * Applies a persisted multi-year climate regime record to one day of weather.
 * Missing fields default to neutral so partial regime records are safe.
 */
export function applyClimateRegimeState(
  weather: DailyWeather,
  regime: {
    readonly precipitationMultiplier?: number;
    readonly temperatureDeltaC?: number;
    readonly growingSeasonShiftDays?: number;
    readonly severity?: number;
  },
): DailyWeather {
  const precipMultiplier = Math.max(0, regime.precipitationMultiplier ?? 1);
  const tempDelta = Math.max(-15, Math.min(15, regime.temperatureDeltaC ?? 0));
  const severity = Math.max(0, Math.min(1, regime.severity ?? 1));
  const appliedDelta = tempDelta * severity;
  const appliedPrecip = 1 + (precipMultiplier - 1) * severity;
  return {
    ...weather,
    tMinC: Math.round((weather.tMinC + appliedDelta * 0.5) * 10) / 10,
    tMaxC: Math.round((weather.tMaxC + appliedDelta) * 10) / 10,
    precipMm: Math.max(
      0,
      Math.round(weather.precipMm * appliedPrecip * 10) / 10,
    ),
  };
}

/**
 * Single source of truth for daily weather with the year's climate regime
 * applied — the exact resolution agronomy uses, shared by every subsystem.
 *
 * A persisted state regime wins when present (multi-year spells outlive the
 * calendar year); otherwise the deterministic per-year regime applies. Year
 * zero stays neutral, so baseline scenarios and replay goldens are unchanged.
 */
export function weatherForRunDay(input: {
  readonly seed: string;
  readonly climate: ClimateState | undefined;
  readonly yearIndex: number;
  readonly day: number;
}): DailyWeather {
  const regional = dailyWeather(input.seed, input.day);
  const regime = input.climate?.regime;
  if (regime === undefined) {
    return applyClimateRegime(
      regional,
      climateRegimeForYear(input.seed, input.yearIndex),
    );
  }
  return applyClimateRegimeState(regional, regime);
}

/** Shock types that can be stacked into a compound disaster campaign. */
export type CompoundDisasterKind =
  | 'derecho'
  | 'flood'
  | 'drought'
  | 'heat_wave'
  | 'power_outage'
  | 'price_spike'
  | 'fuel_shortage';

/** One scheduled shock in a compound campaign. */
export interface CompoundDisasterStep {
  readonly kind: CompoundDisasterKind;
  /** Days after campaign start when the shock lands. */
  readonly offsetDays: number;
  readonly durationDays: number;
  /** Severity 0..1. */
  readonly severity: number;
  readonly note?: string;
}

/** A scripted multi-event crisis with phased recovery pressure. */
export interface CompoundDisasterCampaign {
  readonly id: string;
  readonly name: string;
  readonly steps: readonly CompoundDisasterStep[];
}

/** Built-in compound disaster campaigns, all provisional magnitudes. */
export const COMPOUND_DISASTER_CAMPAIGNS: Readonly<
  Record<string, CompoundDisasterCampaign>
> = {
  derecho_recovery: {
    id: 'derecho_recovery',
    name: 'Derecho, outage and market spike',
    steps: [
      {
        kind: 'derecho',
        offsetDays: 0,
        durationDays: 1,
        severity: 0.9,
        note: 'wind and hail flatten crops and damage structures',
      },
      {
        kind: 'power_outage',
        offsetDays: 0,
        durationDays: 3,
        severity: 0.8,
        note: 'grain fans, wells and shop tools lose power',
      },
      {
        kind: 'flood',
        offsetDays: 1,
        durationDays: 2,
        severity: 0.7,
        note: 'debris and field flooding stall cleanup',
      },
      {
        kind: 'price_spike',
        offsetDays: 2,
        durationDays: 7,
        severity: 0.6,
        note: 'scarcity bids up grain and inputs',
      },
    ],
  },
  wet_spring_chain: {
    id: 'wet_spring_chain',
    name: 'Wet spring, flood and replant squeeze',
    steps: [
      {
        kind: 'flood',
        offsetDays: 0,
        durationDays: 4,
        severity: 0.75,
      },
      {
        kind: 'fuel_shortage',
        offsetDays: 2,
        durationDays: 5,
        severity: 0.4,
      },
      {
        kind: 'power_outage',
        offsetDays: 3,
        durationDays: 3,
        severity: 0.6,
        note: 'storm damage keeps the well pump and dryer dark',
      },
    ],
  },
};

/** Resolves a campaign's chronological shock windows from a start day. */
export function compoundDisasterSchedule(
  campaignId: string,
  startDay = 1,
): readonly {
  readonly kind: CompoundDisasterKind;
  readonly startDay: number;
  readonly endDay: number;
  readonly severity: number;
  readonly note?: string;
}[] {
  if (!Number.isInteger(startDay) || startDay < 1 || startDay > 365) {
    throw new RangeError('campaign start day must be an integer within 1-365');
  }
  const campaign = COMPOUND_DISASTER_CAMPAIGNS[campaignId];
  if (campaign === undefined) {
    throw new RangeError(`unknown compound disaster campaign: ${campaignId}`);
  }
  return campaign.steps
    .map((step) => ({
      kind: step.kind,
      startDay: startDay + step.offsetDays,
      endDay: startDay + step.offsetDays + step.durationDays - 1,
      severity: Math.max(0, Math.min(1, step.severity)),
      ...(step.note === undefined ? {} : { note: step.note }),
    }))
    .sort(
      (left, right) =>
        left.startDay - right.startDay ||
        compareCodeUnits(left.kind, right.kind),
    );
}

/** Shocks active on a given crop-year day. */
export function activeCompoundDisasters(
  campaignId: string,
  startDay: number,
  day: number,
): ReturnType<typeof compoundDisasterSchedule> {
  if (!Number.isInteger(day) || day < 1 || day > 365) {
    throw new RangeError('day must be an integer within 1-365');
  }
  return compoundDisasterSchedule(campaignId, startDay).filter(
    (step) => day >= step.startDay && day <= step.endDay,
  );
}
