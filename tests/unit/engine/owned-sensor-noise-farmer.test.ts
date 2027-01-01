/** Regression tests for the owned-sensor-noise-farmer audit findings. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { advanceSensorDriftNight } from '../../../src/farmbench/engine/sensor-irrigation.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#owned-sensor-noise-farmer]]
const SEED = '1';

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

function bandMedian(value: unknown): number {
  return Number(record(value)['p50']);
}

async function buyProbe(session: ReturnType<typeof createSession>) {
  const obs = await invokeTool(session, 'get_observation');
  const fieldId = String(record(list(record(obs.data)['fields'])[0])['id']);
  const bought = await invokeTool(session, 'buy_sensor', {
    sensorId: 'soil_moisture_probe',
    fieldId,
  });
  expect(bought.code).toBe('OK');
  return fieldId;
}

describe('owned-sensor-noise-farmer regressions', () => {
  test('F-05: the observation info slice exists before any info write', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const obs = await invokeTool(session, 'get_observation');
    expect(obs.code).toBe('OK');
    const info = record(record(obs.data)['info']);
    const coverage = record(info['sensorCoverage']);
    expect(coverage['installedCount']).toBe(0);
    expect(coverage['sensors']).toEqual([]);
  });

  test('F-04: every primary sensor surface names buy_sensor', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const obs = await invokeTool(session, 'get_observation');
    const catalogues = record(record(obs.data)['catalogues']);
    expect(record(list(catalogues['sensors'])[0])['enablingTool']).toBe(
      'buy_sensor',
    );
    const sensors = record((await invokeTool(session, 'get_sensors')).data);
    expect(sensors['enablingTool']).toBe('buy_sensor');
    expect(record(list(sensors['catalogue'])[0])['enablingTool']).toBe(
      'buy_sensor',
    );
    const network = record(
      (await invokeTool(session, 'get_info_network')).data,
    );
    expect(network['enablingTool']).toBe('buy_sensor');
    expect(
      record(list(record(network['catalogue'])['sensors'])[0])['enablingTool'],
    ).toBe('buy_sensor');
  });

  test('F-01: paid weather advice commits through the dispatcher invariant', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    for (const topic of ['weather', 'storm'] as const) {
      const advice = await invokeTool(session, 'get_advice', {
        source: 'paid_weather_service',
        topic,
      });
      expect(advice.code).toBe('OK');
      expect(record(advice.data)['signalRef']).toBeDefined();
    }
    const pending =
      session.run.state.extendedSystems?.infoNetwork?.weatherSignalRequests ??
      [];
    expect(pending.length).toBe(2);
  });

  test('F-06: weather advice reports the weather sensor multiplier, not market', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const advice = record(
      (
        await invokeTool(session, 'get_advice', {
          source: 'paid_weather_service',
          topic: 'weather',
        })
      ).data,
    );
    expect(advice['weatherSensorMultiplier']).toBe(1);
    expect(advice['sensorMultiplier']).toBe(1);
    expect(advice['marketSensorMultiplier']).toBeUndefined();
  });

  test('F-03: sensor-advised irrigation clamps to well capacity and books the order', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const fieldId = await buyProbe(session);
    const scheduled = await invokeTool(session, 'schedule_irrigation', {
      fieldId,
    });
    expect(scheduled.code).toBe('OK');
    const data = record(scheduled.data);
    expect(data['advisedMm']).toBe(3);
    expect(Number(data['appliedMm'])).toBeGreaterThan(0);
    expect(Number(data['appliedMm'])).toBeLessThan(Number(data['advisedMm']));
    expect(data['suggestedMm']).toBe(data['appliedMm']);
    expect(data['orderId']).toBeDefined();
    expect(
      session.run.state.workOrders.some(
        (order) =>
          order.effectData?.kind === 'irrigate_field' &&
          order.fieldId === fieldId,
      ),
    ).toBe(true);
  });

  test('F-02: an owned weather station narrows observation forecast bands', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const before = await invokeTool(session, 'get_observation');
    const bought = await invokeTool(session, 'buy_sensor', {
      sensorId: 'farm_weather_station',
    });
    expect(bought.code).toBe('OK');
    const after = await invokeTool(session, 'get_observation');
    const beforeWeather = record(record(before.data)['weather']);
    const afterWeather = record(record(after.data)['weather']);
    const beforeMax = list(beforeWeather['forecastOutlook'])[0];
    const afterMax = list(afterWeather['forecastOutlook'])[0];
    expect(bandWidth(record(afterMax)['tMaxC'])).toBeLessThan(
      bandWidth(record(beforeMax)['tMaxC']),
    );
    expect(bandMedian(record(afterMax)['tMaxC'])).toBe(
      bandMedian(record(beforeMax)['tMaxC']),
    );
    const beforeField = record(list(record(before.data)['fields'])[0]);
    const afterField = record(list(record(after.data)['fields'])[0]);
    const beforeSpray = record(
      record(beforeField['sprayStop'])['forecastBand'],
    );
    const afterSpray = record(record(afterField['sprayStop'])['forecastBand']);
    expect(bandWidth(record(afterSpray)['tMaxC'])).toBeLessThan(
      bandWidth(record(beforeSpray)['tMaxC']),
    );
    const beforeOutlook = record(
      record(record(beforeField['weatherOutlook'])['forecast'])['band'],
    );
    const afterOutlook = record(
      record(record(afterField['weatherOutlook'])['forecast'])['band'],
    );
    expect(bandWidth(record(afterOutlook)['tMaxC'])).toBeLessThan(
      bandWidth(record(beforeOutlook)['tMaxC']),
    );
  });

  test('F-07: sensor listings publish live drift and accuracy', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    await buyProbe(session);
    const nightClock = {
      ...session.run.state.clock,
      day: session.run.state.clock.day + 1,
      phase: 'night' as const,
    };
    const drifted = advanceSensorDriftNight(session.run.state, nightClock);
    const sensors = findTool('get_sensors');
    if (sensors === undefined) throw new TypeError('missing get_sensors tool');
    const listed = record(sensors.invoke(drifted, {}, {}).data);
    const rows = list(listed['sensors']);
    expect(Number(record(rows[0])['drift'])).toBeGreaterThan(0);
    expect(Number(record(rows[0])['accuracy'])).toBe(0.38);
    const observation = buildObservation(drifted, { seed: SEED });
    const coverageSensors = observation.info?.sensorCoverage?.sensors ?? [];
    expect(coverageSensors[0]?.drift).toBeGreaterThan(0);
  });
});
