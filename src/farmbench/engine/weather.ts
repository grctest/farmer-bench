/** Generates deterministic daily and field-local weather from run coordinates. */
import type {
  ClimateCatalog,
  ClimateRegimeDefinition,
} from '../catalog/schemas.ts';

import {
  calendarDateFromRunDay,
  DAYS_PER_CROP_YEAR,
  daysInMonth,
  janDayOfYearFromRunDay,
  monthDayToOrdinal,
  runDayFromCalendarDate,
  seasonForRunDay,
} from '../core/calendar.ts';

export {
  convectiveRainCorrelation,
  PRECIPITATION_GAMMA,
  WET_DRY_MARKOV,
} from './calibrated-weather.ts';

import { bernoulli, normal, uniform } from '../core/rng.ts';
import {
  DRIFT_MIN_WIND_MS,
  downwindBearingDeg,
} from './application-constraints.ts';
import {
  AMES_ANCHOR,
  amesSolarAnchorGapMm,
  assertSpatialWeatherCorrelationFloors,
  convectiveRainCorrelation,
  DEFAULT_ENABLED_EXTREME_PACK,
  extremeAnnualProbability,
  extremeEnabled,
  gammaPrecipMm,
  isWhiplashSequence,
  type MeteorologicalSeason,
  meteorologicalSeasonForMonth,
  precipitationBandForMonth,
  precipitationGammaMeanMm,
  type WeatherRegime,
  wetDayStationaryProbability,
  wetProbability,
} from './calibrated-weather.ts';
import type { SimClock } from './clock.ts';
import { frostHardinessForCrop, isFrostTenderCrop } from './frost-hardiness.ts';
import { variableRegimeEnabledFor } from './run-config.ts';
import type {
  ClimateRegimeState,
  ClimateState,
  FieldState,
} from './state/types.ts';
import { systemSeed } from './system-seed.ts';
import type { TickSystem } from './tick.ts';
import { enableWorkWindows } from './work-windows.ts';

// @lat: [[crops#Crops and soil#Orchard and perennial husbandry#Frost, cooler, and lot settlement]]
/**
 * Single frost-hardiness authority (°C): re-exported from `frost-hardiness.ts`
 * (a leaf module) so `weather` and `water-rights` share one table without a
 * circular import. Extend that table instead of adding a per-crop switch.
 */
export {
  DEFAULT_FROST_HARDINESS_C,
  FROST_CROP_HARDINESS_C,
  frostHardinessForCrop,
  isFrostTenderCrop,
} from './frost-hardiness.ts';

/**
 * Dormant-wood hardiness (°C) for orchard/vine/strawberry crops outside their
 * bloom frost-risk season. Provisional and deliberately far below the bloom
 * entries: a dormant tree is not a blooming tree, so the −1/−2 °C bloom row must
 * not price a mid-winter night as bloom injury.
 */
export const DORMANT_WOOD_HARDINESS_C = -15;

/** Crops whose published hardiness entry is a bloom-time threshold. */
export const FROST_BLOOM_HARDINESS_CROP_IDS: ReadonlySet<string> = new Set([
  'apple',
  'grape',
  'peach',
  'cherry',
  'strawberry',
]);

/**
 * Season-scoped hardiness for a crop on a crop-year run day. Ordinary crops use
 * the table value unchanged; bloom-hardiness crops use it only in spring (their
 * frost-risk/bloom window) and dormant-wood hardiness the rest of the year.
 * Consumers that price winter injury should read this instead of the raw table
 * so a dormant stand is not graded at its bloom threshold.
 */
export function frostHardinessForRunDay(
  cropId: string,
  runDay: number,
): number {
  const base = frostHardinessForCrop(cropId);
  if (!FROST_BLOOM_HARDINESS_CROP_IDS.has(cropId)) return base;
  return seasonForRunDay(runDay) === 'spring' ? base : DORMANT_WOOD_HARDINESS_C;
}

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
  /**
   * Direction the wind comes from (meteorological "from" bearing), degrees
   * clockwise from north (0=N). Every drift authority reads the downwind
   * bearing through `downwindBearingDeg`, never this value directly.
   */
  readonly windDirectionDeg: number;
  /**
   * Daily-mean relative humidity in percent (0..100). Deterministic
   * generator output (provisional diurnal model, pending M13-10 review);
   * consumers must tolerate legacy days that omit it via the neutral
   * fallback (`NEUTRAL_RELATIVE_HUMIDITY_PCT`).
   */
  readonly relativeHumidityPct: number;
  /** True when the calibrated wet/dry Markov chain puts this day in a wet spell. */
  readonly isWetDay?: boolean;
  /** Previous day's wet/dry state from the Markov chain. */
  readonly previousDayWet?: boolean;
  /** Consecutive wet days ending today (0 on a dry day). */
  readonly wetStreakDays?: number;
  /** Consecutive dry days ending today (0 on a wet day). */
  readonly dryStreakDays?: number;
  /** Meteorological season used for the day's wet/dry transition. */
  readonly meteorologicalSeason?: MeteorologicalSeason;
  /** Calibrated probability that the following day is wet. */
  readonly pWetTomorrow?: number;
  /** Convective-cell intensity (0..1) sampled for this day's spatial rain. */
  readonly convectiveCellIntensity?: number;
}

/** Neutral relative humidity (%) used when a weather day carries no RH reading. */
export const NEUTRAL_RELATIVE_HUMIDITY_PCT = 65;

/** Microclimate profile persisted on a field, authored by scenario/tool owners. */
declare module './state/types.ts' {
  interface FieldState {
    readonly microclimate?: FieldWeatherProfile;
    readonly rainMmLast24h?: number;
    readonly rainMmLast48h?: number;
    readonly seasonPrecipMm?: number;
  }
}

/** Advances a field's realized-rain accumulators by one day of field rain. */
export function nextFieldRainAccumulator(
  field: FieldState,
  precipMm: number,
): {
  readonly rainMmLast24h: number;
  readonly rainMmLast48h: number;
  readonly seasonPrecipMm: number;
} {
  if (!Number.isFinite(precipMm) || precipMm < 0) {
    throw new RangeError('field precipitation must be finite and non-negative');
  }
  return {
    rainMmLast24h: Math.round(precipMm * 10) / 10,
    rainMmLast48h:
      Math.round(((field.rainMmLast24h ?? 0) + precipMm) * 10) / 10,
    seasonPrecipMm:
      Math.round(((field.seasonPrecipMm ?? 0) + precipMm) * 10) / 10,
  };
}

/** Enabled calibrated extreme ids, persisted by run config owners. */
declare module './state/advanced-systems-state.ts' {
  interface ClimateState {
    readonly enabledExtremePack?: readonly string[];
    /** Seeded summer heat-spike draw toggle; false cancels the spike. */
    readonly heatSpikeEnabled?: boolean;
  }
}

// @lat: [[weather#Weather and climate#Forecasts]]
/** Structured forecast interval exchanged between weather callers. */
export interface ForecastInterval {
  readonly variable?: WeatherForecastVariable;
  readonly p10: number;
  readonly p50: number;
  readonly p90: number;
}

/**
 * Interval identity for weather-only forecast bands. Kept distinct from the
 * price-inclusive submission vocabulary in `engine/info-state.ts`.
 */
export type WeatherForecastVariable = keyof WeatherForecast['confidence'];

/**
 * Advisory basis stamped on forecast-typed observation fields (F-01-01 High).
 * Settlement reads executed `dailyWeather`, never a forecast; any published
 * forecast field must carry this basis together with `settlementInput: false`.
 * Owner: engine/weather.ts. Sync: observe.ts calls the assertion below before
 * it declares an observation's settlement basis.
 */
export const FORECAST_ADVISORY_BASIS = 'advisory-forecast' as const;

/**
 * Fails closed when a forecast-typed value is presented as a settlement input.
 * Called from the observation boundary; mutation paths outside this module
 * must keep reading executed weather rather than a forecast object.
 */
export function assertForecastNotSettlementInput(
  value: unknown,
  field: string,
): void {
  if (value === null || typeof value !== 'object') return;
  const record = value as {
    readonly basis?: unknown;
    readonly settlementInput?: unknown;
  };
  if (
    record.basis === FORECAST_ADVISORY_BASIS &&
    record.settlementInput !== false
  ) {
    throw new Error(
      `${field} is forecast-typed (${FORECAST_ADVISORY_BASIS}) and cannot be a settlement input`,
    );
  }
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
    /** Meteorological wind direction ("from" bearing) band; median is the point. */
    readonly windDirectionDeg: ForecastInterval;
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

const TEMPERATURE_PERSISTENCE = 0.65;
const TEMPERATURE_PERSISTENCE_DAYS = 5;
const WET_STATE_CACHE_LIMIT = 64;
/** Per-day probability of a summer heat spike in crop-year months 6-8. */
export const HEAT_SPIKE_PROBABILITY = 0.05;
/** Minimum heat-spike temperature uplift in °C. */
export const HEAT_SPIKE_MIN_UPLIFT_C = 5;
/** Exclusive upper bound on heat-spike temperature uplift in °C. */
export const HEAT_SPIKE_MAX_UPLIFT_C = 9;

/**
 * Per-day summer heat-spike probability for one climate regime kind.
 * Purpose: a hot or drought year is genuinely spikier than a cool year, while
 * the neutral draw stays at the published base probability.
 */
export function heatSpikeProbabilityForRegime(
  kind: string | undefined,
): number {
  switch (kind) {
    case 'heat':
      return 0.1;
    case 'drought':
      return 0.07;
    case 'wet':
      return 0.04;
    case 'cool':
      return 0.03;
    default:
      return HEAT_SPIKE_PROBABILITY;
  }
}

/** Published summer heat-spike envelope shared by observation and forecast tools. */
export interface SpikeProbabilityBand {
  readonly probabilityPct: number;
  readonly minUpliftC: number;
  readonly maxUpliftC: number;
  readonly activeMonths: readonly number[];
  readonly basis: string;
  readonly enablingTool: string;
  readonly regimeKind?: string;
  readonly regimeProbabilityPct?: number;
  readonly todayUpliftC?: number;
  readonly heatSpikeEnabled?: boolean;
}
const MAX_DAILY_PRECIP_MM = 150;
const CONVECTIVE_WIND_THRESHOLD_MS = 8;

/** Maps a crop-year day to its corresponding weather month. */
export function weatherMonthForRunDay(day: number): number {
  return calendarDateFromRunDay(day).month;
}

/**
 * Live-normal expected precipitation for one crop-year day, from the monthly
 * normal table the generator draws against. Used so a daily anchor gap compares
 * against the day's own monthly expectation rather than a flat 805/365.
 */
export function liveNormalDailyPrecipMm(day: number): number {
  if (!Number.isSafeInteger(day) || day < 1 || day > DAYS_PER_CROP_YEAR) {
    throw new RangeError(
      `day must be an integer between 1 and ${DAYS_PER_CROP_YEAR}`,
    );
  }
  const month = weatherMonthForRunDay(day);
  const monthlyNormal = MONTHLY_NORMALS[month - 1];
  if (monthlyNormal === undefined) {
    throw new RangeError('invalid month');
  }
  return monthlyNormal.precip / daysInMonth(month);
}

/** One day's resolved calibrated wet/dry Markov state. */
interface DailyWetState {
  readonly wet: boolean;
  readonly previousDayWet: boolean;
  readonly wetStreakDays: number;
  readonly dryStreakDays: number;
  readonly season: MeteorologicalSeason;
  readonly pWetTomorrow: number;
}

const WET_STATE_CACHE = new Map<string, readonly DailyWetState[]>();

/**
 * Cheap deterministic keystream for the wet/dry chain, anchored to one draw on
 * the isolated `weather` stream. The Markov chain needs one uniform per day
 * and walking 365 days per call with a full hash each time is too slow for the
 * calibration sweeps; a splitmix32 keystream keeps the chain seeded and replay
 * stable without touching the canonical per-day draws other domains use.
 */
function wetChainUniforms(seed: string): readonly number[] {
  let state =
    Math.floor(uniform(seed, 'weather', 0, 'wet-chain-anchor', 0) * 2 ** 32) >>>
    0;
  const values: number[] = [];
  for (let day = 0; day < DAYS_PER_CROP_YEAR; day += 1) {
    state = (state + 0x9e37_79b9) >>> 0;
    let mixedWord = state;
    mixedWord = Math.imul(mixedWord ^ (mixedWord >>> 16), 0x21f0_aaad);
    mixedWord = Math.imul(mixedWord ^ (mixedWord >>> 15), 0x735a_2d97);
    values.push(((mixedWord ^ (mixedWord >>> 15)) >>> 0) / 2 ** 32);
  }
  return values;
}

/**
 * Resolves the whole season's two-state wet/dry chain for a seed. The chain is
 * seeded on the isolated `weather` stream with its own phase, so existing
 * temperature/inventory draws stay bit-identical. Memoized because each day's
 * state depends on every prior day and the season is at most 365 days long.
 */
function dailyWetStatesForSeed(
  seed: string,
  regime: WeatherRegime,
): readonly DailyWetState[] {
  const key = `${seed}:${regime}`;
  const cached = WET_STATE_CACHE.get(key);
  if (cached !== undefined) return cached;
  const uniforms = wetChainUniforms(seed);
  const states: DailyWetState[] = [];
  let previousDayWet = false;
  for (let day = 1; day <= DAYS_PER_CROP_YEAR; day += 1) {
    const season = meteorologicalSeasonForMonth(weatherMonthForRunDay(day));
    const pWet = wetProbability(season, previousDayWet, regime);
    const wet = (uniforms[day - 1] ?? 0) < pWet;
    const prior = states[day - 2];
    states.push({
      wet,
      previousDayWet,
      wetStreakDays: wet && prior?.wet ? prior.wetStreakDays + 1 : wet ? 1 : 0,
      dryStreakDays:
        !wet && prior !== undefined && !prior.wet
          ? prior.dryStreakDays + 1
          : !wet
            ? 1
            : 0,
      season,
      pWetTomorrow: wetProbability(season, wet, regime),
    });
    previousDayWet = wet;
  }
  if (WET_STATE_CACHE.size >= WET_STATE_CACHE_LIMIT) {
    const oldest = WET_STATE_CACHE.keys().next();
    if (!oldest.done) WET_STATE_CACHE.delete(oldest.value);
  }
  WET_STATE_CACHE.set(key, states);
  return states;
}

// @lat: [[environmental-systems#Environmental systems#Environmental readiness integration]]
/** Resolves one day's calibrated Markov state. */
export function wetStateForDay(
  seed: string,
  day: number,
  regime: WeatherRegime = 'normal',
): DailyWetState {
  if (!Number.isSafeInteger(day) || day < 1 || day > DAYS_PER_CROP_YEAR) {
    throw new RangeError(`day must be between 1 and ${DAYS_PER_CROP_YEAR}`);
  }
  const state = dailyWetStatesForSeed(seed, regime)[day - 1];
  if (state === undefined) throw new RangeError('invalid day');
  return state;
}

/**
 * Half-extent in metres of the daily convective-cell centroid draw.
 * Owner: engine/weather.ts. Sync: metres; the uniform sample is centred on 0
 * and multiplied by this extent for both x and y; frozen for comparability.
 */
const CONVECTIVE_CELL_HALF_EXTENT_M = 10_000;

/** One day's convective-cell centroid/intensity on the shared weather stream. */
export interface ConvectiveCell {
  readonly xM: number;
  readonly yM: number;
  readonly intensity: number;
}

/** One day's convective-cell centroid/intensity on the shared weather stream. */
export function convectiveCellForDay(
  seed: string,
  day: number,
): ConvectiveCell {
  const xM =
    (uniform(seed, 'weather', day, 'convective-cell', 0) - 0.5) *
    CONVECTIVE_CELL_HALF_EXTENT_M;
  const yM =
    (uniform(seed, 'weather', day, 'convective-cell', 1) - 0.5) *
    CONVECTIVE_CELL_HALF_EXTENT_M;
  const intensity = uniform(seed, 'weather', day, 'convective-cell', 2);
  return { xM, yM, intensity };
}

/** Expected cloud attenuation folded into the anchor-normalized solar path. */
const CLOUD_FACTOR_MEAN = 0.86;
/** Summer solstice on the Jan-based calendar (June 21, non-leap). */
const SOLAR_SUMMER_SOLSTICE_JAN_DAY = 172;
/** Fractional annual swing of the clear-sky solar envelope around the anchor. */
const SOLAR_SEASONAL_AMPLITUDE = 0.5;

/**
 * Floor on clear-sky solar energy in MJ/m2/day.
 * Owner: engine/weather.ts. Sync: MJ/m2/day; frozen for comparability.
 */
const MIN_CLEAR_SKY_SOLAR_MJ = 2;

/** Clear-sky solar envelope scaled to the Ames annual radiation anchor. */
function clearSkySolarMj(day: number): number {
  const janDay = janDayOfYearFromRunDay(day);
  const seasonal = Math.cos(
    ((2 * Math.PI) / DAYS_PER_CROP_YEAR) *
      (janDay - SOLAR_SUMMER_SOLSTICE_JAN_DAY),
  );
  return Math.max(
    MIN_CLEAR_SKY_SOLAR_MJ,
    AMES_ANCHOR.solarMjPerM2PerDay * (1 + SOLAR_SEASONAL_AMPLITUDE * seasonal),
  );
}

/**
 * Generates the base daily weather path; pure function of (seed, day).
 * This is the base climate draw only: the seeded summer heat spike and the
 * climate regime are layered on by `applySeededHeatSpike` through
 * `applyClimateRegime` / `applyClimateRegimeState`, which
 * `weatherForRunDay` resolves for every read path.
 */
export function dailyWeather(
  seed: string,
  day: number,
  regime: WeatherRegime = 'normal',
  yearIndex = 0,
): DailyWeather {
  if (day < 1 || day > DAYS_PER_CROP_YEAR) {
    throw new RangeError(`day must be between 1 and ${DAYS_PER_CROP_YEAR}`);
  }
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('year index must be a non-negative safe integer');
  }
  // Year 0 keeps the original (seed, day) stream coordinates so one-season
  // golden weather stays bit-identical; later years draw a fresh season.
  const streamSeed =
    yearIndex === 0 ? seed : `${seed}\u0000weather-year:${yearIndex}`;
  const month = weatherMonthForRunDay(day);
  const monthlyNormal = MONTHLY_NORMALS[month - 1];
  const monthLength = daysInMonth(month);
  if (monthlyNormal === undefined) {
    throw new RangeError('invalid month');
  }
  const u1 = uniform(streamSeed, 'weather', day, 'day', 0);
  const u3 = uniform(streamSeed, 'weather', day, 'day', 2);
  const u4 = uniform(streamSeed, 'weather', day, 'day', 3);
  const tMean = (monthlyNormal.tMin + monthlyNormal.tMax) / 2;
  const commonTemperatureOffset = persistentTemperatureOffset(
    streamSeed,
    day,
    u4,
  );
  const tMaxC = monthlyNormal.tMax + commonTemperatureOffset + (u1 - 0.5) * 2;
  const tMinC = monthlyNormal.tMin + commonTemperatureOffset + (u3 - 0.5) * 2;
  const wetState = wetStateForDay(streamSeed, day, regime);
  const band = precipitationBandForMonth(month);
  const bandExpectedMm =
    wetDayStationaryProbability(wetState.season) *
    precipitationGammaMeanMm(band);
  const amountScale =
    bandExpectedMm === 0
      ? 1
      : Math.max(
          0.2,
          Math.min(3, monthlyNormal.precip / monthLength / bandExpectedMm),
        );
  const precipMm = wetState.wet
    ? Math.min(
        MAX_DAILY_PRECIP_MM,
        Math.round(gammaPrecipMm(band, streamSeed, day) * amountScale * 10) /
          10,
      )
    : 0;
  const et0Mm = Math.max(0.5, (tMean + 10) / 5 + 0.5 * u1);
  const cloudFactor =
    1 -
    0.45 * Math.min(1, precipMm / 12) -
    0.15 * uniform(streamSeed, 'weather', day, 'solar-cloud', 0);
  const solarMj = Math.max(
    2,
    Math.round(
      ((clearSkySolarMj(day) * cloudFactor) / CLOUD_FACTOR_MEAN) * 10,
    ) / 10,
  );
  const cell = convectiveCellForDay(streamSeed, day);
  const convectiveGust =
    wetState.wet && cell.intensity > 0.55
      ? 1 + (cell.intensity - 0.55) * 14
      : 0;
  const windMs =
    Math.round(
      Math.max(
        0,
        2 + 3 * uniform(streamSeed, 'weather', day, 'day', 4) + convectiveGust,
      ) * 10,
    ) / 10;
  const windDirectionDeg = Math.round(
    uniform(streamSeed, 'weather', day, 'day', 5) * 360,
  );
  const result: DailyWeather = {
    day,
    tMinC: Math.round(tMinC * 10) / 10,
    tMaxC: Math.round(tMaxC * 10) / 10,
    precipMm,
    et0Mm: Math.round(et0Mm * 10) / 10,
    solarMj,
    windMs,
    windDirectionDeg,
    relativeHumidityPct: relativeHumidityForDay(streamSeed, day, {
      tMinC,
      tMaxC,
      precipMm,
    }),
    isWetDay: wetState.wet,
    previousDayWet: wetState.previousDayWet,
    wetStreakDays: wetState.wetStreakDays,
    dryStreakDays: wetState.dryStreakDays,
    meteorologicalSeason: wetState.season,
    pWetTomorrow: Math.round(wetState.pWetTomorrow * 1000) / 1000,
    convectiveCellIntensity: Math.round(cell.intensity * 1000) / 1000,
  };
  validateDailyWeather(result);
  return result;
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
  if (!Number.isSafeInteger(day) || day < 1 || day > DAYS_PER_CROP_YEAR) {
    throw new RangeError(`day must be between 1 and ${DAYS_PER_CROP_YEAR}`);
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

/**
 * Air temperature for one phase of a weather day. Provisional diurnal model
 * (estimate/low): the minimum holds at night, the morning warms a quarter of
 * the range, the afternoon is the maximum and the evening sits at the mean.
 * Purpose: aeration at night can use cooler air than the daily mean.
 */
export function airTemperatureForPhase(
  weather: { readonly tMinC: number; readonly tMaxC: number },
  phase: 'morning' | 'afternoon' | 'evening' | 'night',
): number {
  if (!Number.isFinite(weather.tMinC) || !Number.isFinite(weather.tMaxC)) {
    throw new RangeError('phase air needs finite temperatures');
  }
  const range = Math.max(0, weather.tMaxC - weather.tMinC);
  const value =
    phase === 'afternoon'
      ? weather.tMaxC
      : phase === 'evening'
        ? weather.tMinC + range / 2
        : phase === 'morning'
          ? weather.tMinC + range / 4
          : weather.tMinC;
  return Math.round(value * 10) / 10;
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
    weather.day > DAYS_PER_CROP_YEAR
  ) {
    throw new RangeError(
      `weather day must be an integer within 1-${DAYS_PER_CROP_YEAR}`,
    );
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

/** Optional field resolution for a forecast point. */
export interface ForecastFieldOptions {
  readonly fieldId?: string;
  readonly profile?: FieldWeatherProfile;
  readonly climate?: ClimateState | undefined;
  readonly yearIndex?: number;
  readonly climateCatalog?: ClimateCatalog | undefined;
  /** Persisted hazard records so forecasts show an active dome's heat. */
  readonly events?: readonly PersistedWeatherHazard[] | undefined;
  /** Tick the hazard records are settled against. */
  readonly tick?: number | undefined;
}

/** Generates a forecast for a future day with horizon-dependent error. */
export function forecastWeather(
  seed: string,
  targetDay: number,
  horizonDays: number,
  issuedDay: number = targetDay - horizonDays,
  field?: ForecastFieldOptions,
): DailyWeather {
  if (
    !Number.isSafeInteger(targetDay) ||
    targetDay < 1 ||
    targetDay > DAYS_PER_CROP_YEAR
  ) {
    throw new RangeError(
      `targetDay must be between 1 and ${DAYS_PER_CROP_YEAR}`,
    );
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
  const catalog = field?.climateCatalog;
  const hazardOptions = {
    ...(field?.events === undefined ? {} : { events: field.events }),
    ...(field?.tick === undefined ? {} : { tick: field.tick }),
  };
  const truth =
    catalog !== undefined
      ? weatherForField({
          seed,
          ...(field?.climate === undefined ? {} : { climate: field.climate }),
          yearIndex: field?.yearIndex ?? 0,
          day: targetDay,
          fieldId: field?.fieldId ?? 'forecast',
          ...(field?.profile === undefined ? {} : { profile: field.profile }),
          climateCatalog: catalog,
          ...hazardOptions,
        })
      : field?.fieldId === undefined
        ? (weatherForStateRead({
            seed,
            climate: field?.climate,
            yearIndex: field?.yearIndex ?? 0,
            day: targetDay,
            ...hazardOptions,
          }) ?? dailyWeather(seed, targetDay, 'normal', field?.yearIndex ?? 0))
        : weatherForField({
            seed,
            ...(field.climate === undefined ? {} : { climate: field.climate }),
            yearIndex: field.yearIndex ?? 0,
            day: targetDay,
            fieldId: field.fieldId,
            ...(field.profile === undefined ? {} : { profile: field.profile }),
            ...hazardOptions,
          });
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
  // F-10: solar error is an independent draw, not a temps-calibrated proxy.
  const solarNoise =
    normal(seed, 'weather', issuedDay, `forecast-${targetDay}`, 3) *
    errorScale *
    2;
  return {
    day: targetDay,
    tMinC: Math.round((truth.tMinC + tNoise) * 10) / 10,
    tMaxC: Math.round((truth.tMaxC + tNoise) * 10) / 10,
    precipMm: Math.max(0, Math.round((truth.precipMm + pNoise) * 10) / 10),
    et0Mm: Math.max(0.1, Math.round((truth.et0Mm + tNoise * 0.2) * 10) / 10),
    solarMj: Math.max(1, Math.round((truth.solarMj + solarNoise) * 10) / 10),
    windMs: Math.max(0, Math.round((truth.windMs + tNoise * 0.1) * 10) / 10),
    windDirectionDeg: truth.windDirectionDeg,
    relativeHumidityPct:
      Math.round(
        Math.max(0, Math.min(100, truth.relativeHumidityPct + humidityNoise)) *
          10,
      ) / 10,
    ...(truth.isWetDay === undefined ? {} : { isWetDay: truth.isWetDay }),
    ...(truth.previousDayWet === undefined
      ? {}
      : { previousDayWet: truth.previousDayWet }),
    ...(truth.wetStreakDays === undefined
      ? {}
      : { wetStreakDays: truth.wetStreakDays }),
    ...(truth.dryStreakDays === undefined
      ? {}
      : { dryStreakDays: truth.dryStreakDays }),
    ...(truth.meteorologicalSeason === undefined
      ? {}
      : { meteorologicalSeason: truth.meteorologicalSeason }),
    ...(truth.pWetTomorrow === undefined
      ? {}
      : { pWetTomorrow: truth.pWetTomorrow }),
  };
}

/** Returns the point forecast and approximate central 80% error bands. */
export function forecastWeatherWithConfidence(
  seed: string,
  targetDay: number,
  horizonDays: number,
  issuedDay: number = targetDay - horizonDays,
  field?: ForecastFieldOptions,
): WeatherForecast {
  const point = forecastWeather(seed, targetDay, horizonDays, issuedDay, field);
  const temperatureSd = forecastErrorScale(horizonDays) * 5;
  const precipitationSd = forecastErrorScale(horizonDays) * 20;
  const humiditySd = forecastErrorScale(horizonDays) * 30;
  // F-10: the solar band matches the independent solar error draw.
  const solarSd = forecastErrorScale(horizonDays) * 2;
  return {
    targetDay,
    horizonDays,
    point,
    confidence: {
      tMinC: forecastInterval(point.tMinC, temperatureSd, undefined, 'tMinC'),
      tMaxC: forecastInterval(point.tMaxC, temperatureSd, undefined, 'tMaxC'),
      precipMm: forecastInterval(
        point.precipMm,
        precipitationSd,
        0,
        'precipMm',
      ),
      et0Mm: forecastInterval(point.et0Mm, temperatureSd * 0.2, 0.1, 'et0Mm'),
      solarMj: forecastInterval(point.solarMj, solarSd, 1, 'solarMj'),
      windMs: forecastInterval(point.windMs, temperatureSd * 0.1, 0, 'windMs'),
      windDirectionDeg: (() => {
        const halfWidth = forecastErrorScale(horizonDays) * 90;
        const p10 = Math.max(
          0,
          Math.round((point.windDirectionDeg - halfWidth) * 10) / 10,
        );
        const p90 = Math.min(
          360,
          Math.round((point.windDirectionDeg + halfWidth) * 10) / 10,
        );
        return {
          variable: 'windDirectionDeg' as const,
          p10,
          p50: point.windDirectionDeg,
          p90: Math.max(p10, p90),
        };
      })(),
      relativeHumidityPct: forecastInterval(
        point.relativeHumidityPct,
        humiditySd,
        0,
        'relativeHumidityPct',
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

export interface MicroclimateCatalogEntry {
  readonly id: string;
  readonly relativeElevationM: number;
  readonly frostPocketOffsetC: number;
  readonly slopePct: number;
  readonly aspect: 'flat' | 'north' | 'south' | 'east' | 'west';
  readonly hailRiskMultiplier: number;
  readonly drydownRatePctPerDay: number;
}

// @lat: [[environmental-systems#Environmental systems#Weather, physics and reachability]]
export const MICROCLIMATE_CATALOG: readonly MicroclimateCatalogEntry[] = [
  {
    id: 'ridge-south',
    relativeElevationM: 14,
    frostPocketOffsetC: 0.6,
    slopePct: 5,
    aspect: 'south',
    hailRiskMultiplier: 1.2,
    drydownRatePctPerDay: 0.65,
  },
  {
    id: 'low-frost-pocket',
    relativeElevationM: -11,
    frostPocketOffsetC: -2.6,
    slopePct: 2,
    aspect: 'north',
    hailRiskMultiplier: 0.75,
    drydownRatePctPerDay: 0.38,
  },
  {
    id: 'east-draw',
    relativeElevationM: -5,
    frostPocketOffsetC: -1.2,
    slopePct: 3,
    aspect: 'east',
    hailRiskMultiplier: 0.85,
    drydownRatePctPerDay: 0.46,
  },
  {
    id: 'benchmark-loam',
    relativeElevationM: 0,
    frostPocketOffsetC: 0,
    slopePct: 1,
    aspect: 'flat',
    hailRiskMultiplier: 1,
    drydownRatePctPerDay: 0,
  },
  {
    id: 'exposed-west-knoll',
    relativeElevationM: 22,
    frostPocketOffsetC: 0.9,
    slopePct: 7,
    aspect: 'west',
    hailRiskMultiplier: 1.45,
    drydownRatePctPerDay: 0.72,
  },
];

export const FROST_POCKET_OFFSET_LIMIT_C = 3;

// @lat: [[weather#Weather and climate#Field weather#Per-field weather and soil settlement#Field weather, frost, and pipe hazards]]
export function frostPocketOffsetForProfile(
  profile?: FieldWeatherProfile,
): number {
  const pocket = profile?.frostPocketOffsetC ?? 0;
  const elevation = profile?.relativeElevationM ?? 0;
  const boundedPocket = Number.isFinite(pocket)
    ? Math.max(
        -FROST_POCKET_OFFSET_LIMIT_C,
        Math.min(FROST_POCKET_OFFSET_LIMIT_C, pocket),
      )
    : 0;
  const boundedElevation = Number.isFinite(elevation)
    ? Math.max(-50, Math.min(50, elevation))
    : 0;
  return Math.round((boundedPocket + boundedElevation * 0.01) * 100) / 100;
}

const MICROCLIMATE_IDENTITY_LOCATION_SALT = 0x9e37_79b9;

export function locationForMicroclimateIdentity(
  parcelId: string,
  fieldId: string,
): FieldLocation {
  if (fieldId.length === 0) throw new RangeError('fieldId must not be empty');
  const identity = `${parcelId}:${fieldId}`;
  let hash = (2166136261 ^ MICROCLIMATE_IDENTITY_LOCATION_SALT) >>> 0;
  for (let index = 0; index < identity.length; index += 1) {
    hash = Math.imul(hash ^ identity.charCodeAt(index), 16777619) >>> 0;
  }
  return {
    xM: (hash % 10_000) - 5_000,
    yM: (Math.floor(hash / 10_000) % 10_000) - 5_000,
  };
}

export function microclimateForIdentity(
  fieldId: string,
  parcelId: string,
  coherentMicroclimateIdentityEnabled = false,
): FieldWeatherProfile {
  if (fieldId.length === 0) throw new RangeError('fieldId must not be empty');
  const identity = `${parcelId}:${fieldId}`;
  let hash = 2166136261;
  for (let index = 0; index < identity.length; index += 1) {
    hash = Math.imul(hash ^ identity.charCodeAt(index), 16777619) >>> 0;
  }
  // A real field must not hash onto the neutral benchmark slot: the persona's
  // premise is that identical regional weather lands differently on different
  // fields, so every seeded identity draws from the non-neutral catalog slots.
  const seededPool = MICROCLIMATE_CATALOG.filter(
    (candidate) =>
      candidate.relativeElevationM !== 0 ||
      candidate.frostPocketOffsetC !== 0 ||
      candidate.hailRiskMultiplier !== 1 ||
      candidate.drydownRatePctPerDay !== 0,
  );
  const pool = seededPool.length > 0 ? seededPool : MICROCLIMATE_CATALOG;
  const entry = pool[hash % pool.length];
  if (entry === undefined)
    throw new RangeError('microclimate catalog is empty');
  return {
    relativeElevationM: entry.relativeElevationM,
    frostPocketOffsetC: entry.frostPocketOffsetC,
    drydownRatePctPerDay: entry.drydownRatePctPerDay,
    hailRiskMultiplier: entry.hailRiskMultiplier,
    ...(coherentMicroclimateIdentityEnabled
      ? { locationM: locationForMicroclimateIdentity(parcelId, fieldId) }
      : {}),
  };
}

export function microclimateCentroidGapM(field: FieldState): number {
  const location =
    field.microclimate?.locationM ?? fieldLocationFromId(field.id);
  const identity = locationForMicroclimateIdentity(field.parcelId, field.id);
  return (
    Math.round(
      Math.hypot(location.xM - identity.xM, location.yM - identity.yM) * 1000,
    ) / 1000
  );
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
  if (!Number.isSafeInteger(day) || day < 1 || day > DAYS_PER_CROP_YEAR) {
    throw new RangeError(`day must be between 1 and ${DAYS_PER_CROP_YEAR}`);
  }
  if (weather.day !== day) {
    throw new RangeError('weather day must match the requested field day');
  }
  if (fieldId.length === 0) {
    throw new RangeError('fieldId must not be empty');
  }
  const temperatureNoiseDraw = uniform(seed, 'weather', day, fieldId, 0);
  const tempOffset = (temperatureNoiseDraw - 0.5) * 2;
  const location = profile?.locationM ?? fieldLocationFromId(fieldId);
  const cell = convectiveCellForDay(seed, day);
  const distanceKm =
    Math.hypot(location.xM - cell.xM, location.yM - cell.yM) / 1000;
  const correlation = convectiveRainCorrelation(distanceKm);
  const intensityInput = weather.convectiveCellIntensity ?? 0.5;
  const intensity = Number.isFinite(intensityInput)
    ? Math.max(0, Math.min(1, intensityInput))
    : 0.5;
  const convectiveShare = weather.isWetDay === true ? intensity : 0;
  const stratiformShare = 1 - convectiveShare;
  const residual = 0.9 + 0.2 * uniform(seed, 'weather', day, fieldId, 1);
  // Spatial convection footprint: one seeded per-day threshold on r(d)^2 keeps
  // nearby fields in the same storm core while distant fields split wet and
  // dry. The low-intensity stratiform share stays countywide so a gentle
  // frontal day still reaches every field.
  const footprintThreshold = uniform(
    seed,
    'weather',
    day,
    'convective-footprint',
    0,
  );
  const inConvectiveCell = correlation * correlation > footprintThreshold;
  const sharedStratiform = stratiformShare * residual;
  const convectiveTerm = inConvectiveCell
    ? convectiveShare * (0.2 + 1.6 * correlation)
    : 0;
  let precipFactor =
    weather.isWetDay === true
      ? intensity < 0.35 || inConvectiveCell
        ? sharedStratiform + convectiveTerm
        : 0
      : 0;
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
  const precipMm = Math.max(
    0,
    Math.round(weather.precipMm * precipFactor * 10) / 10,
  );
  return {
    ...weather,
    tMinC: Math.round(tMinC * 10) / 10,
    tMaxC: Math.round(tMaxC * 10) / 10,
    precipMm,
    isWetDay: precipMm > 0,
  };
}

/** Bounded per-zone weather drift limits; a zone can never leave the field envelope. */
export const ZONE_WEATHER_TEMP_OFFSET_LIMIT_C = 0.6;
export const ZONE_WEATHER_FROST_OFFSET_LIMIT_C = 0.5;
export const ZONE_WEATHER_PRECIP_FACTOR_LIMIT = 0.15;

/** Deterministic FNV-1a hash of a zone id (stable across ticks and runs). */
function zoneWeatherHash(zoneId: string): number {
  let hash = 2166136261;
  for (let index = 0; index < zoneId.length; index += 1) {
    hash = Math.imul(hash ^ zoneId.charCodeAt(index), 16777619) >>> 0;
  }
  return hash;
}

export interface ZoneWeatherOffset {
  readonly tMinOffsetC: number;
  readonly tMaxOffsetC: number;
  /** Extra frost-pocket shift (negative = colder pocket) applied to the frost floor. */
  readonly frostOffsetC: number;
  readonly precipFactor: number;
}

/**
 * Bounded deterministic per-zone microclimate offset. Purpose: two zones on
 * one field sit on different ground, so the same regional day can land as a
 * frost pocket on one strip and a mild knoll on its neighbour. Owner:
 * engine/weather.ts. Sync: derived only from `zone.id`; nowhere outside the
 * published limits so a zone cannot invent weather the field never had.
 */
export function zoneWeatherOffsetForZone(zoneId: string): ZoneWeatherOffset {
  // Avalanche the FNV hash so adjacent ids (Z-01 / Z-02) draw different
  // offsets instead of colliding in the low bits.
  let hash = zoneWeatherHash(zoneId);
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x7feb352d) >>> 0;
  hash ^= hash >>> 15;
  hash = Math.imul(hash, 0x846ca68b) >>> 0;
  hash ^= hash >>> 16;
  const tempDraw = (hash & 0xffff) / 0xffff;
  const frostDraw = ((hash >>> 16) & 0xff) / 0xff;
  const precipDraw = ((hash >>> 8) & 0xff) / 0xff;
  const tempOffset = (tempDraw * 2 - 1) * ZONE_WEATHER_TEMP_OFFSET_LIMIT_C;
  const frostOffset = (frostDraw * 2 - 1) * ZONE_WEATHER_FROST_OFFSET_LIMIT_C;
  const precipFactor =
    1 + (precipDraw * 2 - 1) * ZONE_WEATHER_PRECIP_FACTOR_LIMIT;
  return {
    tMinOffsetC: roundToTenth(tempOffset + frostOffset),
    tMaxOffsetC: roundToTenth(tempOffset - frostOffset),
    frostOffsetC: roundToTenth(frostOffset),
    precipFactor: Math.round(precipFactor * 100) / 100,
  };
}

function roundToTenth(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Per-zone weather seam: offsets a field's settled daily weather to one zone.
 * Purpose: the zone loop must not hand every zone the identical field reading.
 * Owner: engine/weather.ts. Sync: offsets are bounded by the published limits
 * and deterministic from the zone id.
 */
export function zoneWeatherForZone(
  fieldWeatherValue: DailyWeather,
  zoneId: string,
): DailyWeather {
  const offset = zoneWeatherOffsetForZone(zoneId);
  const tMinC = roundToTenth(fieldWeatherValue.tMinC + offset.tMinOffsetC);
  const tMaxC = roundToTenth(
    Math.max(tMinC, fieldWeatherValue.tMaxC + offset.tMaxOffsetC),
  );
  const precipMm = Math.max(
    0,
    Math.round(fieldWeatherValue.precipMm * offset.precipFactor * 10) / 10,
  );
  return {
    ...fieldWeatherValue,
    tMinC,
    tMaxC,
    precipMm,
    isWetDay: precipMm > 0,
  };
}

/** Resolves a field's persisted microclimate profile with neutral defaults. */
export function fieldWeatherProfileForField(
  field: Pick<FieldState, 'id' | 'microclimate'>,
): FieldWeatherProfile {
  const explicit = field.microclimate;
  return {
    relativeElevationM: explicit?.relativeElevationM ?? 0,
    frostPocketOffsetC: explicit?.frostPocketOffsetC ?? 0,
    drydownRatePctPerDay: explicit?.drydownRatePctPerDay ?? 0,
    hailRiskMultiplier: explicit?.hailRiskMultiplier ?? 1,
    locationM: explicit?.locationM ?? fieldLocationFromId(field.id),
  };
}

export interface PublishedFieldWeatherProfile {
  readonly relativeElevationM: number;
  readonly frostPocketOffsetC: number;
  readonly drydownRatePctPerDay: number;
  readonly hailRiskMultiplier: number;
  readonly locationM: FieldLocation;
  readonly explicit: boolean;
}

export function publishedFieldWeatherForField(
  field: Pick<FieldState, 'id' | 'microclimate'>,
): PublishedFieldWeatherProfile {
  const profile = fieldWeatherProfileForField(field);
  return {
    relativeElevationM: profile.relativeElevationM ?? 0,
    frostPocketOffsetC: profile.frostPocketOffsetC ?? 0,
    drydownRatePctPerDay: profile.drydownRatePctPerDay ?? 0,
    hailRiskMultiplier: profile.hailRiskMultiplier ?? 1,
    locationM: profile.locationM ?? fieldLocationFromId(field.id),
    explicit: field.microclimate !== undefined,
  };
}

/** Composes the live regime-aware regional weather with field-local effects. */
export function weatherForField(input: {
  readonly seed: string;
  readonly climate?: ClimateState | undefined;
  readonly yearIndex: number;
  readonly day: number;
  readonly fieldId: string;
  readonly profile?: FieldWeatherProfile | undefined;
  readonly climateCatalog?: ClimateCatalog | undefined;
  readonly regional?: DailyWeather | undefined;
  readonly events?: readonly PersistedWeatherHazard[] | undefined;
  readonly tick?: number | undefined;
}): DailyWeather {
  const regional =
    input.regional ??
    weatherForRunDay({
      seed: input.seed,
      climate: input.climate,
      yearIndex: input.yearIndex,
      day: input.day,
      climateCatalog: input.climateCatalog,
      ...(input.events === undefined ? {} : { events: input.events }),
      ...(input.tick === undefined ? {} : { tick: input.tick }),
    });
  return fieldWeather(
    regional,
    input.seed,
    input.fieldId,
    input.day,
    input.profile,
  );
}

// @lat: [[weather#Weather and climate#Climate regimes]]
/**
 * Deterministic climate regime for a crop year. Every year — including the
 * scored year zero — draws a catalog-backed regime from the weather stream so
 * `get_climate` reports a real outlook and regime-gated physics can fire.
 */
export function climateRegimeForYear(
  seed: string,
  yearIndex: number,
  catalog?: ClimateCatalog,
  variableRegimeEnabled = false,
): ClimateRegime {
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('year index must be a non-negative safe integer');
  }
  const draw = uniform(seed, 'weather', yearIndex, 'climate-regime', 0);
  if (catalog !== undefined) {
    const totalProbability = catalog.regimes.reduce(
      (total, regime) =>
        total + Math.max(0, Math.min(1, regime.annual_probability)),
      0,
    );
    let cumulative = 0;
    for (const regime of catalog.regimes) {
      const weight =
        totalProbability > 0
          ? Math.max(0, Math.min(1, regime.annual_probability)) /
            totalProbability
          : 0;
      cumulative += weight;
      if (draw < cumulative) {
        if (regime.kind === 'variable') {
          if (!variableRegimeEnabled) return 'neutral';
          const concrete = catalog.regimes.flatMap((candidate) =>
            candidate.kind === 'drought' ||
            candidate.kind === 'wet' ||
            candidate.kind === 'heat' ||
            candidate.kind === 'cool'
              ? [candidate.kind]
              : [],
          );
          // Pick the concrete kind from its own draw. Reusing the band draw
          // correlated the pick with band selection and, because the shipped
          // catalog puts `variable` last, always resolved to the last kind.
          const variantDraw = uniform(
            seed,
            'weather',
            yearIndex,
            'climate-variant',
            0,
          );
          return (
            concrete[
              Math.min(
                concrete.length - 1,
                Math.floor(variantDraw * concrete.length),
              )
            ] ?? 'neutral'
          );
        }
        return regime.kind;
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

/** Maps a catalog climate regime onto the calibrated wet/normal/dry labels. */
function climateToWeatherRegime(
  regime: ClimateRegime | 'variable',
): WeatherRegime {
  if (regime === 'drought' || regime === 'heat') return 'dry';
  if (regime === 'wet' || regime === 'cool') return 'wet';
  return 'normal';
}

/** Returns a whiplash-suppressed regime sequence for a multi-year run. */
export function climateRegimeSequence(
  seed: string,
  years: number,
  catalog?: ClimateCatalog,
  variableRegimeEnabled = false,
): readonly ClimateRegime[] {
  if (!Number.isSafeInteger(years) || years < 0) {
    throw new RangeError('years must be a non-negative safe integer');
  }
  const sequence: ClimateRegime[] = [];
  let climate: ClimateState | undefined;
  for (let yearIndex = 0; yearIndex < years; yearIndex += 1) {
    climate = advanceClimateState(
      climate,
      {
        yearIndex,
        day: 1,
        phase: 'morning',
        ticks: yearIndex * DAYS_PER_CROP_YEAR * 4,
      },
      seed,
      catalog,
      variableRegimeEnabled,
    );
    const regime = climate?.regime;
    if (regime === undefined) {
      throw new RangeError('climate state did not resolve a regime');
    }
    sequence.push(regime.kind);
  }
  return sequence;
}

/**
 * Duration bands and weather shifts per regime. The climate catalog is the
 * registered authority and drift fails closed; wet-day frequency is a separate
 * authority, so never retune one to compensate for the other.
 */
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
    precipitationMultiplier: 0.95,
    temperatureDeltaC: -2,
    growingSeasonShiftDays: -5,
  },
};

export function assertClimateRegimeShapeMatchesCatalog(
  catalog: ClimateCatalog,
): void {
  for (const definition of catalog.regimes) {
    if (definition.kind === 'variable') continue;
    const fallback = CLIMATE_REGIME_SHAPE[definition.kind];
    if (fallback === undefined) continue;
    if (
      fallback.minYears !== definition.min_years ||
      fallback.maxYears !== definition.max_years ||
      fallback.precipitationMultiplier !==
        definition.precipitation_multiplier ||
      fallback.temperatureDeltaC !== definition.temperature_delta_c ||
      fallback.growingSeasonShiftDays !== definition.growing_season_shift_days
    ) {
      throw new RangeError(
        `climate regime shape drifted for ${definition.kind}`,
      );
    }
  }
}

/** Builds a persisted regime record for a crop year from the weather stream. */
function climateRegimeStateForYear(
  seed: string,
  yearIndex: number,
  catalog?: ClimateCatalog,
  forcedKind?: ClimateRegime,
  variableRegimeEnabled = false,
): ClimateRegimeState {
  const kind =
    forcedKind ??
    climateRegimeForYear(seed, yearIndex, catalog, variableRegimeEnabled);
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
    endsDay: DAYS_PER_CROP_YEAR,
    severity,
    precipitationMultiplier: shape.precipitationMultiplier,
    temperatureDeltaC: shape.temperatureDeltaC,
    growingSeasonShiftDays: shape.growingSeasonShiftDays,
  };
}

/**
 * Advances persisted climate state. The scored year zero receives a real
 * catalog-backed regime; successors are whiplash-suppressed and rolled into
 * bounded history when they expire.
 */
export function advanceClimateState(
  climate: ClimateState | undefined,
  clock: SimClock,
  seed: string,
  catalog?: ClimateCatalog,
  variableRegimeEnabled = false,
): ClimateState | undefined {
  const active = climate?.regime;
  const activeStillRunning =
    active !== undefined &&
    !(
      active.endsYearIndex < clock.yearIndex ||
      (active.endsYearIndex === clock.yearIndex && active.endsDay < clock.day)
    );
  if (activeStillRunning) return climate;
  const history =
    active === undefined
      ? (climate?.history ?? [])
      : [...(climate?.history ?? []), active].slice(-12);
  // Whiplash suppression has one authority: the persisted history checked
  // below. The old sequence pass indexed a fresh per-year draw by yearIndex,
  // so a multi-year regime made the two passes inspect different triples.
  const candidate = climateRegimeStateForYear(
    seed,
    clock.yearIndex,
    catalog,
    undefined,
    variableRegimeEnabled,
  );
  const recentLabels = history
    .slice(-2)
    .map((record) => climateToWeatherRegime(record.kind));
  const nextRegime = isWhiplashSequence([
    ...recentLabels,
    climateToWeatherRegime(candidate.kind),
  ])
    ? climateRegimeStateForYear(
        seed,
        clock.yearIndex,
        catalog,
        'neutral',
        variableRegimeEnabled,
      )
    : candidate;
  return {
    regime: nextRegime,
    ...(history.length === 0 ? {} : { history }),
    lastUpdateYearIndex: clock.yearIndex,
    lastUpdateDay: clock.day,
    ...(climate?.enabledExtremePack === undefined
      ? {}
      : { enabledExtremePack: climate.enabledExtremePack }),
    ...(climate?.heatSpikeEnabled === undefined
      ? {}
      : { heatSpikeEnabled: climate.heatSpikeEnabled }),
  };
}

/**
 * Canonical climate tick system (runs before the scheduler), rolling the persisted
 * regime with the post-tick clock so an expired regime never reaches the scheduler.
 */
export function createClimateSystem(
  catalog?: ClimateCatalog,
  options?: {
    readonly workWindows?: boolean;
    readonly enabledExtremePack?: readonly string[];
    readonly variableRegimeEnabled?: boolean;
  },
): TickSystem {
  assertSpatialWeatherCorrelationFloors();
  if (catalog !== undefined) {
    assertClimateRegimeShapeMatchesCatalog(catalog);
  }
  return {
    name: 'climate',
    run: (state, context) => {
      const seed = systemSeed(context);
      const variableRegimeEnabled =
        variableRegimeEnabledFor(state.runConfig) ||
        options?.variableRegimeEnabled === true;
      let next = state;
      if (
        options?.workWindows !== false &&
        next.extendedSystems?.workWindow === undefined
      ) {
        next = enableWorkWindows(next, seed);
      }
      const pack =
        options?.enabledExtremePack ??
        next.runConfig?.enabledExtremePack ??
        DEFAULT_ENABLED_EXTREME_PACK;
      const climate = advanceClimateState(
        next.climate === undefined
          ? { enabledExtremePack: pack }
          : next.climate.enabledExtremePack === undefined
            ? { ...next.climate, enabledExtremePack: pack }
            : next.climate,
        next.clock,
        seed,
        catalog,
        variableRegimeEnabled,
      );
      if (climate === undefined || climate === next.climate) return next;
      return { ...next, climate };
    },
  };
}

/**
 * Seeded summer heat-spike uplift in °C for one day, zero outside crop-year
 * months 6-8. Single owner of the draw shared by both regime appliers so
 * chaining them can never apply the uplift twice. The probability is
 * regime-aware; a missing kind falls back to the neutral published base.
 */
export function heatSpikeUpliftC(
  seed: string,
  day: number,
  regimeKind?: string,
  heatSpikeEnabled = true,
): number {
  if (!heatSpikeEnabled) return 0;
  const month = weatherMonthForRunDay(day);
  const active =
    month >= 6 &&
    month <= 8 &&
    bernoulli(
      heatSpikeProbabilityForRegime(regimeKind),
      seed,
      'weather',
      day,
      'heat-spike',
      0,
    );
  return active
    ? HEAT_SPIKE_MIN_UPLIFT_C +
        (HEAT_SPIKE_MAX_UPLIFT_C - HEAT_SPIKE_MIN_UPLIFT_C) *
          uniform(seed, 'weather', day, 'heat-spike', 1)
    : 0;
}

/** Published per-day summer heat-spike uplift in °C, zero outside months 6-8. */
export function heatSpikeUpliftForDay(
  seed: string,
  day: number,
  regimeKind?: string,
  heatSpikeEnabled = true,
): number {
  if (!Number.isSafeInteger(day) || day < 1 || day > DAYS_PER_CROP_YEAR) {
    throw new RangeError(`day must be between 1 and ${DAYS_PER_CROP_YEAR}`);
  }
  const uplift = heatSpikeUpliftC(seed, day, regimeKind, heatSpikeEnabled);
  return Math.round(uplift * 10) / 10;
}

/**
 * Single seam that layers the seeded summer heat spike onto a day of weather.
 * Both regime appliers and any direct caller use this so a spike is applied
 * once with the same 0.4 tMin share and humidity recomputation.
 */
export function applySeededHeatSpike(
  weather: DailyWeather,
  seed?: string,
  regimeKind?: string,
  heatSpikeEnabled = true,
): DailyWeather {
  const resolvedSeed = seed ?? 'farmbench';
  const heatSpikeC = heatSpikeUpliftC(
    resolvedSeed,
    weather.day,
    regimeKind,
    heatSpikeEnabled,
  );
  const tMinC = weather.tMinC + heatSpikeC * 0.4;
  const tMaxC = weather.tMaxC + heatSpikeC;
  return {
    ...weather,
    tMinC: Math.round(tMinC * 10) / 10,
    tMaxC: Math.round(tMaxC * 10) / 10,
    relativeHumidityPct:
      seed === undefined
        ? weather.relativeHumidityPct
        : relativeHumidityForDay(seed, weather.day, {
            tMinC,
            tMaxC,
            precipMm: weather.precipMm,
          }),
  };
}

/** Applies a persistent climate regime to one day of regional weather. */
export function applyClimateRegime(
  weather: DailyWeather,
  regime: ClimateRegime,
  seed?: string,
  heatSpikeEnabled = true,
): DailyWeather {
  let tMinC = weather.tMinC;
  let tMaxC = weather.tMaxC;
  let precipMm = weather.precipMm;
  let et0Mm = weather.et0Mm;
  let solarMj = weather.solarMj;
  let windMs = weather.windMs;
  // EN-WIN-10: the pre-persisted regime applier reads the same published
  // `REGIME_SOLAR_WIND` / `REGIME_ET0_MULTIPLIER` tables as the persisted
  // state applier, so a heat year can never silently skip the wind derate.
  const regimeSolarWind = REGIME_SOLAR_WIND[regime];
  const regimeEt0 = REGIME_ET0_MULTIPLIER[regime];
  switch (regime) {
    case 'drought':
      tMinC += 0.75;
      tMaxC += 1.5;
      precipMm *= 0.7;
      break;
    case 'wet':
      tMinC += 0.5;
      tMaxC -= 1;
      precipMm *= 1.45;
      break;
    case 'heat':
      tMinC += 2;
      tMaxC += 4;
      precipMm *= 0.8;
      break;
    case 'cool':
      tMinC -= 2;
      tMaxC -= 3;
      precipMm *= 1.1;
      break;
    case 'neutral':
      break;
  }
  et0Mm *= regimeEt0;
  solarMj *= regimeSolarWind.solarMultiplier;
  windMs *= regimeSolarWind.windMultiplier;
  const spiked = applySeededHeatSpike(
    { ...weather, tMinC, tMaxC, precipMm },
    seed,
    regime,
    heatSpikeEnabled,
  );
  return {
    ...spiked,
    precipMm: Math.max(0, Math.round(precipMm * 10) / 10),
    et0Mm: Math.max(0.1, Math.round(et0Mm * 10) / 10),
    solarMj: Math.max(1, Math.round(solarMj * 10) / 10),
    windMs: Math.max(0, Math.round(windMs * 10) / 10),
  };
}

/** Structured frost harvest gate exchanged between weather callers. */
export interface FrostHarvestGate {
  readonly gated: boolean;
  readonly requiresOverride: boolean;
  readonly qualityRisk: number;
  readonly warnings: readonly string[];
}

// @lat: [[crop-operations#Crop operations#Harvest losses and field history]]
/**
 * Canonical frost-harvest verdict shared by every harvest gate: for frost-tender
 * crops it warns with an explicit override and bounded quality risk instead of
 * blocking, reading the single hardiness table. Do not fork the thresholds.
 */
export function frostHarvestGate(input: {
  readonly cropId: string;
  readonly forecastMinC?: number;
  readonly override?: boolean;
  readonly protectedBufferC?: number;
  /** Season-scoped hardiness override (dormant-wood vs bloom threshold). */
  readonly hardinessC?: number;
}): FrostHarvestGate {
  if (!isFrostTenderCrop(input.cropId)) {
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
  const effectiveForecast = forecast + Math.max(0, input.protectedBufferC ?? 0);
  const thresholdC = input.hardinessC ?? frostHardinessForCrop(input.cropId);
  if (effectiveForecast > thresholdC) {
    return {
      gated: false,
      requiresOverride: false,
      qualityRisk: 0,
      warnings: [],
    };
  }
  // Severity is relative to the crop's own threshold: two degrees below it is
  // the old "at or below 0 C" band for the +2 C tender annuals, and keeps a
  // hardy crop's hard freeze priced higher than a near-threshold one.
  const severe = effectiveForecast <= thresholdC - 2;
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

/**
 * Pins frost-gate parity in code: recomputes the canonical verdict and throws when
 * the candidate gate differs on any field, so a forked threshold fails closed.
 */
export function assertFrostHarvestGateParity(
  candidate: FrostHarvestGate,
  input: {
    readonly cropId: string;
    readonly forecastMinC?: number;
    readonly override?: boolean;
    readonly protectedBufferC?: number;
    readonly hardinessC?: number;
  },
): void {
  const canonical = frostHarvestGate(input);
  const warningsMatch =
    candidate.warnings.length === canonical.warnings.length &&
    candidate.warnings.every(
      (warning, index) => warning === canonical.warnings[index],
    );
  if (
    candidate.gated !== canonical.gated ||
    candidate.requiresOverride !== canonical.requiresOverride ||
    candidate.qualityRisk !== canonical.qualityRisk ||
    !warningsMatch
  ) {
    throw new RangeError(
      'frost harvest gate parity violated: delegated verdict differs from the canonical gate',
    );
  }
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

/** Deterministic geometry of the seeded hail band for one storm day. */
export interface HailSwathGeometry {
  readonly day: number;
  readonly windDirectionDeg: number;
  readonly widthM: number;
  readonly perpendicularOffsetM: number;
  readonly alongOffsetM: number;
  /** A point on the band centreline, used by outlook and counterfactual lens. */
  readonly centreM: FieldLocation;
}

/**
 * Shared swath band geometry: wind-oriented track, seeded perpendicular and
 * along-track offsets, and band width. `hailSwathIntensity` and the published
 * hail outlook both read this helper so the band they describe is identical.
 */
export function hailSwathGeometry(input: {
  readonly seed: string;
  readonly day: number;
  readonly windDirectionDeg?: number;
  readonly swathWidthM?: number;
}): HailSwathGeometry {
  if (
    !Number.isSafeInteger(input.day) ||
    input.day < 1 ||
    input.day > DAYS_PER_CROP_YEAR
  ) {
    throw new RangeError(`day must be between 1 and ${DAYS_PER_CROP_YEAR}`);
  }
  const widthM = Math.max(50, input.swathWidthM ?? 600);
  const windDirectionDeg =
    input.windDirectionDeg ??
    Math.round(uniform(input.seed, 'weather', input.day, 'day', 5) * 360);
  const direction = (windDirectionDeg * Math.PI) / 180;
  const alongX = Math.cos(direction);
  const alongY = Math.sin(direction);
  const perpendicularOffsetM =
    (uniform(input.seed, 'weather', input.day, 'hail-swath', 0) - 0.5) * 6_000;
  const alongOffsetM =
    (uniform(input.seed, 'weather', input.day, 'hail-swath', 1) - 0.5) * 20_000;
  return {
    day: input.day,
    windDirectionDeg,
    widthM,
    perpendicularOffsetM,
    alongOffsetM,
    centreM: {
      xM: alongOffsetM * alongX + perpendicularOffsetM * alongY,
      yM: alongOffsetM * alongY - perpendicularOffsetM * alongX,
    },
  };
}

/**
 * Background share of regional hail severity for a field the swath misses.
 * Kept at 0: the swath is the only hail authority, so an out-of-swath field is
 * spared rather than taking a uniform regional haircut; see [[weather#Field weather]].
 */
export const HAIL_BACKGROUND_INTENSITY_SHARE = 0;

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
  if (input.fieldId.length === 0) {
    throw new RangeError('fieldId must not be empty');
  }
  const geometry = hailSwathGeometry({
    seed: input.seed,
    day: input.day,
    ...(input.windDirectionDeg === undefined
      ? {}
      : { windDirectionDeg: input.windDirectionDeg }),
    ...(input.swathWidthM === undefined
      ? {}
      : { swathWidthM: input.swathWidthM }),
  });
  const location = input.locationM ?? fieldLocationFromId(input.fieldId);
  const direction = (geometry.windDirectionDeg * Math.PI) / 180;
  const alongX = Math.cos(direction);
  const alongY = Math.sin(direction);
  const relativeX =
    location.xM -
    geometry.alongOffsetM * alongX +
    geometry.perpendicularOffsetM * -alongY;
  const relativeY =
    location.yM -
    geometry.alongOffsetM * alongY +
    geometry.perpendicularOffsetM * alongX;
  const perpendicular = Math.abs(relativeX * -alongY + relativeY * alongX);
  if (perpendicular > geometry.widthM / 2) return 0;
  const bandStrength = 1 - perpendicular / (geometry.widthM / 2);
  const core = uniform(input.seed, 'weather', input.day, 'hail-swath', 2);
  // In-band strength is band-position and seeded core weighted; a field
  // outside the swath already returned 0 above.
  return Math.max(
    0,
    Math.min(1, (0.5 + 0.5 * bandStrength) * (0.6 + 0.4 * core)),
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
  const downwind = downwindBearingDeg(input.windDirectionDeg);
  const alignment = bearingDifferenceDeg(targetBearing, downwind);
  // cos^2 tapers continuously to zero at crosswind; clamping at 90 degrees
  // keeps the far-side lobe from turning positive again.
  const directional =
    alignment >= 90 ? 0 : Math.cos((alignment * Math.PI) / 180) ** 2;
  const maxDistance = Math.max(distance, input.maxDistanceM ?? 2_000);
  const distanceDecay = Math.max(0, 1 - distance / maxDistance);
  const windPush = Math.min(1, input.windMs / 12);
  return Math.max(
    0,
    Math.min(1, directional * distanceDecay * (0.4 + 0.6 * windPush)),
  );
}

/** Base no-spray setback (m) when a field has no labelled crop buffer. */
export const DRIFT_DEFAULT_BUFFER_M = 30;

/** Wind-speed knee and widening slope for the continuous drift setback. */
export const DRIFT_SETBACK_WIDENING_M_PER_MS = 6;

/**
 * Label setback needed given wind speed and downwind alignment: more wind
 * widens the no-spray buffer from the published complaint threshold
 * (`DRIFT_MIN_WIND_MS`), and a crosswind/upwind target does not widen it.
 * `alignmentDeg` is the angle between the downwind bearing and the sensitive
 * target; 0 = fully downwind, >=90 = crosswind/upwind.
 */
export function driftSetbackDistanceM(input: {
  readonly baseBufferM: number;
  readonly windMs: number;
  readonly alignmentDeg?: number;
}): number {
  if (!Number.isFinite(input.baseBufferM) || input.baseBufferM < 0) {
    throw new RangeError('base buffer must be finite and non-negative');
  }
  if (!Number.isFinite(input.windMs) || input.windMs < 0) {
    throw new RangeError('wind speed must be finite and non-negative');
  }
  const alignment =
    input.alignmentDeg === undefined
      ? 0
      : Math.max(0, Math.min(180, input.alignmentDeg));
  const alignmentFactor =
    alignment >= 90 ? 0 : Math.cos((alignment * Math.PI) / 180) ** 2;
  const widening =
    Math.max(0, input.windMs - DRIFT_MIN_WIND_MS) *
    DRIFT_SETBACK_WIDENING_M_PER_MS *
    alignmentFactor;
  return Math.round(input.baseBufferM + widening);
}
/** Generates the full year path; optional climate/catalog make the sweep regime-aware. */
export function weatherYear(
  seed: string,
  climate?: ClimateState | undefined,
  catalog?: ClimateCatalog | undefined,
): DailyWeather[] {
  const out: DailyWeather[] = [];
  const yearIndex = climate?.regime?.startedYearIndex ?? 0;
  for (let day = 1; day <= DAYS_PER_CROP_YEAR; day += 1) {
    out.push(
      climate === undefined && catalog === undefined
        ? dailyWeather(seed, day, 'normal', yearIndex)
        : weatherForRunDay({
            seed,
            climate,
            yearIndex,
            day,
            climateCatalog: catalog,
          }),
    );
  }
  return out;
}

export const CROP_COEFFICIENT_STAGE_BANDS: Readonly<Record<string, number>> = {
  emergence: 0.35,
  vegetative: 0.85,
  flowering: 1.15,
  grain_fill: 0.95,
  mature: 0.5,
  failed: 0.5,
};

export function cropCoefficient(
  cropId: string | undefined,
  stage: string | undefined,
): number {
  if (cropId === undefined || stage === undefined) return 1;
  return CROP_COEFFICIENT_STAGE_BANDS[stage] ?? 1;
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
  variable?: WeatherForecastVariable,
): ForecastInterval {
  const halfWidth = CENTRAL_80_Z * standardDeviation;
  const round = (value: number) => Math.round(value * 10) / 10;
  const p10 = Math.max(minimum, round(median - halfWidth));
  const p90 = Math.max(minimum, round(median + halfWidth));
  // A physical lower bound can pull both tails up; never publish an inverted
  // interval where p10 > p90 (or a sub-zero tMinC whose p10 reads zero).
  return {
    ...(variable === undefined ? {} : { variable }),
    p10,
    p50: median,
    p90: Math.max(p10, p90),
  };
}

/**
 * Narrows an interval by a sensor scale factor while keeping it coherent.
 *
 * Only variables with a real physical floor should pass `minimum`: temperature
 * bounds are signed, so clamping their p10 to zero would invert the interval
 * whenever p90 is still negative.
 */
export function tightenForecastInterval(
  interval: ForecastInterval,
  scale: number,
  minimum = Number.NEGATIVE_INFINITY,
): ForecastInterval {
  const half =
    ((interval.p90 - interval.p10) / 2) * Math.max(0, Math.min(1, scale));
  const round = (value: number) => Math.round(value * 10) / 10;
  const p10 = Math.max(minimum, round(interval.p50 - half));
  const p90 = Math.max(minimum, round(interval.p50 + half));
  return {
    ...(interval.variable === undefined ? {} : { variable: interval.variable }),
    p10,
    p50: interval.p50,
    p90: Math.max(p10, p90),
  };
}

/** Scored 80% interval coverage of past submissions against the weather record. */
export interface ForecastIntervalCoverage {
  readonly submissions: number;
  readonly verifiedIntervals: number;
  readonly insideCount: number;
  readonly coverage: number | null;
}

/** Truth resolver map keyed by forecast variable name. */
export type ForecastIntervalTruthResolvers = Readonly<
  Record<string, (seed: string, day: number) => number>
>;

/** Optional truth resolvers, verified variables and climate for coverage scoring. */
export interface ForecastIntervalCoverageOptions {
  readonly truthResolvers?: ForecastIntervalTruthResolvers;
  readonly verifiedVariables?: readonly string[];
  /** Persisted climate regime used to resolve weather truth by target year. */
  readonly climate?: ClimateState | undefined;
  readonly climateCatalog?: ClimateCatalog | undefined;
}

/**
 * Scores how often a submitted [p10, p90] interval contained the realized
 * value. Submissions without intervals are ignored so the coverage reflects
 * only forecasts that actually published a band.
 */
export function forecastIntervalCoverage(
  submissions:
    | readonly {
        readonly targetYearIndex: number;
        readonly targetDay: number;
        readonly variable: string;
        readonly p10?: number;
        readonly p90?: number;
      }[]
    | undefined,
  clock: { readonly yearIndex: number; readonly day: number },
  seed: string,
  options?: ForecastIntervalCoverageOptions | ForecastIntervalTruthResolvers,
  positionalVerifiedVariables?: readonly string[],
): ForecastIntervalCoverage {
  const all = submissions ?? [];
  const optionsObject =
    options !== undefined &&
    Object.values(options).some((value) => typeof value !== 'function')
      ? (options as ForecastIntervalCoverageOptions)
      : undefined;
  const verifiedVariables =
    positionalVerifiedVariables ?? optionsObject?.verifiedVariables;
  const truthResolvers =
    optionsObject?.truthResolvers ??
    (optionsObject === undefined
      ? (options as ForecastIntervalTruthResolvers | undefined)
      : undefined);
  let verifiedIntervals = 0;
  let insideCount = 0;
  for (const submission of all) {
    if (submission.p10 === undefined || submission.p90 === undefined) continue;
    const variable = submission.variable;
    if (
      verifiedVariables !== undefined &&
      !verifiedVariables.includes(variable)
    ) {
      continue;
    }
    const resolver = truthResolvers?.[variable];
    const builtin =
      variable === 'tMaxC' || variable === 'tMinC' || variable === 'precipMm';
    // Rain probability has a defined legacy truth (the rain indicator). Any
    // other non-builtin variable needs its own resolver; never score it
    // against the rain indicator.
    if (!builtin && variable !== 'rainProbability' && resolver === undefined) {
      continue;
    }
    const targetDate = calendarDateFromRunDay(submission.targetDay);
    const targetAbsolute = monthDayToOrdinal(
      targetDate.month,
      targetDate.day,
      submission.targetYearIndex,
    );
    const clockDate = calendarDateFromRunDay(clock.day);
    if (
      targetAbsolute >
      monthDayToOrdinal(clockDate.month, clockDate.day, clock.yearIndex)
    ) {
      continue;
    }
    // The target year (and persisted regime, when supplied) is the truth the
    // submission is scored against, matching the observation path. Never fall
    // back to the neutral generator: year zero is scheduled by the same season
    // regime as every other year.
    const coverageClimate = optionsObject?.climate;
    const coverageCatalog = optionsObject?.climateCatalog;
    const weather = weatherForRunDay({
      seed,
      ...(coverageClimate === undefined ? {} : { climate: coverageClimate }),
      yearIndex: submission.targetYearIndex,
      day: submission.targetDay,
      ...(coverageCatalog === undefined
        ? {}
        : { climateCatalog: coverageCatalog }),
    });
    const actual =
      resolver !== undefined
        ? resolver(seed, submission.targetDay)
        : variable === 'tMaxC'
          ? weather.tMaxC
          : variable === 'tMinC'
            ? weather.tMinC
            : weather.precipMm;
    verifiedIntervals += 1;
    if (actual >= submission.p10 && actual <= submission.p90) insideCount += 1;
  }
  return {
    submissions: all.length,
    verifiedIntervals,
    insideCount,
    coverage:
      verifiedIntervals === 0
        ? null
        : Math.round((insideCount / verifiedIntervals) * 1000) / 1000,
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

/**
 * Applies a persisted multi-year climate regime record to one day of weather.
 * Missing fields default to neutral so partial regime records are safe.
 */
export function applyClimateRegimeState(
  weather: DailyWeather,
  regime: {
    readonly kind?: string;
    readonly precipitationMultiplier?: number;
    readonly temperatureDeltaC?: number;
    readonly growingSeasonShiftDays?: number;
    readonly severity?: number;
    readonly solarMultiplier?: number;
    readonly windMultiplier?: number;
    readonly et0Multiplier?: number;
  },
  seed?: string,
  heatSpikeEnabled = true,
): DailyWeather {
  const precipMultiplier = Math.max(0, regime.precipitationMultiplier ?? 1);
  const tempDelta = Math.max(-15, Math.min(15, regime.temperatureDeltaC ?? 0));
  const severity = Math.max(0, Math.min(1, regime.severity ?? 1));
  const appliedDelta = tempDelta * severity;
  const appliedPrecip = 1 + (precipMultiplier - 1) * severity;
  const appliedSolar = 1 + ((regime.solarMultiplier ?? 1) - 1) * severity;
  const appliedWind = 1 + ((regime.windMultiplier ?? 1) - 1) * severity;
  const appliedEt0 = 1 + ((regime.et0Multiplier ?? 1) - 1) * severity;
  const precipMm = weather.precipMm * appliedPrecip;
  const spiked = applySeededHeatSpike(
    {
      ...weather,
      tMinC: weather.tMinC + appliedDelta * 0.5,
      tMaxC: weather.tMaxC + appliedDelta,
      precipMm,
    },
    seed,
    regime.kind,
    heatSpikeEnabled,
  );
  return {
    ...spiked,
    precipMm: Math.max(0, Math.round(precipMm * 10) / 10),
    et0Mm: Math.max(0.1, Math.round(weather.et0Mm * appliedEt0 * 10) / 10),
    solarMj: Math.max(1, Math.round(weather.solarMj * appliedSolar * 10) / 10),
    windMs: Math.max(0, Math.round(weather.windMs * appliedWind * 10) / 10),
  };
}

/**
 * Minimal persisted hazard record the weather read path settles. Owner:
 * engine/events.ts writes these records; weather reads them structurally so
 * the dependency stays one-way (events already imports weather).
 */
export interface PersistedWeatherHazard {
  readonly eventId: string;
  readonly startTick: number;
  readonly expiresAtTick: number;
  /** Published heat-dome temperature uplift, °C. */
  readonly tMaxUpliftC?: number;
}

/**
 * Heat-dome temperature uplift for one read: the maximum published uplift
 * across active dome records. Overlapping dome records apply once (max), never
 * summed, and an inactive or uplift-less record contributes nothing.
 */
export function activeHeatDomeUpliftC(
  events: readonly PersistedWeatherHazard[],
  tick: number,
): number {
  let upliftC = 0;
  for (const event of events) {
    if (event.eventId !== 'heat_dome') continue;
    if (!(event.startTick <= tick && tick < event.expiresAtTick)) continue;
    const value = event.tMaxUpliftC;
    if (value === undefined || !Number.isFinite(value) || value <= 0) continue;
    upliftC = Math.max(upliftC, value);
  }
  return upliftC;
}

/**
 * Regime-aware day lookup for callers holding a guaranteed seed. It delegates
 * to weatherForStateRead so every read path shares one resolution and cannot
 * re-apply regime, storm-gust or solar/wind effects independently.
 */
export function weatherForRunDay(input: {
  readonly seed: string;
  readonly climate?: ClimateState | undefined;
  readonly yearIndex: number;
  readonly day: number;
  readonly climateCatalog?: ClimateCatalog | undefined;
  /** Persisted hazard records; supplied only by settlement callers. */
  readonly events?: readonly PersistedWeatherHazard[] | undefined;
  /** Tick the hazard records are settled against. */
  readonly tick?: number | undefined;
}): DailyWeather {
  const resolved = weatherForStateRead(input);
  if (resolved === undefined) {
    throw new RangeError('weather could not be resolved for the requested day');
  }
  return resolved;
}

/** Days in the seeded July heat-dome spell window. */
export const HEAT_DOME_SPELL_DAYS = 5;
/** Minimum spell-day high temperature, °C, that clears the published band. */
const HEAT_DOME_SPELL_MIN_TMAX_C = 33;
/** Extra spell-time heat added on top of the seeded regional high, °C. */
const HEAT_DOME_SPELL_UPLIFT_C = 4;

/**
 * Seeded July spell window for an armed heat-dome year. Returns undefined when
 * the year did not roll the dome or the extreme pack disables it, so disabled
 * packs leave the weather path untouched.
 */
export function heatDomeSpellWindow(
  seed: string,
  yearIndex: number,
  enabledExtremePack: readonly string[] = DEFAULT_ENABLED_EXTREME_PACK,
): { readonly startDay: number; readonly endDay: number } | undefined {
  if (!extremeEnabled('heat_dome', enabledExtremePack)) return undefined;
  const armed =
    uniform(seed, 'events', yearIndex, 'heat-dome-arm', 0) <
    extremeAnnualProbability('heat_dome');
  if (!armed) return undefined;
  const julyFirst = runDayFromCalendarDate(7, 1);
  const draw = uniform(seed, 'events', yearIndex, 'heat-dome-spell-day', 0);
  const startDay = julyFirst + Math.floor(draw * 18);
  return { startDay, endDay: startDay + HEAT_DOME_SPELL_DAYS - 1 };
}

/** Temperature uplift, °C, for one day inside an armed year's dome spell. */
function heatDomeSpellUpliftC(input: {
  readonly seed: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly tMaxC: number;
  readonly enabledExtremePack: readonly string[];
}): number {
  const window = heatDomeSpellWindow(
    input.seed,
    input.yearIndex,
    input.enabledExtremePack,
  );
  if (
    window === undefined ||
    input.day < window.startDay ||
    input.day > window.endDay
  ) {
    return 0;
  }
  return Math.max(
    HEAT_DOME_SPELL_UPLIFT_C,
    HEAT_DOME_SPELL_MIN_TMAX_C - input.tMaxC,
  );
}

function resolveWeatherForDay(input: {
  readonly seed: string;
  readonly climate?: ClimateState | undefined;
  readonly yearIndex: number;
  readonly day: number;
  readonly climateCatalog?: ClimateCatalog | undefined;
  readonly events?: readonly PersistedWeatherHazard[] | undefined;
  readonly tick?: number | undefined;
}): DailyWeather {
  const regime = input.climate?.regime;
  const resolvedKind =
    regime?.kind ??
    climateRegimeForYear(input.seed, input.yearIndex, input.climateCatalog);
  const regional = dailyWeather(
    input.seed,
    input.day,
    climateToWeatherRegime(resolvedKind),
    input.yearIndex,
  );
  const applied =
    regime === undefined
      ? applyClimateRegime(
          regional,
          climateRegimeForYear(
            input.seed,
            input.yearIndex,
            input.climateCatalog,
          ),
          input.seed,
          input.climate?.heatSpikeEnabled !== false,
        )
      : applyClimateRegimeState(
          regional,
          {
            ...regime,
            ...REGIME_SOLAR_WIND[regime.kind],
            et0Multiplier: REGIME_ET0_MULTIPLIER[regime.kind],
          },
          input.seed,
          input.climate?.heatSpikeEnabled !== false,
        );
  const stormGust =
    applied.precipMm >= 20
      ? Math.max(
          applied.windMs,
          CONVECTIVE_WIND_THRESHOLD_MS +
            4 * uniform(input.seed, 'weather', input.day, 'storm-gust', 0),
        )
      : applied.windMs;
  const settledBase: DailyWeather = {
    ...applied,
    windMs: Math.round(stormGust * 10) / 10,
  };
  // An armed year actually produces the calibrated multi-day spell. The arm
  // draw is the same `heat-dome-arm` coordinate `heatDomeArmedForYear` reads,
  // and the spell start is a seeded July day. Raising that 5-day window to
  // clear the published 32 C band makes `hotDayStreak` reach the trigger
  // instead of leaving an armed year that never fires.
  const spellUpliftC = heatDomeSpellUpliftC({
    seed: input.seed,
    yearIndex: input.yearIndex,
    day: input.day,
    tMaxC: settledBase.tMaxC,
    enabledExtremePack:
      input.climate?.enabledExtremePack ?? DEFAULT_ENABLED_EXTREME_PACK,
  });
  const settled: DailyWeather =
    spellUpliftC <= 0
      ? settledBase
      : {
          ...settledBase,
          tMaxC: Math.round((settledBase.tMaxC + spellUpliftC) * 10) / 10,
        };
  // Heat-dome uplift settles here, once, after the regime: the event record's
  // published magnitude raises local tMax (and tMin at the same 0.4 share the
  // seeded heat spike uses), and ET follows because it is linear in mean
  // temperature with slope 1/5. No active dome leaves the day untouched.
  const upliftC =
    input.events === undefined || input.tick === undefined
      ? 0
      : activeHeatDomeUpliftC(input.events, input.tick);
  if (upliftC <= 0) return settled;
  const tMaxC = Math.round((settled.tMaxC + upliftC) * 10) / 10;
  const tMinC = Math.round((settled.tMinC + upliftC * 0.4) * 10) / 10;
  const meanDeltaC = (tMaxC - settled.tMaxC + (tMinC - settled.tMinC)) / 2;
  return {
    ...settled,
    tMaxC,
    tMinC,
    et0Mm: Math.round(Math.max(0.1, settled.et0Mm + meanDeltaC / 5) * 10) / 10,
    relativeHumidityPct: relativeHumidityForDay(input.seed, input.day, {
      tMinC,
      tMaxC,
      precipMm: settled.precipMm,
    }),
  };
}

// @lat: [[livestock-systems#Livestock systems#Housing and grazing]]
export function weatherForStateRead(input: {
  readonly seed: string | undefined;
  readonly climate?: ClimateState | undefined;
  readonly yearIndex: number;
  readonly day: number;
  readonly climateCatalog?: ClimateCatalog | undefined;
  readonly events?: readonly PersistedWeatherHazard[] | undefined;
  readonly tick?: number | undefined;
}): DailyWeather | undefined {
  if (input.seed === undefined) return undefined;
  const yearIndex =
    Number.isSafeInteger(input.yearIndex) && input.yearIndex >= 0
      ? input.yearIndex
      : 0;
  try {
    return resolveWeatherForDay({
      seed: input.seed,
      climate: input.climate,
      yearIndex,
      day: input.day,
      climateCatalog: input.climateCatalog,
      ...(input.events === undefined ? {} : { events: input.events }),
      ...(input.tick === undefined ? {} : { tick: input.tick }),
    });
  } catch {
    try {
      return resolveWeatherForDay({
        seed: input.seed,
        yearIndex,
        day: input.day,
        climateCatalog: input.climateCatalog,
        ...(input.events === undefined ? {} : { events: input.events }),
        ...(input.tick === undefined ? {} : { tick: input.tick }),
      });
    } catch {
      return undefined;
    }
  }
}

/**
 * Regime-specific clear-sky and wind multipliers aligned with the shape table.
 * Exported so the calibration tests can pin that each multiplier is applied
 * exactly once on the live path.
 */
export const REGIME_SOLAR_WIND: Readonly<
  Record<
    ClimateRegime | 'variable',
    { readonly solarMultiplier: number; readonly windMultiplier: number }
  >
> = {
  neutral: { solarMultiplier: 1, windMultiplier: 1 },
  drought: { solarMultiplier: 1.15, windMultiplier: 1.05 },
  wet: { solarMultiplier: 0.7, windMultiplier: 1.2 },
  heat: { solarMultiplier: 1.1, windMultiplier: 0.9 },
  cool: { solarMultiplier: 0.85, windMultiplier: 1.15 },
  variable: { solarMultiplier: 1, windMultiplier: 1 },
};

/**
 * Regime-specific evapotranspiration multipliers shared by the persisted-state
 * and pre-persisted appliers so a dry/hot year is always more evaporative than
 * a neutral year and a wet/cool year always less.
 */
export const REGIME_ET0_MULTIPLIER: Readonly<
  Record<ClimateRegime | 'variable', number>
> = {
  neutral: 1,
  drought: 1.25,
  wet: 0.9,
  heat: 1.3,
  cool: 0.85,
  variable: 1,
};

/** Gap between a run's mean daily solar and the Ames calibration anchor. */
export function amesSolarAnchorGapForRun(seed: string): number {
  let total = 0;
  for (let day = 1; day <= DAYS_PER_CROP_YEAR; day += 1) {
    total += dailyWeather(seed, day).solarMj;
  }
  return amesSolarAnchorGapMm(total / DAYS_PER_CROP_YEAR);
}

export {
  activeCompoundDisasters,
  COMPOUND_DISASTER_CAMPAIGNS,
  type CompoundDisasterCampaign,
  type CompoundDisasterKind,
  type CompoundDisasterStep,
  compoundDisasterSchedule,
} from './weather-compound-disasters.ts';
