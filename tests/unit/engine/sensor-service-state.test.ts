/** Sensor service state: drift, accuracy and lifetime must reach irrigation advice. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createInstalledSensor,
  SENSOR_CATALOG,
} from '../../../src/farmbench/engine/info-sensors.ts';
import { addInfoDays } from '../../../src/farmbench/engine/info-state.ts';
import {
  advanceSensorDriftNight,
  moistureNoiseMultiplier,
  recalibrateSensor,
  SENSOR_DRIFT_NOTICE_CODE,
  SENSOR_RECALIBRATION_COST_CENTS,
  sensorIrrigationAdvice,
} from '../../../src/farmbench/engine/sensor-irrigation.ts';
import type { SensorState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { toSensorState } from '../../../src/farmbench/tools/registry/info-records.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#sensor-service-state]]
const PROBE_NOISE = 0.62;

/** Fresh catalog soil probe at the published baseline. */
function probe(overrides: Partial<SensorState> = {}): SensorState {
  return {
    id: 'S-1',
    sensorId: 'soil_moisture_probe',
    kind: 'soil_probe',
    installedYearIndex: 0,
    installedDay: 1,
    fieldId: 'F-1',
    accuracy: 1 - PROBE_NOISE,
    drift: 0,
    active: true,
    ...overrides,
  };
}

describe('sensor service state reaches irrigation advice', () => {
  test('a fresh catalog probe keeps exactly the published multiplier', () => {
    const current = { yearIndex: 0, day: 10 };
    expect(moistureNoiseMultiplier([probe()], 'F-1', current)).toBeCloseTo(
      PROBE_NOISE,
      6,
    );
  });

  test('drift widens the error and recalibration narrows it', async () => {
    const run = await createRun({ seed: 'sensor-service-drift' });
    const field = run.state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const current = {
      yearIndex: run.state.clock.yearIndex,
      day: run.state.clock.day,
    };
    const drifted = { ...probe({ fieldId: field.id }), drift: 0.5 };
    const wider = moistureNoiseMultiplier([drifted], field.id, current);
    expect(wider).toBeGreaterThan(PROBE_NOISE);

    const state = { ...run.state, sensors: [drifted] };
    const result = recalibrateSensor(state, drifted.id, state.clock);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.finance.cashCents).toBe(
      state.finance.cashCents - SENSOR_RECALIBRATION_COST_CENTS,
    );
    expect(result.data.driftAfter).toBeLessThan(result.data.driftBefore);
    const narrowed = moistureNoiseMultiplier(
      result.state.sensors,
      field.id,
      current,
    );
    expect(narrowed).toBeLessThan(wider);
    expect(narrowed).toBeGreaterThanOrEqual(PROBE_NOISE);
  });

  test('accuracy is consumed as quality, never as noise', () => {
    const current = { yearIndex: 0, day: 10 };
    const drifted = probe({ drift: 0.5 });
    const accurate = probe({ drift: 0.5, accuracy: 0.8 });
    expect(moistureNoiseMultiplier([accurate], 'F-1', current)).toBeLessThan(
      moistureNoiseMultiplier([drifted], 'F-1', current),
    );
  });

  test('an unknown sensor id with accuracy 1 is neutral', () => {
    const current = { yearIndex: 0, day: 10 };
    const unknown = probe({
      sensorId: 'legacy_probe',
      accuracy: 1,
      drift: 0.5,
    });
    expect(moistureNoiseMultiplier([unknown], 'F-1', current)).toBe(1);
  });

  test('expiry from the catalog lifetime skips the sensor', () => {
    const definition = SENSOR_CATALOG.find(
      (candidate) => candidate.id === 'soil_moisture_probe',
    );
    if (definition === undefined) throw new TypeError('missing probe');
    const installed = createInstalledSensor({
      id: 'S-9',
      sensorId: 'soil_moisture_probe',
      fieldId: 'F-1',
      installedAt: { yearIndex: 0, day: 1 },
    });
    const mirrored = toSensorState(installed);
    expect(mirrored.expiresYearIndex).toBe(installed.expiresYearIndex);
    expect(mirrored.expiresDay).toBe(installed.expiresDay);
    const lastValidDay = addInfoDays(
      { yearIndex: 0, day: 1 },
      definition.lifetimeDays,
    );
    expect(
      moistureNoiseMultiplier([mirrored], 'F-1', lastValidDay),
    ).toBeCloseTo(PROBE_NOISE, 6);
    expect(
      moistureNoiseMultiplier([mirrored], 'F-1', addInfoDays(lastValidDay, 1)),
    ).toBe(1);
  });

  test('expiry makes advice equal the no-sensor advice', async () => {
    const run = await createRun({ seed: 'sensor-service-expiry' });
    const field = run.state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const definition = SENSOR_CATALOG.find(
      (candidate) => candidate.id === 'soil_moisture_probe',
    );
    if (definition === undefined) throw new TypeError('missing probe');
    const expiredAt = addInfoDays(
      addInfoDays({ yearIndex: 0, day: 1 }, definition.lifetimeDays),
      1,
    );
    const sensors = [probe({ fieldId: field.id })];
    expect(moistureNoiseMultiplier(sensors, field.id, expiredAt)).toBe(1);
    expect(
      sensorIrrigationAdvice(field, sensors, expiredAt, 'expiry-seed'),
    ).toEqual(
      sensorIrrigationAdvice(field, undefined, expiredAt, 'expiry-seed'),
    );
    const state = {
      ...run.state,
      sensors,
      clock: { ...run.state.clock, ...expiredAt },
    };
    const service = recalibrateSensor(state, 'S-1', state.clock);
    expect(service.ok).toBe(false);
    if (!service.ok) expect(service.code).toBe('EXPIRED');
  });

  test('the drift notice names a registered tool', async () => {
    const run = await createRun({ seed: 'sensor-service-notice' });
    const clock = {
      ...run.state.clock,
      yearIndex: 0,
      day: 10,
      phase: 'night' as const,
    };
    const advanced = advanceSensorDriftNight(
      { ...run.state, clock, sensors: [probe()] },
      clock,
    );
    const notice = advanced.notices.find(
      (entry) => entry.code === SENSOR_DRIFT_NOTICE_CODE,
    );
    expect(notice).toBeDefined();
    expect(notice?.enablingTool).toBe('recalibrate_sensor');
    expect(findTool(notice?.enablingTool ?? '')).toBeDefined();
  });

  test('recalibrate_sensor charges the published fee and narrows a drifted band', async () => {
    const run = await createRun({ seed: 'sensor-service-tool' });
    const session = createSession(run);
    const fieldId = session.run.state.fields[0]?.id;
    if (fieldId === undefined) throw new TypeError('no field');
    const bought = await invokeTool(session, 'buy_sensor', {
      sensorId: 'soil_moisture_probe',
      fieldId,
    });
    expect(bought.code).toBe('OK');
    const sensor = session.run.state.sensors?.[0];
    if (sensor === undefined) throw new TypeError('sensor missing');
    // A fresh install is already at the catalog best case, so start the paid
    // visit from a drifted unit: that is the recovery the price buys.
    const driftedSession = createSession({
      ...session.run,
      state: {
        ...session.run.state,
        sensors: [{ ...sensor, drift: 0.8 }],
      },
    });
    const current = {
      yearIndex: driftedSession.run.state.clock.yearIndex,
      day: driftedSession.run.state.clock.day,
    };
    const bandBefore = moistureNoiseMultiplier(
      driftedSession.run.state.sensors,
      fieldId,
      current,
      session.run.state.fields[0]?.acres,
    );
    const cashBefore = driftedSession.run.state.finance.cashCents;
    const result = await invokeTool(driftedSession, 'recalibrate_sensor', {
      sensorId: sensor.id,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      sensorId: string;
      costCents: number;
      driftAfter: number;
      enablingTool: string;
    };
    expect(data.sensorId).toBe(sensor.id);
    expect(data.costCents).toBe(SENSOR_RECALIBRATION_COST_CENTS);
    expect(data.enablingTool).toBe('recalibrate_sensor');
    expect(data.driftAfter).toBeCloseTo(0.2, 6);
    expect(driftedSession.run.state.finance.cashCents).toBe(
      cashBefore - SENSOR_RECALIBRATION_COST_CENTS,
    );
    // Accuracy is a quality index capped at the catalog best case: one visit
    // never upgrades the unit beyond the published multiplier.
    const accuracyAfter = driftedSession.run.state.sensors?.[0]?.accuracy ?? 0;
    expect(accuracyAfter).toBeLessThanOrEqual(1 - PROBE_NOISE);
    const bandAfter = moistureNoiseMultiplier(
      driftedSession.run.state.sensors,
      fieldId,
      current,
      session.run.state.fields[0]?.acres,
    );
    expect(bandAfter).toBeLessThan(bandBefore);
    expect(bandAfter).toBeGreaterThanOrEqual(PROBE_NOISE);
    const unknown = await invokeTool(driftedSession, 'recalibrate_sensor', {
      sensorId: 'SEN-MISSING',
    });
    expect(unknown.code).toBe('NOT_FOUND');
  });
});
