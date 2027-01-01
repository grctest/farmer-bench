/** Defines purchasable observation hardware and its published fidelity benefit. */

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
      'Field rainfall and canopy-wetness observations with a modest noise reduction.',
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
      'Per-pass yield and stand observations; makes strip-trial results more precise.',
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
  const expires = addInfoDays(input.installedAt, sensor.lifetimeDays);
  return {
    id: input.id,
    sensorId: sensor.id,
    kind: sensor.kind,
    fieldId: input.fieldId,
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

/** Returns the combined noise multiplier from sensors of the supplied kinds. */
export function sensorNoiseMultiplier(
  sensors: readonly InstalledSensor[] | undefined,
  kinds: readonly SensorKind[],
  fieldId: string | null,
  current: InfoDate,
): number {
  let multiplier = 1;
  const seen = new Set<string>();
  for (const sensor of activeSensors(sensors, current)) {
    if (!kinds.includes(sensor.kind)) continue;
    if (sensor.fieldId !== null && sensor.fieldId !== fieldId) continue;
    const key = `${sensor.sensorId}:${sensor.fieldId ?? '*'}`;
    if (seen.has(key)) continue;
    seen.add(key);
    multiplier *= sensor.noiseMultiplier;
  }
  return Math.max(0.15, Math.min(1, multiplier));
}

/** Returns the sensor kinds that improve a given scouting focus. */
export function sensorKindsForFocus(
  focus: ScoutingFocus,
): readonly SensorKind[] {
  if (focus === 'nutrient') return ['soil_probe'];
  if (focus === 'moisture') {
    return ['weather_station', 'soil_probe', 'field_sensor'];
  }
  if (focus === 'pest' || focus === 'weed' || focus === 'stand') {
    return ['field_sensor'];
  }
  return [];
}

/** Returns the observation-noise multiplier for a scouting focus. */
export function scoutingSensorMultiplier(
  sensors: readonly InstalledSensor[] | undefined,
  focus: ScoutingFocus,
  fieldId: string,
  current: InfoDate,
): number {
  return sensorNoiseMultiplier(
    sensors,
    sensorKindsForFocus(focus),
    fieldId,
    current,
  );
}

/** Returns the farm-wide weather-station noise multiplier. */
export function weatherSensorMultiplier(
  sensors: readonly InstalledSensor[] | undefined,
  current: InfoDate,
): number {
  return sensorNoiseMultiplier(sensors, ['weather_station'], null, current);
}

/** Returns the price-observation noise multiplier from market hardware. */
export function marketSensorMultiplier(
  sensors: readonly InstalledSensor[] | undefined,
  current: InfoDate,
): number {
  return sensorNoiseMultiplier(sensors, ['market_terminal'], null, current);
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
 * purchase cost so buying one cannot mint net asset value.
 */
export function sensorResidualCents(kind: string, sensorId?: string): number {
  if (sensorId !== undefined) {
    const matched = SENSOR_CATALOG.find((entry) => entry.id === sensorId);
    if (matched !== undefined) return matched.costCents;
  }
  if (kind === 'field_sensor' || kind === 'yield_monitor') {
    const byKind = SENSOR_CATALOG.filter((entry) => entry.kind === kind);
    if (byKind.length > 0) {
      return byKind.reduce(
        (total, entry) => Math.min(total, entry.costCents),
        Number.POSITIVE_INFINITY,
      );
    }
  }
  const catalogId: Record<string, string> = {
    soil_moisture: 'soil_moisture_probe',
    soil_probe: 'soil_moisture_probe',
    weather_station: 'farm_weather_station',
    market_terminal: 'market_terminal',
    imagery: 'market_terminal',
    yield_monitor: 'yield_monitor',
    field_sensor: 'rain_gauge',
  };
  const id = catalogId[kind];
  if (id === undefined) return 0;
  return sensorDefinition(id).costCents;
}
