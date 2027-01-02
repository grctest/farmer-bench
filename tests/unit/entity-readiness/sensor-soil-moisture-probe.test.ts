/** Acceptance regressions for the soil_moisture_probe entity-readiness findings. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  publishedSensorNoiseMultiplier,
  sensorServiceNoiseMultiplier,
} from '../../../src/farmbench/engine/info-sensors.ts';
import {
  accrueSensorDrift,
  moistureNoiseMultiplier,
  recalibrateSensor,
  SENSOR_RECALIBRATION_COST_CENTS,
  sensorIrrigationAdvice,
} from '../../../src/farmbench/engine/sensor-irrigation.ts';
import type { SensorState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#sensor-soil-moisture-probe]]
const SEED = 'soil-moisture-probe-readiness';
const PROBE = 'soil_moisture_probe';
const PROBE_NOISE = 0.62;

type Rec = Record<string, unknown>;

function record(value: unknown): Rec {
  return typeof value === 'object' && value !== null ? (value as Rec) : {};
}

/** Fresh catalog probe at the published baseline. */
function probe(overrides: Partial<SensorState> = {}): SensorState {
  return {
    id: 'S-1',
    sensorId: PROBE,
    kind: 'soil_probe',
    installedYearIndex: 0,
    installedDay: 1,
    fieldId: 'F-1',
    accuracy: 1 - PROBE_NOISE,
    drift: 0,
    coverageAcres: 60,
    active: true,
    ...overrides,
  };
}

describe('soil moisture probe entity-readiness regressions', () => {
  test('SENS-01: the observation publishes a sensor band, never exact field moisture', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new TypeError('no field');

    const before = record(
      (await invokeTool(session, 'get_observation', {})).data as Rec,
    );
    const beforeRow = ((before['fields'] as readonly Rec[]) ?? []).find(
      (row) => row['id'] === field.id,
    );
    if (beforeRow === undefined) throw new TypeError('field missing');
    expect(beforeRow['soilWaterMm']).toBeUndefined();
    const bareBand = record(beforeRow['soilWaterBandMm']);
    expect(Number(bareBand['noiseMultiplier'])).toBe(1);

    const bought = await invokeTool(session, 'buy_sensor', {
      sensorId: PROBE,
      fieldId: field.id,
    });
    expect(bought.code).toBe('OK');

    const after = record(
      (await invokeTool(session, 'get_observation', {})).data as Rec,
    );
    const afterRow = ((after['fields'] as readonly Rec[]) ?? []).find(
      (row) => row['id'] === field.id,
    );
    if (afterRow === undefined) throw new TypeError('field missing');
    expect(afterRow['soilWaterMm']).toBeUndefined();
    const band = record(afterRow['soilWaterBandMm']);
    const advice = record(afterRow['irrigationAdvice']);
    expect(Number(band['noiseMultiplier'])).toBeCloseTo(PROBE_NOISE, 6);
    expect(Number(band['errorMm'])).toBeCloseTo(
      Math.round(12 * PROBE_NOISE * 10) / 10,
      6,
    );
    expect(Number(advice['noiseMultiplier'])).toBeCloseTo(PROBE_NOISE, 6);
    expect(advice['sensorDerived']).toBe(true);
    // The advised depth is the same sensor-informed calculation the band
    // bounds: target 75% of capacity minus the noisy reading.
    const expectedAdvice = Math.max(
      0,
      Math.min(
        50,
        Math.round(
          Number(afterRow['fieldCapacityMm']) * 0.75 -
            Number(advice['observedMoistureMm']),
        ),
      ),
    );
    expect(advice['advisedMm']).toBe(expectedAdvice);
  });

  test('SENS-01: get_fields and get_field_status do not leak exact field moisture', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const fields = (await invokeTool(session, 'get_fields', {})).data as
      | readonly Rec[]
      | { items?: readonly Rec[] };
    const rows = Array.isArray(fields) ? fields : (fields.items ?? []);
    const row = rows.find((entry) => entry['id'] === field.id);
    if (row === undefined) throw new TypeError('field missing');
    const soil = record(row['soil']);
    expect(soil['waterMm']).toBeUndefined();
    expect(record(soil['waterBandMm'])['noiseMultiplier']).toBeDefined();
    const zoneSoils = record(row['zoneSoils']);
    for (const zoneSoil of Object.values(zoneSoils)) {
      expect(record(zoneSoil)['waterMm']).toBeUndefined();
    }

    const status = record(
      (await invokeTool(session, 'get_field_status', { field_id: field.id }))
        .data as Rec,
    );
    const statusRow = ((status['fields'] as readonly Rec[]) ?? []).find(
      (entry) => entry['id'] === field.id,
    );
    expect(statusRow?.['soilWaterMm']).toBeUndefined();
  });

  test('SENS-02: drift keeps widening the band after a recalibration', async () => {
    const run = await createRun({ seed: SEED });
    const current = { yearIndex: 0, day: 40 };
    const at = (drift: number) =>
      moistureNoiseMultiplier([probe({ drift })], 'F-1', current);
    expect(at(0)).toBeCloseTo(PROBE_NOISE, 6);
    expect(at(0.25)).toBeGreaterThan(PROBE_NOISE);
    expect(at(0.5)).toBeGreaterThan(at(0.25));
    expect(at(1)).toBeCloseTo(1, 6);

    const state = {
      ...run.state,
      sensors: [probe({ drift: 0.8 })],
      finance: {
        ...run.state.finance,
        cashCents: run.state.finance.cashCents + 50_000,
      },
    };
    const first = recalibrateSensor(state, 'S-1', state.clock);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.data.costCents).toBe(SENSOR_RECALIBRATION_COST_CENTS);
    expect(first.data.driftAfter).toBeCloseTo(0.2, 6);
    const recalibrated = first.state.sensors?.[0];
    if (recalibrated === undefined) throw new TypeError('sensor missing');
    // Accuracy is capped at the catalog best case, so the paid visit cannot
    // upgrade the unit past the published multiplier.
    expect(recalibrated.accuracy ?? 0).toBeLessThanOrEqual(
      1 - PROBE_NOISE + 1e-9,
    );

    // 25 nights of wear re-widen the band and price another visit.
    const worn = accrueSensorDrift(recalibrated.drift ?? 0, 25);
    expect(worn).toBeGreaterThan(recalibrated.drift ?? 0);
    const promoted = moistureNoiseMultiplier(
      [{ ...recalibrated, drift: worn }],
      'F-1',
      current,
    );
    expect(promoted).toBeGreaterThan(
      moistureNoiseMultiplier([recalibrated], 'F-1', current),
    );
    const second = recalibrateSensor(
      { ...first.state, sensors: [{ ...recalibrated, drift: worn }] },
      'S-1',
      first.state.clock,
    );
    expect(second.ok).toBe(true);
    if (second.ok) {
      expect(second.data.costCents).toBe(SENSOR_RECALIBRATION_COST_CENTS);
      expect(second.data.driftAfter).toBeCloseTo(worn * 0.25, 6);
    }
  });

  test('SENS-02: the shared service curve floors only the final product', () => {
    expect(sensorServiceNoiseMultiplier(PROBE_NOISE, { drift: 0 })).toBeCloseTo(
      PROBE_NOISE,
      6,
    );
    expect(
      sensorServiceNoiseMultiplier(PROBE_NOISE, { drift: 1, accuracy: 0.38 }),
    ).toBeCloseTo(1, 6);
    expect(
      sensorServiceNoiseMultiplier(PROBE_NOISE, { drift: 0, accuracy: 1 }),
    ).toBeGreaterThanOrEqual(0.15);
  });

  test('SENS-03: get_sensors and scouting read the same drift and accuracy', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const bought = await invokeTool(session, 'buy_sensor', {
      sensorId: PROBE,
      fieldId: field.id,
    });
    expect(bought.code).toBe('OK');
    const fresh = record(
      (await invokeTool(session, 'get_sensors', {})).data as Rec,
    );
    const freshSensor = ((fresh['sensors'] as readonly Rec[]) ?? [])[0];
    expect(freshSensor?.['drift']).toBe(0);
    expect(Number(freshSensor?.['accuracy'])).toBeCloseTo(1 - PROBE_NOISE, 6);

    const state = session.run.state;
    const driftedState = {
      ...state,
      sensors: (state.sensors ?? []).map((sensor) => ({
        ...sensor,
        drift: 1,
        accuracy: 1 - PROBE_NOISE,
      })),
    };
    const drifted = createSession({ ...session.run, state: driftedState });
    const listed = record(
      (await invokeTool(drifted, 'get_sensors', {})).data as Rec,
    );
    const listedSensor = ((listed['sensors'] as readonly Rec[]) ?? [])[0];
    expect(listedSensor?.['drift']).toBe(1);
    expect(Number(listedSensor?.['accuracy'])).toBeCloseTo(1 - PROBE_NOISE, 6);
    const visit = await invokeTool(drifted, 'scout_field_visit', {
      fieldId: field.id,
      focus: 'moisture',
    });
    expect(visit.code).toBe('OK');
    expect(Number(record(visit.data)['sensorMultiplier'])).toBeCloseTo(1, 6);
    const advice = sensorIrrigationAdvice(
      field,
      driftedState.sensors,
      { yearIndex: state.clock.yearIndex, day: state.clock.day },
      SEED,
    );
    expect(advice.noiseMultiplier).toBeCloseTo(1, 6);
  });

  test('SENS-04: coverageAcres scales the multiplier a field actually gets', async () => {
    const run = await createRun({ seed: SEED });
    const field = run.state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const current = { yearIndex: 0, day: 10 };
    const happened = probe({ fieldId: field.id });
    expect(
      moistureNoiseMultiplier([happened], field.id, current, 60),
    ).toBeCloseTo(PROBE_NOISE, 6);
    const half = moistureNoiseMultiplier([happened], field.id, current, 120);
    expect(half).toBeGreaterThan(PROBE_NOISE);
    expect(half).toBeLessThan(1);
    expect(half).toBeCloseTo(1 - (1 - PROBE_NOISE) * 0.5, 6);
    // Never below the published multiplier without a second unit.
    expect(
      moistureNoiseMultiplier([happened], field.id, current, 10_000),
    ).toBeGreaterThanOrEqual(PROBE_NOISE);

    const wideField = { ...field, acres: 120 };
    const wideAdvice = sensorIrrigationAdvice(
      wideField,
      [happened],
      current,
      SEED,
    );
    expect(wideAdvice.noiseMultiplier).toBeCloseTo(half, 6);

    // A second probe on a second field restores the full band there.
    const other = probe({ id: 'S-2', fieldId: 'F-2' });
    expect(
      moistureNoiseMultiplier([happened, other], 'F-2', current, 60),
    ).toBeCloseTo(PROBE_NOISE, 6);
  });

  test('SENS-05: schedule_irrigation echoes an ignored caller depth', async () => {
    const run = await createRun({ seed: SEED });
    const state = run.state;
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    // Dry the field down so the opening advice is a positive depth.
    const dry = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              soil: {
                ...candidate.soil,
                waterMm: candidate.soil.fieldCapacityMm * 0.4,
              },
            }
          : candidate,
      ),
    };
    const session = createSession({ ...run, state: dry });
    const asked = await invokeTool(session, 'schedule_irrigation', {
      fieldId: field.id,
      soilMoistureMm: 40,
    });
    expect(asked.code).toBe('OK');
    const askedData = record(asked.data);
    expect(askedData['ignoredArgs']).toEqual(['soilMoistureMm']);
    expect(typeof askedData['ignoredReason']).toBe('string');
    const advice = record(askedData['advice']);
    expect(Number(askedData['advisedMm'])).toBe(Number(advice['advisedMm']));

    const plain = createSession({ ...run, state: dry });
    const clean = await invokeTool(plain, 'schedule_irrigation', {
      fieldId: field.id,
    });
    expect(clean.code).toBe('OK');
    expect(record(clean.data)['ignoredArgs']).toBeUndefined();

    // The declared surface no longer advertises an unhonoured `mm` depth.
    const { exportToolSchemas } = await import(
      '../../../src/farmbench/tools/registry.ts'
    );
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'schedule_irrigation',
    );
    const properties =
      (schema?.inputSchema as { properties?: Record<string, unknown> })
        ?.properties ?? {};
    expect(properties['mm']).toBeUndefined();
  });

  test('SENS-06: get_sensors scopes to a real field and rejects an unknown one', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const listed = record(
      (await invokeTool(session, 'get_sensors', { field_id: field.id }))
        .data as Rec,
    );
    const noise = record(listed['noiseByFocus']);
    for (const focus of ['moisture', 'nutrient', 'pest', 'weather', 'market']) {
      expect(typeof noise[focus]).toBe('number');
    }
    expect(noise['fieldId']).toBe(field.id);

    const unknown = await invokeTool(session, 'get_sensors', {
      field_id: 'unknown-field',
    });
    expect(unknown.ok).toBe(false);
    expect(unknown.code).toBe('UNKNOWN_FIELD');
  });

  test('SENS-07: invariants reject an unknown catalog sensor and missing field', async () => {
    const run = await createRun({ seed: SEED });
    const { assertSensingMarketingWaterState } = await import(
      '../../../src/farmbench/engine/state/invariants-sensing-marketing-water.ts'
    );
    const fieldId = run.state.fields[0]?.id ?? 'F-001';
    const base = { ...run.state, sensors: [probe({ fieldId })] };
    expect(() => assertSensingMarketingWaterState(base)).not.toThrow();
    expect(() =>
      assertSensingMarketingWaterState({
        ...base,
        sensors: [probe({ sensorId: 'not_a_catalog_sensor' })],
      }),
    ).toThrow(/sensor S-1 is invalid/);
    expect(() =>
      assertSensingMarketingWaterState({
        ...base,
        sensors: [probe({ fieldId: 'NOPE-FIELD' })],
      }),
    ).toThrow(/sensor S-1 is invalid/);
  });

  test('SENS-07: buy_sensor accepts its documented aliases and stays consistent', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const bought = await invokeTool(session, 'buy_sensor', {
      sensor_id: PROBE,
      fieldId: field.id,
    });
    expect(bought.code).toBe('OK');
    expect(publishedSensorNoiseMultiplier(PROBE)).toBe(PROBE_NOISE);
  });
});
