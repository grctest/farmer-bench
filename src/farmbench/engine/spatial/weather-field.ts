/**
 * Per-cell weather field: `fieldWeather` stays the day-level authority and this
 * adds small deterministic temperature/precip deltas plus hail/drift swath masks.
 * All draws use the `weather` stream keyed per cell, so worker count never changes
 * a cell's weather.
 */
import {
  type EvidenceStatus,
  evidenceStatusFor,
} from '../../catalog/evidence-status.ts';
import { uniform } from '../../core/rng.ts';
import { convectiveRainCorrelation } from '../calibrated-weather.ts';
import {
  type ConvectiveCell,
  convectiveCellForDay,
  type DailyWeather,
  type FieldLocation,
  type FieldWeatherProfile,
  fieldLocationFromId,
} from '../weather.ts';
import type { GridRef } from './grid.ts';
import { cellRngIndex, chunkPhase } from './grid.ts';

/**
 * Swath/drift magnitudes (POST-exported drift guards; values unchanged).
 * Provisional estimates pending M13-10 external review — see
 * `catalog/data/realism/calibration.json` + source-register rows.
 */
export const HAIL_SWATH_HALFWIDTH_BASE_U = 0.05;
/** Hail-swath half-width span in unitless field coordinates (0..1 across the field). */
export const HAIL_SWATH_HALFWIDTH_SPAN_U = 0.15;
/** Shared hail swath peak base constant used across weather field calculations. */
export const HAIL_SWATH_PEAK_BASE = 0.35;
/** Shared hail swath peak span constant used across weather field calculations. */
export const HAIL_SWATH_PEAK_SPAN = 0.65;
/** Shared drift exposure factor constant used across weather field calculations. */
export const DRIFT_EXPOSURE_FACTOR = 0.08;
/**
 * Wind speed (m/s) at which `driftExposure01` reaches its full magnitude; below
 * it the roll budget and exposure scale linearly, so calm air drifts nothing.
 */
export const DRIFT_WIND_REFERENCE_MS = 12;
/**
 * Fraction of the convective rain correlation removed at the field corner so a
 * sub-kilometre field still shows within-field rain structure instead of the
 * ~1% residual noise the 8.5 km county decay leaves.
 */
export const FIELD_LOCAL_RAIN_DECORRELATION = 0.25;
/**
 * Management-quality debit for a cell exposed to spray drift (0..1). Applied
 * in the grid tick so `driftExposure01` is priced at label rate, not only
 * through the over-label tissue-damage path.
 */
export const DRIFT_QUALITY_DEBIT = 0.05;

/** Optional direction and hail exposure inputs for a cell weather delta. */
export interface CellDeltaOptions {
  readonly windDirectionDeg?: number;
  readonly hailRiskMultiplier?: number;
  readonly locationM?: FieldLocation;
  readonly frostPocketOffsetC?: number;
  /** Profile elevation, metres: clamped elevation lapse on the cell temperature. */
  readonly relativeElevationM?: number;
  /**
   * Day-level wet flag. When supplied, the precip factor uses the same
   * stratiform/convective blend as `fieldWeather`; when omitted the legacy
   * correlation-only factor is kept for direct callers.
   */
  readonly isWetDay?: boolean;
  /** Convective-cell intensity (0..1) for the wet-day blend. */
  readonly convectiveCellIntensity?: number;
}

/** Structured cell weather delta exchanged between weather field callers. */
export interface CellWeatherDelta {
  /** Additive temperature delta, C (small, deterministic). */
  readonly tempDeltaC: number;
  /** Multiplicative precip factor centred on 1. */
  readonly precipFactor: number;
  /** 0..1 hail swath intensity for this cell (0 = outside swath). */
  readonly hailSwath01: number;
  /** 0..1 spray-drift exposure for this cell (0 = no drift). */
  readonly driftExposure01: number;
}

/** Structured swath geometry exchanged between weather field callers. */
export interface SwathGeometry {
  /** Swath centre as a fraction across the field width (0..1). */
  readonly centreU: number;
  /** Swath half-width as a fraction of field width. */
  readonly halfWidthU: number;
  /** Peak intensity 0..1. */
  readonly peak: number;
  /** Whether any swath exists this day. */
  readonly active: boolean;
}

export interface CellGeometry {
  readonly cellX: number;
  readonly cellY: number;
  readonly distanceKm: number;
  readonly correlation: number;
  readonly columnFraction: number;
}

// @lat: [[weather#Weather and climate#Field weather]]
export function cellGeometryFor(input: {
  readonly seed: string;
  readonly day: number;
  readonly fieldId: string;
  readonly locationM?: FieldLocation;
  readonly widthM: number;
  readonly lengthM: number;
  readonly cols: number;
  readonly rows: number;
  readonly col: number;
  readonly row: number;
  readonly centroidM?: FieldLocation;
  readonly convectiveCell?: ConvectiveCell;
}): CellGeometry {
  const centroid = input.centroidM ?? fieldLocationFromId(input.fieldId);
  const location = input.locationM ?? centroid;
  if (!Number.isFinite(location.xM) || !Number.isFinite(location.yM)) {
    throw new RangeError('field location must be finite');
  }
  const cellX =
    location.xM + ((input.col + 0.5) / input.cols - 0.5) * input.widthM;
  const cellY =
    location.yM + ((input.row + 0.5) / input.rows - 0.5) * input.lengthM;
  const storm =
    input.convectiveCell ?? convectiveCellForDay(input.seed, input.day);
  const distanceKm = Math.hypot(cellX - storm.xM, cellY - storm.yM) / 1000;
  // Field-local rain structure: the 8.5 km county decay is nearly flat across
  // a sub-kilometre field, so fade the correlation toward the field edges.
  // Weight along-field more than across it, since convective bands are
  // column-dominant; the centroid cell keeps the county value.
  const normalizedX =
    input.cols <= 1 ? 0 : (input.col + 0.5) / input.cols - 0.5;
  const normalizedY =
    input.rows <= 1 ? 0 : (input.row + 0.5) / input.rows - 0.5;
  const localSpan = Math.min(
    1,
    0.75 * Math.abs(normalizedX) + 0.25 * Math.abs(normalizedY),
  );
  const correlation =
    convectiveRainCorrelation(distanceKm) *
    (1 - FIELD_LOCAL_RAIN_DECORRELATION * localSpan);
  return {
    cellX,
    cellY,
    distanceKm,
    correlation,
    columnFraction: input.cols <= 1 ? 0.5 : input.col / (input.cols - 1),
  };
}

/**
 * Profile temperature delta shared by `cellDelta` and
 * `standardCellWeatherFor`: clamped elevation lapse plus the raw frost-pocket
 * offset. One helper keeps both cell-weather paths interpreting a profile
 * identically.
 */
function boundedProfileTempDeltaC(
  relativeElevationM: number,
  frostPocketOffsetC: number,
): number {
  const elevation = Number.isFinite(relativeElevationM)
    ? relativeElevationM
    : 0;
  const pocket = Number.isFinite(frostPocketOffsetC) ? frostPocketOffsetC : 0;
  return Math.max(-1.5, Math.min(1.5, elevation * 0.01)) + pocket;
}

/**
 * Shared per-cell precipitation factor: on a wet day the stratiform share is
 * uniform across the field while the convective share decays with distance
 * from the storm cell. `cellDelta` and the advisory `standardCellWeatherFor`
 * readout both call this so the two cell-weather surfaces cannot drift.
 */
export function cellPrecipFactorFor(input: {
  readonly correlation: number;
  readonly residual: number;
  readonly isWetDay?: boolean | undefined;
  readonly convectiveCellIntensity?: number | undefined;
}): number {
  let precipFactor = (0.3 + 1.4 * input.correlation) * input.residual;
  if (input.isWetDay !== undefined) {
    const intensityInput = input.convectiveCellIntensity ?? 0.5;
    const intensity = Number.isFinite(intensityInput)
      ? Math.max(0, Math.min(1, intensityInput))
      : 0.5;
    const convectiveShare = input.isWetDay ? intensity : 0;
    const stratiformShare = 1 - convectiveShare;
    precipFactor =
      stratiformShare * input.residual +
      convectiveShare * (0.2 + 1.6 * input.correlation);
  }
  return Math.max(0.25, Math.min(1.75, precipFactor));
}

/**
 * Deterministic hail-swath geometry for a field/day. A hail day is drawn
 * once per field/day (salt 40); the swath is a seeded cross-field band so
 * neighbouring cells correlate spatially instead of speckling.
 */
export function hailSwathForDay(
  seed: string,
  fieldId: string,
  day: number,
  hailProbability: number,
  windDirectionDeg = 90,
  locationM?: FieldLocation,
): SwathGeometry {
  if (!Number.isInteger(day) || day < 1 || day > 365) {
    throw new RangeError('day must be between 1 and 365');
  }
  const phase = `grid/${fieldId}/swath`;
  const roll = uniform(seed, 'weather', day, phase, 40);
  if (roll >= hailProbability) {
    return { centreU: 0.5, halfWidthU: 0, peak: 0, active: false };
  }
  const centroid = fieldLocationFromId(fieldId);
  const location = locationM ?? centroid;
  if (!Number.isFinite(location.xM) || !Number.isFinite(location.yM)) {
    throw new RangeError('field location must be finite');
  }
  const placementU = Math.max(
    -0.25,
    Math.min(0.25, (location.xM - centroid.xM) / 10_000),
  );
  const seededCentre = uniform(seed, 'weather', day, phase, 41);
  const direction = (windDirectionDeg * Math.PI) / 180;
  const centreU = Math.max(
    0,
    Math.min(
      1,
      seededCentre +
        placementU +
        0.25 * Math.cos(direction) * (seededCentre - 0.5),
    ),
  );
  return {
    centreU,
    halfWidthU:
      HAIL_SWATH_HALFWIDTH_BASE_U +
      HAIL_SWATH_HALFWIDTH_SPAN_U * uniform(seed, 'weather', day, phase, 42),
    peak:
      HAIL_SWATH_PEAK_BASE +
      HAIL_SWATH_PEAK_SPAN * uniform(seed, 'weather', day, phase, 43),
    active: true,
  };
}

/**
 * Field-level hail intensity derived from the same `hailSwathForDay` band the
 * crop grid paints, so the grid physical debit and the stand-kill gate can
 * never disagree about whether a field/day was hit. Returns the band peak
 * (0..1) or 0 when the day carries no active swath.
 */
export function hailSwathIntensityForField(input: {
  readonly seed: string;
  readonly fieldId: string;
  readonly day: number;
  readonly windDirectionDeg?: number;
  readonly locationM?: FieldLocation;
  readonly hailRiskMultiplier?: number;
}): number {
  const swath = hailSwathForDay(
    input.seed,
    input.fieldId,
    input.day,
    1,
    input.windDirectionDeg ?? 90,
    input.locationM,
  );
  if (!swath.active || swath.halfWidthU <= 0) return 0;
  const risk = Number.isFinite(input.hailRiskMultiplier)
    ? Math.max(0, input.hailRiskMultiplier as number)
    : 1;
  return Math.max(0, Math.min(1, swath.peak * risk));
}

/**
 * Per-cell weather delta and swath masks: temperature noise plus bounded profile
 * delta, correlation-weighted precip residual, linear hail falloff and a per-day
 * drift mask. Per-cell spread is the only path; there is no legacy field-level one.
 */
export function cellDelta(
  grid: GridRef,
  chunkId: number,
  cellIndex: number,
  seed: string,
  day: number,
  phase: string,
  swath: SwathGeometry,
  windU: number,
  locationM?: FieldLocation | CellDeltaOptions,
  hailRiskMultiplier?: number | CellDeltaOptions,
  windDirectionDeg?: number,
  centroidM?: FieldLocation,
  convectiveCell?: ConvectiveCell,
): CellWeatherDelta {
  if (phase.length === 0) throw new RangeError('phase must not be empty');
  let location: FieldLocation | undefined;
  let options: CellDeltaOptions = {};
  if (
    typeof locationM === 'object' &&
    locationM !== null &&
    'xM' in locationM
  ) {
    location = locationM;
  } else if (locationM !== undefined) {
    options = locationM;
  }
  if (typeof hailRiskMultiplier === 'object' && hailRiskMultiplier !== null) {
    options = { ...options, ...hailRiskMultiplier };
  } else if (hailRiskMultiplier !== undefined) {
    options = { ...options, hailRiskMultiplier };
  }
  if (windDirectionDeg !== undefined) {
    options = { ...options, windDirectionDeg };
  }
  if (location === undefined && options.locationM !== undefined) {
    location = options.locationM;
  }
  const chunkKey = chunkPhase(grid, chunkId);
  const salt = cellRngIndex(grid, cellIndex, 10);
  const frostPocketOffsetC = options.frostPocketOffsetC ?? 0;
  const relativeElevationM = options.relativeElevationM ?? 0;
  const tempDeltaC =
    (uniform(seed, 'weather', day, `${chunkKey}/${phase}/t`, salt) - 0.5) *
      1.0 +
    boundedProfileTempDeltaC(relativeElevationM, frostPocketOffsetC);
  const col = cellIndex % grid.cols;
  const row = Math.floor(cellIndex / grid.cols);
  const geometry = cellGeometryFor({
    seed,
    day,
    fieldId: grid.fieldId,
    ...(location === undefined ? {} : { locationM: location }),
    ...(centroidM === undefined ? {} : { centroidM }),
    ...(convectiveCell === undefined ? {} : { convectiveCell }),
    widthM: grid.widthM,
    lengthM: grid.heightM,
    cols: grid.cols,
    rows: grid.rows,
    col,
    row,
  });
  const residual =
    0.9 + 0.2 * uniform(seed, 'weather', day, `${chunkKey}/${phase}/p`, salt);
  const precipFactor = cellPrecipFactorFor({
    correlation: geometry.correlation,
    residual,
    ...(options.isWetDay === undefined ? {} : { isWetDay: options.isWetDay }),
    ...(options.convectiveCellIntensity === undefined
      ? {}
      : { convectiveCellIntensity: options.convectiveCellIntensity }),
  });
  let hailSwath01 = 0;
  if (swath.active && swath.halfWidthU > 0) {
    const dist =
      Math.abs(geometry.columnFraction - swath.centreU) / swath.halfWidthU;
    const shelterInput = options.hailRiskMultiplier ?? 1;
    const shelter = Number.isFinite(shelterInput)
      ? Math.max(0, shelterInput)
      : 1;
    hailSwath01 = Math.min(1, Math.max(0, 1 - dist) * swath.peak * shelter);
  }
  const driftRoll = uniform(
    seed,
    'weather',
    day,
    `${chunkKey}/${phase}/d`,
    salt,
  );
  // Wind speed sets how much drift there can be; wind direction sets which
  // side of the field is downwind. A `windU >= 0` test was always true for
  // `windMs`, so calm air previously drifted exactly as hard as a gale.
  const windScale = Number.isFinite(windU)
    ? Math.min(1, Math.max(0, windU) / DRIFT_WIND_REFERENCE_MS)
    : 0;
  let downwind = geometry.columnFraction;
  const direction = options.windDirectionDeg;
  if (direction !== undefined && Number.isFinite(direction)) {
    const eastComponent = Math.sin((direction * Math.PI) / 180);
    if (Math.abs(eastComponent) > 1e-9) {
      downwind =
        eastComponent >= 0
          ? geometry.columnFraction
          : 1 - geometry.columnFraction;
    }
  }
  const driftExposure01 =
    windScale > 0 && driftRoll < DRIFT_EXPOSURE_FACTOR * downwind * windScale
      ? Math.min(1, (0.3 + downwind * 0.7) * windScale)
      : 0;
  return { tempDeltaC, precipFactor, hailSwath01, driftExposure01 };
}

/**
 * Applies one tick of cell weather to running moisture/temperature inputs.
 * Pure helper: converts a day-level precip/temp slice into per-cell inputs
 * for `waterCellTick` (precip x cell factor) and thermal quality (T + delta).
 */
export function cellWeatherInputs(
  dayPrecipMm: number,
  dayTMinC: number,
  dayTMaxC: number,
  delta: CellWeatherDelta,
): {
  readonly precipMm: number;
  readonly tMinC: number;
  readonly tMaxC: number;
} {
  return {
    precipMm: Math.max(0, dayPrecipMm * delta.precipFactor),
    tMinC: Math.round((dayTMinC + delta.tempDeltaC) * 10) / 10,
    tMaxC: Math.round((dayTMaxC + delta.tempDeltaC) * 10) / 10,
  };
}

export interface StandardCellWeatherInput {
  readonly seed: string;
  readonly fieldId: string;
  readonly weather: DailyWeather;
  readonly day: number;
  readonly widthM: number;
  readonly lengthM: number;
  readonly cols: number;
  readonly rows: number;
  readonly col: number;
  readonly row: number;
  readonly locationM?: FieldLocation;
  readonly profile?: FieldWeatherProfile;
  readonly hailProbability?: number;
  readonly windDirectionDeg?: number;
}

export interface StandardCellWeather {
  readonly precipMm: number;
  readonly tMinC: number;
  readonly tMaxC: number;
  readonly correlation: number;
  readonly evidenceStatus?: EvidenceStatus;
  readonly hailSwath01?: number;
}

export function standardCellWeatherFor(
  input: StandardCellWeatherInput,
): StandardCellWeather {
  if (!Number.isInteger(input.day) || input.day < 1 || input.day > 365) {
    throw new RangeError('day must be between 1 and 365');
  }
  if (input.weather.day !== input.day) {
    throw new RangeError('weather day must match the requested cell day');
  }
  if (input.fieldId.length === 0)
    throw new RangeError('fieldId must not be empty');
  for (const [label, value] of [
    ['width', input.widthM],
    ['length', input.lengthM],
    ['columns', input.cols],
    ['rows', input.rows],
  ] as const) {
    if (!Number.isFinite(value) || value <= 0) {
      throw new RangeError(`${label} must be finite and positive`);
    }
  }
  if (
    !Number.isInteger(input.row) ||
    !Number.isInteger(input.col) ||
    input.row < 0 ||
    input.row >= input.rows ||
    input.col < 0 ||
    input.col >= input.cols
  ) {
    throw new RangeError('cell row and column must be inside the grid');
  }
  const location = input.locationM ?? input.profile?.locationM;
  const geometry = cellGeometryFor({
    seed: input.seed,
    day: input.day,
    fieldId: input.fieldId,
    ...(location === undefined ? {} : { locationM: location }),
    widthM: input.widthM,
    lengthM: input.lengthM,
    cols: input.cols,
    rows: input.rows,
    col: input.col,
    row: input.row,
  });
  const correlation = geometry.correlation;
  const salt = input.row * input.cols + input.col;
  const phase = `standard/${input.fieldId}/cell`;
  const residual =
    0.9 + 0.2 * uniform(input.seed, 'weather', input.day, `${phase}/p`, salt);
  const factor = cellPrecipFactorFor({
    correlation,
    residual,
    ...(input.weather.isWetDay === undefined
      ? {}
      : { isWetDay: input.weather.isWetDay }),
    ...(input.weather.convectiveCellIntensity === undefined
      ? {}
      : { convectiveCellIntensity: input.weather.convectiveCellIntensity }),
  });
  const rawTempDeltaC =
    (uniform(input.seed, 'weather', input.day, `${phase}/t`, salt) - 0.5) * 1.0;
  const elevation = input.profile?.relativeElevationM ?? 0;
  const pocket = input.profile?.frostPocketOffsetC ?? 0;
  if (!Number.isFinite(elevation) || !Number.isFinite(pocket)) {
    throw new RangeError('profile elevation and frost pocket must be finite');
  }
  const shelter = input.profile?.hailRiskMultiplier ?? 1;
  if (!Number.isFinite(shelter) || shelter < 0) {
    throw new RangeError(
      'hail risk multiplier must be finite and non-negative',
    );
  }
  const profileTemp = boundedProfileTempDeltaC(elevation, pocket);
  const tempDeltaC = rawTempDeltaC + profileTemp;
  const probability = input.hailProbability ?? 0;
  let hailSwath01: number | undefined;
  if (probability > 0) {
    const swath = hailSwathForDay(
      input.seed,
      input.fieldId,
      input.day,
      probability,
      input.windDirectionDeg ?? 90,
      location,
    );
    if (swath.active && swath.halfWidthU > 0) {
      const dist =
        Math.abs(geometry.columnFraction - swath.centreU) / swath.halfWidthU;
      hailSwath01 = Math.min(1, Math.max(0, 1 - dist) * swath.peak * shelter);
    }
  }
  return {
    precipMm: Math.max(
      0,
      Math.round(input.weather.precipMm * factor * 10) / 10,
    ),
    tMinC: Math.round((input.weather.tMinC + tempDeltaC) * 10) / 10,
    tMaxC: Math.round((input.weather.tMaxC + tempDeltaC) * 10) / 10,
    correlation: Math.round(correlation * 1000) / 1000,
    evidenceStatus: evidenceStatusFor('realism-hail-swath-geometry'),
    ...(hailSwath01 === undefined ? {} : { hailSwath01 }),
  };
}
