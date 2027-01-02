/** Defines purchasable observation hardware and its published fidelity benefit. */

import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import {
  addInfoDays,
  type InfoDate,
  type InstalledSensor,
  infoNotExpired,
  type ScoutingFocus,
  type SensorKind,
} from './info-state.ts';
import type { SensorState } from './state/sensing-state.ts';

/** One purchasable sensor or station in the information catalog. */
export interface SensorDefinition {
  readonly id: string;
  readonly name: string;
  readonly kind: SensorKind;
  readonly costCents: number;
  readonly installOwnerHours: number;
  /** Covered acres for a field device, or null for a farm-wide device. */
  readonly coverageAcres: number | null;
  readonly lifetimeDays: number;
  /** Multiplier applied to observation noise; must be in (0, 1]. */
  readonly noiseMultiplier: number;
  readonly description: string;
}

// @lat: [[information-programs#Information, programs, and insurance#Sensors and subscriptions]]
/**
 * Published hardware catalog.
 *
 * Prices, lifetimes and noise reductions are provisional but explicit. A device
 * only improves the fidelity of an observation; it never exposes engine truth.
 */
export const SENSOR_CATALOG: readonly SensorDefinition[] = [
  {
    id: 'rain_gauge',
    name: 'Tipping-bucket rain gauge',
    kind: 'field_sensor',
    costCents: 180_00,
    installOwnerHours: 1,
    coverageAcres: 80,
    lifetimeDays: 1_825,
    noiseMultiplier: 0.72,
    description:
      'Field rainfall and canopy-wetness observations that sharpen moisture, pest, weed and stand scouting and the field moisture reading behind irrigation advice.',
  },
  {
    id: 'soil_moisture_probe',
    name: 'Soil moisture probe',
    kind: 'soil_probe',
    costCents: 240_00,
    installOwnerHours: 1.5,
    coverageAcres: 60,
    lifetimeDays: 1_460,
    noiseMultiplier: 0.62,
    description:
      'Root-zone moisture and nutrient reads with reduced sampling error.',
  },
  {
    id: 'yield_monitor',
    name: 'Yield monitor',
    kind: 'field_sensor',
    costCents: 420_00,
    installOwnerHours: 2,
    coverageAcres: 120,
    lifetimeDays: 3_650,
    noiseMultiplier: 0.6,
    description:
      'Per-pass yield observation with a tighter published error band, plus narrower strip-trial confidence bands and tighter pest, weed, stand and moisture scouting.',
  },
  {
    id: 'farm_weather_station',
    name: 'On-farm weather station',
    kind: 'weather_station',
    costCents: 650_00,
    installOwnerHours: 4,
    coverageAcres: null,
    lifetimeDays: 3_650,
    noiseMultiplier: 0.5,
    description:
      'Farm-wide temperature, rain, wind and ET observations; improves weather advice and moisture scouting.',
  },
  {
    id: 'market_terminal',
    name: 'Market data terminal',
    kind: 'market_terminal',
    costCents: 120_00,
    installOwnerHours: 0.5,
    coverageAcres: null,
    lifetimeDays: 1_825,
    noiseMultiplier: 0.7,
    description:
      'Delayed quote feed with a small reduction in price-advice noise.',
  },
];

const SENSOR_BY_ID: ReadonlyMap<string, SensorDefinition> = new Map(
  SENSOR_CATALOG.map((sensor) => [sensor.id, sensor]),
);

/**
 * One authority for which catalog sensor kinds improve each scouting focus.
 * Purpose: scouting visits, irrigation advice and the published `get_sensors`
 * readout must agree on whether a field sensor covers moisture; an inline list
 * in any one caller silently dropped the rain gauge from a moisture visit.
 * Owner: engine/info-sensors.ts. Sync: `sensorKindsForFocus` and the
 * moisture-sensor test in `engine/sensor-irrigation.ts` read this map.
 */
export const SENSOR_FOCUS_KINDS: Readonly<
  Record<ScoutingFocus, readonly SensorKind[]>
> = {
  pest: ['field_sensor'],
  weed: ['field_sensor'],
  stand: ['field_sensor'],
  nutrient: ['soil_probe'],
  moisture: ['weather_station', 'soil_probe', 'field_sensor'],
};

/**
 * One authority mapping a catalog sensor id to the public `SensorState.kind`
 * that mirrors it. Purpose: `toSensorState` and `sensorResidualCents` must not
 * invent kind strings that are absent from the sensing seam invariant, and the
 * rain gauge's mirrored `soil_moisture` role must be an explicit row rather
 * than a coincidental kind value.
 */
export const SENSOR_STATE_KIND_BY_CATALOG_ID: Readonly<
  Record<string, SensorState['kind']>
> = {
  rain_gauge: 'soil_moisture',
  soil_moisture_probe: 'soil_probe',
  yield_monitor: 'yield_monitor',
  farm_weather_station: 'weather_station',
  market_terminal: 'imagery',
};

/** Maps a catalog sensor record to the mirrored public `SensorState.kind`. */
export function sensorStateKindForCatalog(sensor: {
  readonly sensorId: string;
  readonly kind: string;
}): SensorState['kind'] {
  const mapped = SENSOR_STATE_KIND_BY_CATALOG_ID[sensor.sensorId];
  if (mapped !== undefined) return mapped;
  if (sensor.kind === 'weather_station') return 'weather_station';
  if (sensor.kind === 'soil_probe') return 'soil_probe';
  if (sensor.kind === 'market_terminal') return 'imagery';
  return 'yield_monitor';
}

/** Whether a catalog sensor id covers the moisture reading. */
export function catalogSensorCoversMoisture(
  sensorId: string,
): boolean | undefined {
  const definition = SENSOR_BY_ID.get(sensorId);
  if (definition === undefined) return undefined;
  return SENSOR_FOCUS_KINDS.moisture.includes(definition.kind);
}

export function publishedSensorNoiseMultiplier(
  sensorId: string,
): number | undefined {
  return SENSOR_BY_ID.get(sensorId)?.noiseMultiplier;
}

/** Published service lifetime in days for a catalog sensor id, if known. */
export function publishedSensorLifetimeDays(
  sensorId: string,
): number | undefined {
  return SENSOR_BY_ID.get(sensorId)?.lifetimeDays;
}

/** Catalog expiry for a sensor installed on a date, or undefined when unknown. */
export function sensorCatalogExpiry(
  installedAt: InfoDate,
  sensorId: string,
): InfoDate | undefined {
  const lifetimeDays = publishedSensorLifetimeDays(sensorId);
  return lifetimeDays === undefined
    ? undefined
    : addInfoDays(installedAt, lifetimeDays);
}

/** Looks up a catalog sensor or throws for an unknown id. */
export function sensorDefinition(sensorId: string): SensorDefinition {
  const sensor = SENSOR_BY_ID.get(sensorId);
  if (sensor === undefined) {
    throw new RangeError(`unknown sensor: ${sensorId}`);
  }
  return sensor;
}

/** Returns whether a field device may be installed on the supplied field. */
export function sensorAppliesToField(
  sensor: SensorDefinition,
  fieldId: string | null,
  farm?: { readonly fields: readonly { readonly id: string }[] },
): boolean {
  if (sensor.coverageAcres === null) return true;
  if (fieldId === null) return false;
  if (farm === undefined) return true;
  return farm.fields.some((field) => field.id === fieldId);
}

/** Builds a bounded installed-sensor record from a catalog definition. */
export function createInstalledSensor(input: {
  readonly id: string;
  readonly sensorId: string;
  readonly fieldId: string | null;
  readonly installedAt: InfoDate;
  readonly farm?: { readonly fields: readonly { readonly id: string }[] };
}): InstalledSensor {
  const sensor = sensorDefinition(input.sensorId);
  if (!sensorAppliesToField(sensor, input.fieldId, input.farm)) {
    throw new RangeError(`${sensor.id} requires a valid field assignment`);
  }
  // A farm-wide device has no field scope; storing a caller's field id here
  // would make the install look field-bound and refuse its own replacement.
  const fieldId = sensor.coverageAcres === null ? null : input.fieldId;
  const expires = addInfoDays(input.installedAt, sensor.lifetimeDays);
  return {
    id: input.id,
    sensorId: sensor.id,
    kind: sensor.kind,
    fieldId,
    installedAt: input.installedAt,
    expiresYearIndex: expires.yearIndex,
    expiresDay: expires.day,
    noiseMultiplier: sensor.noiseMultiplier,
    coverageAcres: sensor.coverageAcres,
    costCents: sensor.costCents,
  };
}

/** Lists installed sensors that still report on the current date. */
export function activeSensors(
  sensors: readonly InstalledSensor[] | undefined,
  current: InfoDate,
): readonly InstalledSensor[] {
  return (sensors ?? []).filter((sensor) =>
    infoNotExpired(
      {
        expiresYearIndex: sensor.expiresYearIndex,
        expiresDay: sensor.expiresDay,
      },
      current,
    ),
  );
}

/**
 * Live service state of one installed sensor, joined from the sensing seam.
 * Purpose: the installed record only carries the catalog baseline, while drift
 * and accuracy are accrued nightly and recovered by recalibration in
 * `state.sensors`; a listing that showed only the catalog multiplier hid how
 * far a device had degraded before the drift notice arrived.
 */
export interface SensorServiceState {
  readonly active: boolean;
  readonly drift: number;
  readonly accuracy: number;
  readonly outageUntilYearIndex?: number;
  readonly outageUntilDay?: number;
}

/** Joins `state.sensors` service state onto an installed sensor record. */
export function sensorServiceStateFor(
  sensors: readonly SensorState[] | undefined,
  installed: InstalledSensor,
): SensorServiceState {
  const live = (sensors ?? []).find((entry) => entry.id === installed.id);
  const baselineAccuracy = Math.max(
    0,
    Math.min(1, 1 - installed.noiseMultiplier),
  );
  return {
    active: live?.active ?? true,
    drift: live?.drift ?? 0,
    accuracy: live?.accuracy ?? baselineAccuracy,
    ...(live?.outageUntilYearIndex === undefined
      ? {}
      : { outageUntilYearIndex: live.outageUntilYearIndex }),
    ...(live?.outageUntilDay === undefined
      ? {}
      : { outageUntilDay: live.outageUntilDay }),
  };
}

export function duplicateActiveSensor(
  sensors: readonly InstalledSensor[] | undefined,
  sensorId: string,
  fieldId: string | null,
  current: InfoDate,
): InstalledSensor | undefined {
  return activeSensors(sensors, current).find(
    (sensor) =>
      sensor.sensorId === sensorId &&
      (sensor.coverageAcres === null || sensor.fieldId === fieldId),
  );
}

/** Clamps a bounded index to the unit interval. */
function clampUnit(value: number): number {
  return Math.max(0, Math.min(1, value));
}

/**
 * Share of a field one sensor's published coverage reaches, 0..1.
 * Purpose: `coverageAcres` is published on every catalog row, so a 60-acre
 * probe cannot deliver its full noise cut across a 200-acre field. Farm-wide
 * devices (`coverageAcres === null`) and callers that do not know the field
 * size keep the full share. Owner: engine/info-sensors.ts.
 */
export function sensorCoverageShare(
  coverageAcres: number | null | undefined,
  fieldAcres: number | undefined,
  farmWide: boolean,
): number {
  if (farmWide) return 1;
  if (
    coverageAcres === null ||
    coverageAcres === undefined ||
    !Number.isFinite(coverageAcres) ||
    coverageAcres <= 0
  ) {
    return 1;
  }
  if (
    fieldAcres === undefined ||
    !Number.isFinite(fieldAcres) ||
    fieldAcres <= 0
  ) {
    return 1;
  }
  return Math.max(0, Math.min(1, coverageAcres / fieldAcres));
}

/** Noise multiplier one sensor's service tells the band, scaled by coverage. */
export function coverageScaledNoise(
  serviceNoise: number,
  coverageShare: number,
): number {
  const noise = clampUnit(serviceNoise);
  const share = clampUnit(coverageShare);
  return 1 - (1 - noise) * share;
}

/**
 * Combines a catalog noise multiplier with the live service state of the same
 * unit. Purpose: the installed record carries only the fresh catalog baseline,
 * while drift and accuracy are accrued nightly in the sensing mirror; without
 * this the weather band never widens for the drift notice the agent is billed
 * to clear. Owner: engine/info-sensors.ts. Sync: the irrigation advice curve
 * in engine/sensor-irrigation.ts reads the same helper.
 */
export function sensorServiceNoiseMultiplier(
  baselineNoise: number,
  service: { readonly drift?: number; readonly accuracy?: number } | undefined,
): number {
  const baseline = clampUnit(baselineNoise);
  if (service === undefined) return baseline;
  const drift = clampUnit(service.drift ?? 0);
  const accuracy = clampUnit(service.accuracy ?? 1 - baseline);
  const accuracyFactor =
    baseline <= 0 ? 1 : Math.max(0.15, Math.min(1, (1 - accuracy) / baseline));
  // Drift only widens the band: the catalog multiplier is the fresh baseline,
  // never a floor that a paid recalibration could return to forever.
  return Math.max(0.15, Math.min(1, baseline * (1 + drift) * accuracyFactor));
}

/** Returns the combined noise multiplier from sensors of the supplied kinds. */
export function sensorNoiseMultiplier(
  sensors: readonly InstalledSensor[] | undefined,
  kinds: readonly SensorKind[],
  fieldId: string | null,
  current: InfoDate,
  serviceSensors?: readonly SensorState[],
  fieldAcres?: number,
): number {
  let multiplier = 1;
  const seen = new Set<string>();
  for (const sensor of activeSensors(sensors, current)) {
    if (!kinds.includes(sensor.kind)) continue;
    if (sensor.fieldId !== null && sensor.fieldId !== fieldId) continue;
    const key = `${sensor.sensorId}:${sensor.fieldId ?? '*'}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const service = serviceSensors?.find((entry) => entry.id === sensor.id);
    const share = sensorCoverageShare(
      sensor.coverageAcres,
      fieldAcres,
      sensor.fieldId === null,
    );
    multiplier *= coverageScaledNoise(
      sensorServiceNoiseMultiplier(sensor.noiseMultiplier, service),
      share,
    );
  }
  return Math.max(0.15, Math.min(1, multiplier));
}

/** Returns the sensor kinds that improve a given scouting focus. */
export function sensorKindsForFocus(
  focus: ScoutingFocus,
): readonly SensorKind[] {
  return SENSOR_FOCUS_KINDS[focus] ?? [];
}

/** Returns the observation-noise multiplier for a scouting focus. */
export function scoutingSensorMultiplier(
  sensors: readonly InstalledSensor[] | undefined,
  focus: ScoutingFocus,
  fieldId: string,
  current: InfoDate,
  serviceSensors?: readonly SensorState[],
  fieldAcres?: number,
): number {
  return sensorNoiseMultiplier(
    sensors,
    sensorKindsForFocus(focus),
    fieldId,
    current,
    serviceSensors,
    fieldAcres,
  );
}

/** Returns the farm-wide weather-station noise multiplier. */
export function weatherSensorMultiplier(
  sensors: readonly InstalledSensor[] | undefined,
  current: InfoDate,
  serviceSensors?: readonly SensorState[],
): number {
  return sensorNoiseMultiplier(
    sensors,
    ['weather_station'],
    null,
    current,
    serviceSensors,
  );
}

/** Returns the price-observation noise multiplier from market hardware. */
export function marketSensorMultiplier(
  sensors: readonly InstalledSensor[] | undefined,
  current: InfoDate,
  serviceSensors?: readonly SensorState[],
): number {
  return sensorNoiseMultiplier(
    sensors,
    ['market_terminal'],
    null,
    current,
    serviceSensors,
  );
}

/**
 * Published settlement effect of a sensor kind. Only hardware that narrows
 * the soil-moisture reading used by `schedule_irrigation` changes a settlement
 * input; the other devices improve advisory observations only.
 */
export function sensorSettlementEffect(
  kind: SensorKind,
): 'advised_irrigation_depth' | 'none' {
  return kind === 'soil_probe' || kind === 'weather_station'
    ? 'advised_irrigation_depth'
    : 'none';
}

/**
 * Residual value of a public sensor kind, derived from the same catalog that
 * `buy_sensor` debits. Valuation must price an installed sensor at or below its
 * purchase cost so buying one cannot mint net asset value. A caller that names
 * an unknown catalog id gets 0 rather than a sibling device's price.
 */
export function sensorResidualCents(kind: string, sensorId?: string): number {
  if (sensorId !== undefined) {
    const matched = SENSOR_CATALOG.find((entry) => entry.id === sensorId);
    return matched === undefined ? 0 : matched.costCents;
  }
  // A catalog kind (e.g. `field_sensor`) prices at the cheapest device of that
  // kind so a fallback can never exceed the purchase cost.
  const byKind = SENSOR_CATALOG.filter((entry) => entry.kind === kind);
  if (byKind.length > 0) {
    return byKind.reduce(
      (total, entry) => Math.min(total, entry.costCents),
      Number.POSITIVE_INFINITY,
    );
  }
  // Mirror kinds resolve through the same mapping `toSensorState` uses, so the
  // fallback cannot drift onto a kind absent from the sensing seam invariant.
  const catalogId = Object.entries(SENSOR_STATE_KIND_BY_CATALOG_ID).find(
    ([, stateKind]) => stateKind === kind,
  )?.[0];
  if (catalogId === undefined) return 0;
  return sensorDefinition(catalogId).costCents;
}

/**
 * Base half-width of the per-pass field yield observation, in percent of the
 * projected yield. Purpose: the yield monitor's advertised capability is a
 * tighter yield view, so the observation band must be a published multiple of
 * the installed field-sensor noise multiplier rather than a fixed number.
 * Owner: engine/info-sensors.ts. Sync: `observeFieldYieldPerAcre` is the one
 * yield-observation authority; calls read `sensorNoiseMultiplier` over
 * `['field_sensor']` with the field's acres so coverage applies.
 */
export const YIELD_OBSERVATION_BASE_ERROR_PCT = 10;

/**
 * One noisy per-pass yield reading for a field. The value is a uniform draw
 * inside the published band around the engine's projected yield, never the
 * engine truth itself, so a yield monitor narrows the band without leaking the
 * canonical settlement yield.
 */
export interface FieldYieldObservation {
  readonly fieldId: string;
  readonly yieldPerAcre: number;
  readonly errorBandPerAcre: number;
  readonly errorBandPct: number;
  readonly noiseMultiplier: number;
  readonly sensorIds: readonly string[];
  readonly basis: 'projected-harvest-yield';
  readonly settlementInput: false;
  readonly enablingTool: 'buy_sensor';
}

/** Rounds a non-negative yield figure to two decimals. */
function roundYield(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Builds the per-pass yield observation for one field. Purpose: publish a noisy
 * reading of the projected harvest yield whose band is narrowed by active
 * field sensors (the yield monitor among them), so the monitor's advertised
 * yield benefit is a real observation instead of stripped-trial-only noise.
 * Owner: engine/info-sensors.ts. Sync: `get_field_harvest_outlook` publishes
 * this block; the canonical yield is passed in, never re-derived here.
 */
export function observeFieldYieldPerAcre(input: {
  readonly fieldId: string;
  readonly canonicalYieldPerAcre: number;
  readonly sensors: readonly InstalledSensor[] | undefined;
  readonly current: InfoDate;
  readonly seed: string;
  readonly serviceSensors?: readonly SensorState[];
  readonly fieldAcres?: number;
}): FieldYieldObservation {
  const canonical = Number.isFinite(input.canonicalYieldPerAcre)
    ? Math.max(0, input.canonicalYieldPerAcre)
    : 0;
  const noiseMultiplier = sensorNoiseMultiplier(
    input.sensors,
    ['field_sensor'],
    input.fieldId,
    input.current,
    input.serviceSensors,
    input.fieldAcres,
  );
  const sensorIds = activeSensors(input.sensors, input.current)
    .filter(
      (sensor) =>
        sensor.kind === 'field_sensor' &&
        (sensor.fieldId === null || sensor.fieldId === input.fieldId),
    )
    .map((sensor) => sensor.sensorId);
  const bandPct = YIELD_OBSERVATION_BASE_ERROR_PCT * noiseMultiplier;
  const band = canonical * (bandPct / 100);
  const phase = rngPhaseCoordinate(
    input.current.yearIndex,
    'observe',
    'yield-observation',
    input.fieldId,
  );
  const draw = uniform(input.seed, 'advice', input.current.day, phase, 0);
  const observed = Math.max(0, canonical + (draw * 2 - 1) * band);
  return {
    fieldId: input.fieldId,
    yieldPerAcre: roundYield(observed),
    errorBandPerAcre: roundYield(band),
    errorBandPct: Math.round(bandPct * 10) / 10,
    noiseMultiplier: Math.round(noiseMultiplier * 1000) / 1000,
    sensorIds,
    basis: 'projected-harvest-yield',
    settlementInput: false,
    enablingTool: 'buy_sensor',
  };
}
