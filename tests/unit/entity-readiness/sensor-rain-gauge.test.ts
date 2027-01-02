/** Acceptance regressions for the rain_gauge entity-readiness findings. */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  catalogSensorCoversMoisture,
  createInstalledSensor,
  SENSOR_CATALOG,
  SENSOR_FOCUS_KINDS,
  SENSOR_STATE_KIND_BY_CATALOG_ID,
  sensorKindsForFocus,
  sensorResidualCents,
  sensorStateKindForCatalog,
} from '../../../src/farmbench/engine/info-sensors.ts';
import {
  moistureNoiseMultiplier,
  moistureSensorCoverage,
  sensorIrrigationAdvice,
} from '../../../src/farmbench/engine/sensor-irrigation.ts';
import { SENSOR_KINDS } from '../../../src/farmbench/engine/state/invariants-sensing-marketing-water.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { toSensorState } from '../../../src/farmbench/tools/registry/info-records.ts';
import {
  findTool,
  providerVisibleTools,
} from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#sensor-rain-gauge]]
const SEED = 'rain-gauge-readiness';

type Rec = Record<string, unknown>;

function record(value: unknown): Rec {
  return typeof value === 'object' && value !== null ? (value as Rec) : {};
}

describe('rain gauge entity-readiness regressions', () => {
  test('RG-04: gauge tightens moisture scouting and irrigation advice by the same band', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const bought = await invokeTool(session, 'buy_sensor', {
      sensorId: 'rain_gauge',
      fieldId: field.id,
    });
    expect(bought.code).toBe('OK');

    const visit = await invokeTool(session, 'scout_field_visit', {
      fieldId: field.id,
      focus: 'moisture',
    });
    expect(visit.code).toBe('OK');
    expect(Number(record(visit.data)['sensorMultiplier'])).toBeCloseTo(0.72, 6);

    const state = session.run.state;
    const current = {
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    };
    expect(
      moistureNoiseMultiplier(state.sensors, field.id, current),
    ).toBeCloseTo(0.72, 6);
    expect(moistureSensorCoverage(state.sensors, field.id, current)).toBe(1);
    const advice = sensorIrrigationAdvice(field, state.sensors, current, SEED);
    expect(advice.noiseMultiplier).toBeCloseTo(0.72, 6);
  });

  test('RG-04: one authority decides which hardware covers moisture', () => {
    expect(sensorKindsForFocus('moisture')).toEqual([
      ...SENSOR_FOCUS_KINDS.moisture,
    ]);
    expect(catalogSensorCoversMoisture('rain_gauge')).toBe(true);
    expect(catalogSensorCoversMoisture('soil_moisture_probe')).toBe(true);
    expect(catalogSensorCoversMoisture('farm_weather_station')).toBe(true);
    expect(catalogSensorCoversMoisture('market_terminal')).toBe(false);
    expect(catalogSensorCoversMoisture('unknown_sensor')).toBeUndefined();

    const installed = createInstalledSensor({
      id: 'SEN-rain_gauge-0-1-1',
      sensorId: 'rain_gauge',
      fieldId: 'F-1',
      installedAt: { yearIndex: 0, day: 1 },
    });
    expect(sensorKindsForFocus('moisture')).toContain(installed.kind);
    const mirrored = toSensorState(installed);
    expect(
      moistureNoiseMultiplier([mirrored], 'F-1', { yearIndex: 0, day: 2 }),
    ).toBeCloseTo(0.72, 6);
  });

  test('RG-04: the rain gauge description matches its real effects', () => {
    const rain = SENSOR_CATALOG.find((row) => row.id === 'rain_gauge');
    if (rain === undefined) throw new TypeError('missing rain gauge');
    expect(rain.description).toContain('moisture');
    expect(rain.description).toContain('scouting');
    expect(rain.description).toContain('irrigation advice');
    expect(rain.noiseMultiplier).toBe(0.72);
  });

  test('RG-05: get_sensors returns the per-focus multipliers it advertises', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const bought = await invokeTool(session, 'buy_sensor', {
      sensorId: 'rain_gauge',
      fieldId: field.id,
    });
    expect(bought.code).toBe('OK');
    const listed = await invokeTool(session, 'get_sensors', {
      fieldId: field.id,
    });
    expect(listed.code).toBe('OK');
    const data = record(listed.data);
    const noise = record(data['noiseByFocus']);
    expect(Number(noise['pest'])).toBeCloseTo(0.72, 6);
    expect(Number(noise['nutrient'])).toBe(1);
    expect(noise['fieldId']).toBe(field.id);

    const tool = findTool('get_sensors');
    if (tool === undefined) throw new TypeError('missing get_sensors');
    expect(tool.description).toContain('noise multiplier by focus');
    expect(Object.keys(data)).toContain('noiseByFocus');
  });

  test('RG-06: list_sensors is not advertised alongside get_sensors', () => {
    const names = providerVisibleTools().map((tool) => tool.name);
    expect(names).not.toContain('list_sensors');
    expect(names).toContain('get_sensors');
  });

  test('RG-07: installed sensor counts exclude expired gauges', async () => {
    const run = await createRun({ seed: SEED });
    const field = run.state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const installed = createInstalledSensor({
      id: 'SEN-rain_gauge-0-1-1',
      sensorId: 'rain_gauge',
      fieldId: field.id,
      installedAt: { yearIndex: 0, day: 1 },
    });
    const expired = {
      ...installed,
      expiresYearIndex: 0,
      expiresDay: 1,
    };
    const baseState = run.state;
    const expiredState = {
      ...baseState,
      clock: clockAtTick(baseState.clock.ticks + 4),
      sensors: [toSensorState(expired)],
      extendedSystems: {
        ...baseState.extendedSystems,
        infoNetwork: {
          ...(baseState.extendedSystems?.infoNetwork ?? { rumours: 0 }),
          sensors: [expired],
        },
      },
    };
    const session = createSession({ ...run, state: expiredState });
    const listed = await invokeTool(session, 'get_sensors');
    expect(listed.code).toBe('OK');
    const data = record(listed.data);
    expect(data['activeCount']).toBe(0);
    expect(data['expiredCount']).toBe(1);
    expect((data['sensors'] as readonly unknown[]).length).toBe(0);
    expect((data['expired'] as readonly unknown[]).length).toBe(1);

    const freshSession = createSession(await createRun({ seed: SEED }));
    const freshField = freshSession.run.state.fields[0];
    if (freshField === undefined) throw new TypeError('no field');
    const bought = await invokeTool(freshSession, 'buy_sensor', {
      sensorId: 'rain_gauge',
      fieldId: freshField.id,
    });
    expect(bought.code).toBe('OK');
    const freshListed = await invokeTool(freshSession, 'get_sensors');
    expect(record(freshListed.data)['activeCount']).toBe(1);
    expect(record(freshListed.data)['expiredCount']).toBe(0);
  });

  test('RG-08: mirrored kinds stay inside the invariant and residual never exceeds cost', () => {
    for (const kind of Object.values(SENSOR_STATE_KIND_BY_CATALOG_ID)) {
      expect(SENSOR_KINDS.has(kind)).toBe(true);
    }
    for (const row of SENSOR_CATALOG) {
      const installed = createInstalledSensor({
        id: `SEN-${row.id}-0-1-1`,
        sensorId: row.id,
        fieldId: row.coverageAcres === null ? null : 'F-1',
        installedAt: { yearIndex: 0, day: 1 },
      });
      const mirrored = toSensorState(installed);
      expect(SENSOR_KINDS.has(mirrored.kind)).toBe(true);
      expect(sensorStateKindForCatalog(installed)).toBe(mirrored.kind);
      expect(sensorResidualCents(mirrored.kind)).toBeLessThanOrEqual(
        row.costCents,
      );
    }
    expect(sensorResidualCents('soil_moisture')).toBe(18_000);
    expect(sensorResidualCents('field_sensor')).toBe(18_000);
    expect(sensorResidualCents('herd_collar')).toBe(0);
  });
});
