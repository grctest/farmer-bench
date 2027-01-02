/** Acceptance regressions for the market_terminal entity-readiness findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { loadSensorCatalog } from '../../../src/farmbench/catalog/sensors.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createInstalledSensor,
  marketSensorMultiplier,
  SENSOR_CATALOG,
  sensorResidualCents,
} from '../../../src/farmbench/engine/info-sensors.ts';
import { infoDate } from '../../../src/farmbench/engine/info-state.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { advanceSensorDriftNight } from '../../../src/farmbench/engine/sensor-irrigation.ts';
import { assertSensingMarketingWaterState } from '../../../src/farmbench/engine/state/invariants-sensing-marketing-water.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#sensor-market-data-terminal]]
const SEED = 'market-terminal-readiness';
const catalog = await loadCatalogBundle();

type Rec = Record<string, unknown>;

function record(value: unknown): Rec {
  return typeof value === 'object' && value !== null ? (value as Rec) : {};
}

function list(value: unknown): readonly unknown[] {
  return Array.isArray(value) ? value : [];
}

/** Comparable parity rows for the bundled JSON mirror and the live table. */
function parityRows(rows: readonly Rec[]): readonly Rec[] {
  return rows.map((row) => ({
    id: row['id'],
    kind: row['kind'],
    costCents: row['cost_cents'] ?? row['costCents'],
    noiseMultiplier: row['noise_multiplier'] ?? row['noiseMultiplier'],
    lifetimeDays: row['lifetime_days'] ?? row['lifetimeDays'],
    coverageAcres: row['coverage_acres'] ?? row['coverageAcres'] ?? null,
  }));
}

async function sessionFor(seed: string) {
  return createSession(await createRun({ seed }));
}

describe('market-terminal entity-readiness regressions', () => {
  test('F1: bundled sensor JSON matches the live SENSOR_CATALOG row for row', async () => {
    const bundled = await loadSensorCatalog();
    const bundledRows = parityRows(
      bundled.sensors as unknown as readonly Rec[],
    );
    const liveRows = parityRows(SENSOR_CATALOG as unknown as readonly Rec[]);
    expect(bundledRows).toEqual(liveRows);
    const terminal = bundled.sensors.find(
      (sensor) => sensor.id === 'market_terminal',
    );
    expect(terminal).toMatchObject({
      cost_cents: 12_000,
      kind: 'market_terminal',
      noise_multiplier: 0.7,
      lifetime_days: 1_825,
      coverage_acres: null,
    });
    // Negative: one drifted price must break parity, not ship a second table.
    const drifted = liveRows.map((row) =>
      row['id'] === 'market_terminal' ? { ...row, costCents: 30_000 } : row,
    );
    expect(drifted).not.toEqual(bundledRows);
    const missing = liveRows.filter((row) => row['id'] !== 'market_terminal');
    expect(missing).not.toEqual(bundledRows);
  });

  test('F6: market terminal tightens price-grounded topics beyond price', async () => {
    const plain = await sessionFor(`${SEED}-topics`);
    const owned = await sessionFor(`${SEED}-topics`);
    const bought = await invokeTool(owned, 'buy_sensor', {
      sensorId: 'market_terminal',
    });
    expect(bought.code).toBe('OK');
    for (const topic of ['basis', 'hta', 'supply_shock'] as const) {
      const baseline = await invokeTool(plain, 'get_advice', {
        source: 'market_analyst',
        topic,
      });
      const improved = await invokeTool(owned, 'get_advice', {
        source: 'market_analyst',
        topic,
      });
      expect(baseline.code, topic).toBe('OK');
      expect(improved.code, topic).toBe('OK');
      const baseData = record(baseline.data);
      const improvedData = record(improved.data);
      expect(baseData['marketSensorMultiplier'], topic).toBe(1);
      expect(improvedData['marketSensorMultiplier'], topic).toBe(0.7);
      expect(Number(improvedData['errorBandAfterSensor']), topic).toBeLessThan(
        Number(improvedData['errorBandBeforeSensor']),
      );
      expect(Number(improvedData['errorBandAfterSensor']), topic).toBeLessThan(
        Number(baseData['errorBandAfterSensor']),
      );
    }
    // A non-price-grounded topic must not gain market fidelity.
    const yieldRead = record(
      (
        await invokeTool(owned, 'get_advice', {
          source: 'extension_bulletin',
          topic: 'yield',
        })
      ).data,
    );
    expect(yieldRead['marketSensorMultiplier']).toBe(1);
  });

  test('F2: createInstalledSensor coerces a farm-wide terminal to a null field', () => {
    const installed = createInstalledSensor({
      id: 'SEN-MKT-1',
      sensorId: 'market_terminal',
      fieldId: 'f1',
      installedAt: infoDate(0, 1),
    });
    expect(installed.fieldId).toBeNull();
    expect(marketSensorMultiplier([installed], infoDate(0, 2))).toBe(0.7);
    const fieldDevice = createInstalledSensor({
      id: 'SEN-RAIN-1',
      sensorId: 'rain_gauge',
      fieldId: 'f1',
      installedAt: infoDate(0, 1),
    });
    expect(fieldDevice.fieldId).toBe('f1');
  });

  test('F3: sensorResidualCents prices the market terminal kind and its mirror', () => {
    expect(sensorResidualCents('market_terminal')).toBe(12_000);
    expect(sensorResidualCents('imagery')).toBe(12_000);
    expect(sensorResidualCents('unknown_hardware')).toBe(0);
  });

  test('F4: the Night sweep prunes expired installs and the invariant bounds the list', () => {
    const starting = buildStartingState(catalog);
    const installed = createInstalledSensor({
      id: 'SEN-MKT-EXPIRED',
      sensorId: 'market_terminal',
      fieldId: null,
      installedAt: infoDate(0, 1),
    });
    const expiredState = {
      ...starting,
      clock: {
        ...starting.clock,
        yearIndex: 6,
        day: 2,
        phase: 'night' as const,
      },
      sensors: [
        ...(starting.sensors ?? []),
        {
          id: installed.id,
          sensorId: installed.sensorId,
          kind: 'imagery' as const,
          installedYearIndex: 0,
          installedDay: 1,
          expiresYearIndex: installed.expiresYearIndex,
          expiresDay: installed.expiresDay,
          coverageAcres: 0,
          accuracy: 0.3,
          drift: 0,
          active: true,
        },
      ],
      extendedSystems: {
        ...starting.extendedSystems,
        infoNetwork: {
          ...starting.extendedSystems?.infoNetwork,
          sensors: [installed],
        },
      },
    };
    const pruned = advanceSensorDriftNight(expiredState, expiredState.clock);
    expect(pruned.extendedSystems?.infoNetwork?.sensors ?? []).toHaveLength(0);
    expect(
      (pruned.sensors ?? []).some((sensor) => sensor.id === installed.id),
    ).toBe(false);
    expect(() => assertSensingMarketingWaterState(pruned)).not.toThrow();

    // Negative: an unpruned overflow past the bounded-array cap fails closed.
    const overflow = {
      ...starting,
      extendedSystems: {
        ...starting.extendedSystems,
        infoNetwork: {
          ...starting.extendedSystems?.infoNetwork,
          sensors: Array.from({ length: 401 }, (_, index) => ({
            ...installed,
            id: `SEN-OVERFLOW-${index}`,
          })),
        },
      },
    };
    expect(() => assertSensingMarketingWaterState(overflow)).toThrow(
      'infoNetwork.sensors must be a bounded array',
    );
  });

  test('F5/F7: buy response binds the farm-wide scope and expired hardware stops counting', async () => {
    const session = await sessionFor(`${SEED}-buy`);
    const fieldId = session.run.state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('starting field missing');
    const bought = await invokeTool(session, 'buy_sensor', {
      sensorId: 'market_terminal',
      fieldId,
    });
    expect(bought.code).toBe('OK');
    const data = record(bought.data);
    expect(data['fieldId']).toBeNull();
    const stored = (
      session.run.state.extendedSystems?.infoNetwork?.sensors ?? []
    ).find((sensor) => sensor.sensorId === 'market_terminal');
    expect(stored?.fieldId).toBeNull();

    // Expire the terminal by moving its lifetime expiry into the past.
    const state = session.run.state;
    session.run = {
      ...session.run,
      state: {
        ...state,
        clock: {
          ...state.clock,
          day: 2,
          phase: 'morning',
          ticks: state.clock.ticks + 4,
        },
        sensors: (state.sensors ?? []).map((sensor) => ({
          ...sensor,
          expiresYearIndex: 0,
          expiresDay: 1,
        })),
        extendedSystems: {
          ...state.extendedSystems,
          infoNetwork: {
            ...state.extendedSystems?.infoNetwork,
            sensors: (state.extendedSystems?.infoNetwork?.sensors ?? []).map(
              (sensor) => ({
                ...sensor,
                expiresYearIndex: 0,
                expiresDay: 1,
              }),
            ),
          },
        },
      },
    };
    const listResult = record((await invokeTool(session, 'get_sensors')).data);
    expect(list(listResult['sensors'])).toHaveLength(0);
    expect(list(listResult['expired'])).toHaveLength(1);
    expect(listResult['activeCount']).toBe(0);
    expect(listResult['expiredCount']).toBe(1);
    const network = record(
      (await invokeTool(session, 'get_info_network')).data,
    );
    expect(network['installedSensorCount']).toBe(0);
    const observation = record(
      (await invokeTool(session, 'get_observation')).data,
    );
    const infoBlock = record(observation['info']);
    const coverage = record(infoBlock['sensorCoverage']);
    expect(coverage['installedCount']).toBe(0);
    expect(coverage['marketNoiseMultiplier']).toBe(1);
  });
});
