/** Observation-slice round 2: apiary storage, dairy tank authority, deadlines. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  apiaryStorageQuality,
  honeyGrade,
} from '../../../src/farmbench/engine/apiary-quality.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  apiaryStorageAlerts,
  enterpriseAlerts,
  valueAddedAlerts,
} from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-12b]]
const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
}

function apiary(
  overrides: Partial<FarmState['apiary'][number]> = {},
): FarmState['apiary'][number] {
  return {
    colony: {
      id: 'B-001',
      healthPct: 100,
      population: 20_000,
      honeyKg: 5,
      miteLevel: 0.1,
    },
    valueCents: 25_000,
    ...overrides,
  };
}

function withApiary(entry: FarmState['apiary'][number]): FarmState {
  return { ...base(), apiary: [entry] };
}

function taintAlert(state: FarmState) {
  const alert = apiaryStorageAlerts(state).find((row) =>
    row.id.startsWith('apiary_taint:'),
  );
  if (alert === undefined) throw new Error('missing apiary taint alert');
  return alert;
}

describe('apiary storage alert reads persisted state', () => {
  test('grades the persisted honey and storage fields, not phantom hive fields', () => {
    const state = withApiary(
      apiary({
        honeyMoisturePct: 22,
        honeyFloralPurityPct: 70,
        storageTempC: 30,
        storageHumidityPct: 75,
        storageDays: 120,
      }),
    );
    const expected = apiaryStorageQuality({
      moisturePct: 22,
      floralPurityPct: 70,
      smokeTaintPct: 0,
      tempC: 30,
      humidityPct: 75,
      days: 120,
    });
    const alert = taintAlert(state);
    expect(alert.id).toBe(`apiary_taint:B-001:${expected.grade}`);
    expect(alert.data?.['grade']).toBe(expected.grade);
  });

  test('an ideal persisted colony still grades A', () => {
    const state = withApiary(
      apiary({
        honeyMoisturePct: 17,
        honeyFloralPurityPct: 95,
        storageTempC: 15,
        storageHumidityPct: 50,
        storageDays: 10,
      }),
    );
    expect(taintAlert(state).data?.['grade']).toBe('A');
  });

  test('alert climate defaults match the storage action defaults', () => {
    const state = withApiary(apiary({ storageDays: 120 }));
    const expected = apiaryStorageQuality({
      moisturePct: 17.5,
      floralPurityPct: 92,
      smokeTaintPct: 0,
      tempC: 20,
      humidityPct: 55,
      days: 120,
    });
    const alert = taintAlert(state);
    expect(alert.data?.['grade']).toBe(expected.grade);
    expect(alert.data?.['lossPct']).toBe(expected.lossPct);
  });
});

describe('honey readout grades persisted storage', () => {
  test('uses honeyMoisturePct and the storage climate, not hive field aliases', () => {
    const state = withApiary(
      apiary({
        honeyMoisturePct: 22,
        honeyFloralPurityPct: 70,
        storageTempC: 30,
        storageHumidityPct: 75,
        storageDays: 120,
      }),
    );
    const row = buildObservation(state).v6?.qualityDetail.honey.find(
      (item) => item.id === 'B-001',
    );
    const expected = apiaryStorageQuality({
      moisturePct: 22,
      floralPurityPct: 70,
      smokeTaintPct: 0,
      tempC: 30,
      humidityPct: 75,
      days: 120,
    });
    expect(row?.grade).toBe(expected.grade);
    expect(row?.grade).not.toBe(
      honeyGrade({ moisturePct: 18, floralPurityPct: 90 }).grade,
    );
  });
});

function withValueAdded(
  batch: { readonly producedDay: number; readonly shelfLifeDays: number },
  clock: FarmState['clock'],
): FarmState {
  const state = base();
  return {
    ...state,
    clock,
    extendedSystems: {
      ...(state.extendedSystems ?? {}),
      valueAdded: {
        lines: [],
        batches: [
          {
            id: 'BATCH-1',
            lineId: 'cheese',
            outputLotId: 'LOT-1',
            kind: 'cheese',
            producedYearIndex: 0,
            producedDay: batch.producedDay,
            shelfLifeDays: batch.shelfLifeDays,
            spoiled: false,
          },
        ],
      },
    },
  };
}

function pendingAlert(state: FarmState) {
  const alert = valueAddedAlerts(state).find(
    (row) => row.id === 'value_added:pending_expiry:BATCH-1',
  );
  if (alert === undefined) throw new Error('missing pending-expiry alert');
  return alert;
}

describe('value-added pending-expiry deadline', () => {
  test('wraps into the next crop year instead of reporting day 400', () => {
    const state = withValueAdded(
      { producedDay: 340, shelfLifeDays: 60 },
      clockAtTick((365 + 28 - 1) * 4),
    );
    const alert = pendingAlert(state);
    expect(alert.data?.['daysToExpiry']).toBe(7);
    expect(alert.deadlineDay).toBe(35);
    expect(alert.data?.['deadlineYearIndex']).toBe(1);
  });

  test('keeps a same-year deadline unchanged', () => {
    const state = withValueAdded(
      { producedDay: 10, shelfLifeDays: 5 },
      clockAtTick((10 - 1) * 4),
    );
    const alert = pendingAlert(state);
    expect(alert.deadlineDay).toBe(15);
    expect(alert.data?.['deadlineYearIndex']).toBe(0);
  });
});

function dairyHerd(
  id: string,
  head: number,
  tankTempC: number,
): FarmState['livestock'][number] {
  const template = base().livestock[0];
  if (template === undefined) throw new Error('missing herd template');
  return {
    ...template,
    id,
    speciesId: 'dairy_cow',
    head,
    tankTempC,
    productUnits: 100,
  };
}

describe('dairy tank readouts use one shared tank', () => {
  test('every herd readout carries the head-weighted tank temperature', () => {
    const state: FarmState = {
      ...base(),
      livestock: [dairyHerd('H-A', 10, 3), dairyHerd('H-B', 30, 11)],
    };
    const observation = buildObservation(state);
    const expected = 9;
    expect(
      observation.v6?.quality.dairyTanks.map((row) => row.tankTempC),
    ).toEqual([expected, expected]);
    expect(
      observation.v6?.qualityDetail.dairy.map((row) => row.tankTempC),
    ).toEqual([expected, expected]);
    expect(observation.parlourCrew?.map((row) => row.tankTempC)).toEqual([
      expected,
      expected,
    ]);
  });
});

function coolerNotice(state: FarmState): FarmState['notices'][number] {
  return {
    id: 'NOTICE-COOLER',
    day: state.clock.day,
    yearIndex: state.clock.yearIndex,
    phase: state.clock.phase,
    code: 'COOLER_FAILURE',
    message: 'Bulk tank cooler failed',
  };
}

function coolerEvent(state: FarmState): FarmState['events'][number] {
  return {
    id: 'EV-COOLER',
    eventId: 'cooler_failure',
    name: 'Cooler failure',
    day: state.clock.day,
    yearIndex: state.clock.yearIndex,
    phase: state.clock.phase,
    startTick: state.clock.ticks,
    expiresAtTick: state.clock.ticks + 4,
    severity: 'high',
    affectedSystems: ['livestock'],
  };
}

describe('dairy cooler-failure authority', () => {
  test('reads the live event, not a same-day notice', () => {
    const state: FarmState = {
      ...base(),
      livestock: [dairyHerd('H-DAIRY', 10, 3)],
    };
    const noticeOnly: FarmState = {
      ...state,
      notices: [coolerNotice(state)],
    };
    expect(
      enterpriseAlerts(noticeOnly).some((row) =>
        row.id.endsWith(':COOLER'),
      ),
    ).toBe(false);
    const eventActive: FarmState = {
      ...state,
      events: [coolerEvent(state)],
    };
    expect(
      enterpriseAlerts(eventActive).some(
        (row) => row.id === 'dairy:H-DAIRY:COOLER',
      ),
    ).toBe(true);
  });
});
