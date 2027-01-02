/** Acceptance regressions for the yield_monitor entity-readiness findings. */
import { describe, expect, test } from 'bun:test';
import { loadSensorCatalog } from '../../../src/farmbench/catalog/sensors.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createInstalledSensor,
  observeFieldYieldPerAcre,
  SENSOR_CATALOG,
  scoutingSensorMultiplier,
  sensorNoiseMultiplier,
  sensorResidualCents,
} from '../../../src/farmbench/engine/info-sensors.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { advanceSensorDriftNight } from '../../../src/farmbench/engine/sensor-irrigation.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const SEED = 'yield-monitor-readiness';

type Rec = Record<string, unknown>;

function record(value: unknown): Rec {
  return typeof value === 'object' && value !== null ? (value as Rec) : {};
}

function matureStand() {
  return {
    ...createCropStand({
      cropId: 'barley',
      baseTempC: 4,
      upperTempC: 28,
      gddTarget: 1100,
      plantingDay: 90,
      plantingYear: 0,
      vernalizationIncluded: false,
      vernalizationHours: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 95,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual' as const,
        referencePriceCentsPerUnit: 1_200,
        harvestCostCentsPerUnit: 0,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'mature' as const,
    gddAccrued: 1100,
    cumulativeQuality: 0.9,
  };
}

/** A run whose first field carries a mature stand and the requested acres. */
async function runWithStand(acres?: number): Promise<{
  readonly run: Awaited<ReturnType<typeof createRun>>;
  readonly fieldId: string;
}> {
  const run = await createRun({ seed: SEED });
  const field = run.state.fields[0];
  if (field === undefined) throw new TypeError('no field');
  const withStand = {
    ...field,
    cropStand: matureStand(),
    ...(acres === undefined ? {} : { acres }),
  };
  const state: FarmState = {
    ...run.state,
    fields: [withStand, ...run.state.fields.slice(1)],
  };
  return {
    run: { ...run, state },
    fieldId: field.id,
  };
}

function expiredFieldState(
  run: Awaited<ReturnType<typeof createRun>>,
  fieldId: string,
): FarmState {
  const installed = createInstalledSensor({
    id: 'SEN-yield_monitor-0-1-1',
    sensorId: 'yield_monitor',
    fieldId,
    installedAt: { yearIndex: 0, day: 1 },
  });
  const expired = {
    ...installed,
    expiresYearIndex: 0,
    expiresDay: 1,
  };
  return {
    ...run.state,
    clock: clockAtTick(run.state.clock.ticks + 19),
    extendedSystems: {
      ...run.state.extendedSystems,
      infoNetwork: {
        ...(run.state.extendedSystems?.infoNetwork ?? { rumours: 0 }),
        sensors: [expired],
      },
    },
  };
}

describe('yield monitor entity-readiness regressions', () => {
  test('YM-01: a yield monitor narrows the per-pass yield band and never exceeds it', async () => {
    const { run, fieldId } = await runWithStand();
    const session = createSession(run);
    const before = await invokeTool(session, 'get_field_harvest_outlook', {
      fieldId,
    });
    expect(before.code).toBe('OK');
    const baseObs = record(
      (record(before.data)['fields'] as readonly unknown[])[0],
    )['yieldObservation'];
    const base = record(baseObs);
    expect(base['errorBandPct']).toBe(10);
    expect(base['noiseMultiplier']).toBe(1);

    const bought = await invokeTool(session, 'buy_sensor', {
      sensorId: 'yield_monitor',
      fieldId,
    });
    expect(bought.code).toBe('OK');
    const after = await invokeTool(session, 'get_field_harvest_outlook', {
      fieldId,
    });
    expect(after.code).toBe('OK');
    const mon = record(
      record((record(after.data)['fields'] as readonly unknown[])[0])[
        'yieldObservation'
      ],
    );
    expect(mon['errorBandPct']).toBe(6);
    expect(Number(mon['noiseMultiplier'])).toBeCloseTo(0.6, 6);
    expect(mon['sensorIds']).toEqual(['yield_monitor']);
    expect(Number(mon['errorBandPerAcre'])).toBeCloseTo(
      Number(base['errorBandPerAcre']) * 0.6,
      1,
    );
  });

  test('YM-01: the yield observation draw stays inside its published band', () => {
    const installed = createInstalledSensor({
      id: 'SEN-yield_monitor-0-1-1',
      sensorId: 'yield_monitor',
      fieldId: 'F-001',
      installedAt: { yearIndex: 0, day: 1 },
    });
    const obs = observeFieldYieldPerAcre({
      fieldId: 'F-001',
      canonicalYieldPerAcre: 100,
      sensors: [installed],
      current: { yearIndex: 0, day: 5 },
      seed: SEED,
      fieldAcres: 40,
    });
    expect(obs.errorBandPct).toBe(6);
    expect(obs.yieldPerAcre).toBeGreaterThanOrEqual(100 - obs.errorBandPerAcre);
    expect(obs.yieldPerAcre).toBeLessThanOrEqual(100 + obs.errorBandPerAcre);

    const bare = observeFieldYieldPerAcre({
      fieldId: 'F-001',
      canonicalYieldPerAcre: 100,
      sensors: [],
      current: { yearIndex: 0, day: 5 },
      seed: SEED,
      fieldAcres: 40,
    });
    expect(bare.errorBandPct).toBe(10);
    expect(bare.yieldPerAcre).toBeGreaterThanOrEqual(
      100 - bare.errorBandPerAcre,
    );
    expect(bare.yieldPerAcre).toBeLessThanOrEqual(100 + bare.errorBandPerAcre);
  });

  test('YM-07: coverageAcres scales the monitor benefit on a larger field', () => {
    const installed = createInstalledSensor({
      id: 'SEN-yield_monitor-0-1-1',
      sensorId: 'yield_monitor',
      fieldId: 'F-001',
      installedAt: { yearIndex: 0, day: 1 },
    });
    const current = { yearIndex: 0, day: 5 };
    expect(
      sensorNoiseMultiplier(
        [installed],
        ['field_sensor'],
        'F-001',
        current,
        undefined,
        120,
      ),
    ).toBeCloseTo(0.6, 6);
    // 240-acre field: half the 120-acre coverage applies (1 - 0.4 * 0.5 = 0.8).
    expect(
      sensorNoiseMultiplier(
        [installed],
        ['field_sensor'],
        'F-001',
        current,
        undefined,
        240,
      ),
    ).toBeCloseTo(0.8, 6);
  });

  test('YM-02: scout_field_visit moisture accepts field_sensor, market terminal never tightens', async () => {
    const { run, fieldId } = await runWithStand();
    const session = createSession(run);
    const bought = await invokeTool(session, 'buy_sensor', {
      sensorId: 'yield_monitor',
      fieldId,
    });
    expect(bought.code).toBe('OK');
    const visit = await invokeTool(session, 'scout_field_visit', {
      fieldId,
      focus: 'moisture',
    });
    expect(visit.code).toBe('OK');
    expect(Number(record(visit.data)['sensorMultiplier'])).toBeCloseTo(0.6, 6);

    const installed = createInstalledSensor({
      id: 'SEN-market_terminal-0-1-1',
      sensorId: 'market_terminal',
      fieldId: null,
      installedAt: { yearIndex: 0, day: 1 },
    });
    expect(
      scoutingSensorMultiplier([installed], 'pest', fieldId, {
        yearIndex: 0,
        day: 5,
      }),
    ).toBe(1);
  });

  test('YM-05: the bundled sensor catalog matches SENSOR_CATALOG', async () => {
    const bundle = await loadSensorCatalog();
    const byId = new Map(bundle.sensors.map((row) => [row.id, row]));
    for (const row of SENSOR_CATALOG) {
      const bundled = byId.get(row.id);
      expect(bundled).toBeDefined();
      if (bundled === undefined) throw new TypeError(`missing ${row.id}`);
      expect(bundled.cost_cents).toBe(row.costCents);
      expect(bundled.coverage_acres).toBe(row.coverageAcres);
      expect(bundled.noise_multiplier).toBeCloseTo(row.noiseMultiplier, 6);
      expect(bundled.lifetime_days).toBe(row.lifetimeDays);
      expect(bundled.supported_crop_ids).toEqual([]);
    }
    for (const id of byId.keys()) {
      expect(SENSOR_CATALOG.some((row) => row.id === id)).toBe(true);
    }
  });

  test('YM-06: expired sensor records are pruned on the Night sweep', async () => {
    const run = await createRun({ seed: SEED });
    const field = run.state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const state = expiredFieldState(run, field.id);
    expect(state.extendedSystems?.infoNetwork?.sensors?.length).toBe(1);
    const nightClock = state.clock;
    const pruned = advanceSensorDriftNight(state, nightClock);
    expect(pruned.extendedSystems?.infoNetwork?.sensors ?? []).toHaveLength(0);
    expect(pruned.sensors ?? []).toHaveLength(0);
  });

  test('YM-08/YM-12: get_sensors publishes per-focus noise and expired hardware drops out of coverage', async () => {
    const { run, fieldId } = await runWithStand();
    const session = createSession(run);
    const bought = await invokeTool(session, 'buy_sensor', {
      sensorId: 'yield_monitor',
      fieldId,
    });
    expect(bought.code).toBe('OK');
    const listed = await invokeTool(session, 'get_sensors', { fieldId });
    expect(listed.code).toBe('OK');
    const data = record(listed.data);
    const noise = record(data['noiseByFocus']);
    expect(Number(noise['pest'])).toBeCloseTo(0.6, 6);
    expect(Number(noise['moisture'])).toBeCloseTo(0.6, 6);
    expect(Number(record(data['residualBySensorId'])['yield_monitor'])).toBe(
      42_000,
    );

    const expiredState = expiredFieldState(run, fieldId);
    const expiredSession = createSession({ ...run, state: expiredState });
    const observation = record(
      (await invokeTool(expiredSession, 'get_observation')).data,
    );
    const coverage = record(record(observation['info'])['sensorCoverage']);
    expect(coverage['installedCount']).toBe(0);
    expect((coverage['sensors'] as readonly unknown[]).length).toBe(0);
  });

  test('YM-09/YM-10: buy_sensor aliases work, unknown ids fail safe, residual never borrows a sibling price', async () => {
    const { run, fieldId } = await runWithStand();
    const session = createSession(run);
    const bought = await invokeTool(session, 'buy_sensor', {
      sensor_id: 'yield_monitor',
      field_id: fieldId,
    });
    expect(bought.code).toBe('OK');

    const other = createSession(await createRun({ seed: SEED }));
    const unknown = await invokeTool(other, 'buy_sensor', {
      sensor: 'gold_station',
      field: fieldId,
    });
    expect(unknown.code).toBe('NOT_FOUND');
    expect(record(unknown.data)['rawCode']).toBe('UNKNOWN_ID');

    expect(sensorResidualCents('yield_monitor', 'yield_monitor')).toBe(42_000);
    expect(sensorResidualCents('field_sensor', 'unknown_sensor')).toBe(0);
  });
});
