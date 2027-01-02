/** Acceptance regressions for the farm_weather_station entity-readiness findings. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createInstalledSensor,
  sensorKindsForFocus,
} from '../../../src/farmbench/engine/info-sensors.ts';
import {
  advanceSensorDriftNight,
  recalibrateSensor,
  SENSOR_DRIFT_NOTICE_CODE,
} from '../../../src/farmbench/engine/sensor-irrigation.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#sensor-farm-weather-station]]
const SEED = 'farm-weather-station-readiness';

type Rec = Record<string, unknown>;

function record(value: unknown): Rec {
  return typeof value === 'object' && value !== null ? (value as Rec) : {};
}

function list(value: unknown): readonly unknown[] {
  return Array.isArray(value) ? value : [];
}

function bandWidth(value: unknown): number {
  const band = record(value);
  return Math.round((Number(band['p90']) - Number(band['p10'])) * 100) / 100;
}

async function firstForecastBandWidth(
  session: ReturnType<typeof createSession>,
): Promise<number> {
  const result = await invokeTool(session, 'get_weather_forecast', { days: 1 });
  expect(result.code).toBe('OK');
  const forecast = record(list(record(result.data)['forecasts'])[0]);
  return bandWidth(record(forecast['confidence'])['tMaxC']);
}

describe('farm weather station entity-readiness regressions', () => {
  test('WST-05: station drift widens the weather band and recalibration narrows it', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const bought = await invokeTool(session, 'buy_sensor', {
      sensorId: 'farm_weather_station',
    });
    expect(bought.code).toBe('OK');
    const freshWidth = await firstForecastBandWidth(session);
    const sensors = session.run.state.sensors ?? [];
    expect(sensors.length).toBe(1);
    const station = sensors[0];
    if (station === undefined) throw new TypeError('station missing');
    const driftedState = {
      ...session.run.state,
      sensors: sensors.map((entry) => ({ ...entry, drift: 0.6 })),
    };
    const driftedSession = createSession({ ...run, state: driftedState });
    const driftedWidth = await firstForecastBandWidth(driftedSession);
    expect(driftedWidth).toBeGreaterThan(freshWidth);

    const recovered = recalibrateSensor(
      driftedState,
      station.id,
      driftedState.clock,
    );
    expect(recovered.ok).toBe(true);
    if (!recovered.ok) return;
    const afterState = {
      ...driftedState,
      sensors: recovered.state.sensors,
      finance: recovered.state.finance,
      ledger: recovered.state.ledger,
    };
    const afterSession = createSession({ ...run, state: afterState });
    const afterWidth = await firstForecastBandWidth(afterSession);
    expect(afterWidth).toBeLessThan(driftedWidth);
    expect(afterWidth).toBeGreaterThanOrEqual(freshWidth);

    const nightClock = {
      ...driftedState.clock,
      day: driftedState.clock.day + 1,
      phase: 'night' as const,
    };
    const advanced = advanceSensorDriftNight(driftedState, nightClock);
    expect(
      advanced.notices.some((entry) => entry.code === SENSOR_DRIFT_NOTICE_CODE),
    ).toBe(true);
  });

  test('WST-06: a rain gauge tightens a moisture scouting visit', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const fieldId = session.run.state.fields[0]?.id;
    if (fieldId === undefined) throw new TypeError('no field');
    const before = await invokeTool(session, 'scout_field_visit', {
      fieldId,
      focus: 'moisture',
    });
    expect(before.code).toBe('OK');
    const bought = await invokeTool(session, 'buy_sensor', {
      sensorId: 'rain_gauge',
      fieldId,
    });
    expect(bought.code).toBe('OK');
    const after = await invokeTool(session, 'scout_field_visit', {
      fieldId,
      focus: 'moisture',
    });
    expect(after.code).toBe('OK');
    const beforeMultiplier = Number(record(before.data)['sensorMultiplier']);
    const afterMultiplier = Number(record(after.data)['sensorMultiplier']);
    expect(afterMultiplier).toBeLessThan(beforeMultiplier);
    expect(sensorKindsForFocus('moisture')).toContain('field_sensor');
    expect(sensorKindsForFocus('pest')).not.toContain('weather_station');
  });

  test('WST-07: farm-wide purchase reports and stores a null field scope', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const fieldId = session.run.state.fields[0]?.id;
    if (fieldId === undefined) throw new TypeError('no field');
    const bought = await invokeTool(session, 'buy_sensor', {
      sensorId: 'farm_weather_station',
      fieldId,
    });
    expect(bought.code).toBe('OK');
    const data = record(bought.data);
    expect(data['fieldId']).toBeNull();
    expect(record(list(data['installed'])[0])['fieldId']).toBeNull();
    expect(session.run.state.sensors?.[0]?.fieldId).toBeUndefined();

    const probeSession = createSession(await createRun({ seed: SEED }));
    const fieldProbe = await invokeTool(probeSession, 'buy_sensor', {
      sensorId: 'rain_gauge',
      fieldId: probeSession.run.state.fields[0]?.id ?? fieldId,
    });
    expect(fieldProbe.code).toBe('OK');
    expect(record(fieldProbe.data)['fieldId']).toBe(
      probeSession.run.state.fields[0]?.id ?? fieldId,
    );
  });

  test('WST-07: createInstalledSensor coerces a farm-wide device to a null field', () => {
    const installed = createInstalledSensor({
      id: 'SEN-weather-0-1-1',
      sensorId: 'farm_weather_station',
      fieldId: 'f1',
      installedAt: { yearIndex: 0, day: 1 },
    });
    expect(installed.fieldId).toBeNull();
    const gauge = createInstalledSensor({
      id: 'SEN-gauge-0-1-2',
      sensorId: 'rain_gauge',
      fieldId: 'f1',
      installedAt: { yearIndex: 0, day: 1 },
    });
    expect(gauge.fieldId).toBe('f1');
  });

  test('WST-08: get_sensors publishes a real residual by catalog id and the focus multipliers', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    await invokeTool(session, 'buy_sensor', {
      sensorId: 'farm_weather_station',
    });
    const listed = await invokeTool(session, 'get_sensors');
    expect(listed.code).toBe('OK');
    const data = record(listed.data);
    const residual = record(data['residualBySensorId']);
    expect(residual['farm_weather_station']).toBe(65_000);
    const focus = record(data['noiseByFocus']);
    expect(Number(focus['weather'])).toBe(0.5);
  });

  test('WST-09: buy_sensor accepts the bare sensor/field aliases and keeps its guards', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const bought = await invokeTool(session, 'buy_sensor', {
      sensor: 'farm_weather_station',
    });
    expect(bought.code).toBe('OK');
    const duplicate = await invokeTool(session, 'buy_sensor', {
      sensor_id: 'farm_weather_station',
    });
    expect(duplicate.code).toBe('DUPLICATE_SENSOR');
    const unknownSession = createSession(await createRun({ seed: SEED }));
    const unknown = await invokeTool(unknownSession, 'buy_sensor', {
      sensor: 'gold_station',
    });
    expect(['UNKNOWN_ID', 'NOT_FOUND']).toContain(unknown.code);
    expect(unknownSession.run.state.sensors ?? []).toEqual([]);
  });
});
