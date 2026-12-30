/** Forage weather-readiness regressions: bounded forecast, cut model, wet-bale band. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  DAYS_PER_CROP_YEAR,
  PHASES_PER_DAY,
} from '../../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  advanceForageNight,
  applyForageWorkOrderCompletion,
  discardForageWindrow,
  type ForageFieldRecord,
  forageAlerts,
  forageCutMoisturePct,
  forageCuttableStands,
  forageCutWindow,
  forageFor,
  forageForecastDays,
  forageWeatherCounterfactual,
  projectForageWindrows,
  setPastureAcres,
  WET_BALING_SEVERE_MOISTURE_PCT,
} from '../../../src/farmbench/engine/forage.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { createWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const SEED = 'forage-weather';

function pastureState(): FarmState {
  const state = buildStartingState(catalog);
  const field = state.fields[0];
  if (field === undefined) throw new TypeError('no field');
  const assigned = setPastureAcres(state, field.id, field.acres);
  return {
    ...assigned,
    fields: assigned.fields.map((item) =>
      item.id === field.id
        ? {
            ...item,
            pastureAcres: field.acres,
            forageKgHa: 1_500,
          }
        : item,
    ),
  };
}

function dayClock(state: FarmState, day: number): FarmState['clock'] {
  return clockAtTick(
    (state.clock.yearIndex * DAYS_PER_CROP_YEAR +
      Math.min(DAYS_PER_CROP_YEAR, Math.max(1, day)) -
      1) *
      PHASES_PER_DAY,
  );
}

function ordered(
  state: FarmState,
  operation: 'mow_forage' | 'bale_forage',
  cropId: 'cover_mix' | 'alfalfa' = 'cover_mix',
  extra: Record<string, unknown> = {},
): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new TypeError('no field');
  const order = {
    ...createWorkOrder({
      id: `WO-FORAGE-${operation}`,
      operation,
      fieldId: field.id,
      acres: field.acres,
      createdTick: 0,
      plan: {
        passes: 1,
        distanceKm: 1,
        fieldEfficiency: 1,
        areaRateHaH: 1,
        areaRateAcH: 1,
        timeHours: 1,
      },
      effectData: {
        kind: 'forage_field' as const,
        operation,
        cropId,
        ...extra,
      },
    }),
    status: 'complete' as const,
  };
  if (order.effectData?.kind !== 'forage_field') {
    throw new TypeError('bad effect data');
  }
  return applyForageWorkOrderCompletion(
    state,
    order,
    order.effectData,
    state.clock,
    SEED,
  );
}

function withWindrow(
  state: FarmState,
  moisturePct: number,
  status: ForageFieldRecord['status'] = 'curing',
): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new TypeError('no field');
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      forage: {
        fields: [
          {
            fieldId: field.id,
            cropId: 'cover_mix',
            cutYearIndex: state.clock.yearIndex,
            cutDay: Math.max(1, state.clock.day - 3),
            cutAcres: field.acres,
            moisturePct,
            qualityPct: 82,
            rainHits: 0,
            status,
          },
        ],
        lots: [],
        tests: [],
      },
    },
  };
}

describe('forage forecast surface', () => {
  test('forecast wraps past day 365 and carries widening confidence bands', () => {
    const days = forageForecastDays('seed-1', 364);
    expect(days).toHaveLength(7);
    expect(days[1]?.day).toBe(365);
    expect(days[2]?.day).toBe(1);
    expect(days[0]?.day).toBe(364);
    const first = days[0]?.confidence?.tMaxC;
    const last = days[6]?.confidence?.tMaxC;
    if (first === undefined || last === undefined)
      throw new TypeError('no band');
    expect(last.p90 - last.p10).toBeGreaterThanOrEqual(first.p90 - first.p10);
    const truth = dailyWeather('seed-1', 364);
    expect(days[0]?.day).not.toBeUndefined();
    expect(typeof truth.tMaxC).toBe('number');
  });

  test('a wet-pessimistic band brackets the point projection', () => {
    const forecast = forageForecastDays('seed-1', 160);
    const record: ForageFieldRecord = {
      fieldId: 'F-001',
      cropId: 'alfalfa',
      cutYearIndex: 0,
      cutDay: 155,
      moisturePct: 40,
      qualityPct: 90,
      rainHits: 0,
      status: 'curing',
    };
    const [row] = projectForageWindrows([record], forecast, 160);
    if (row === undefined) throw new TypeError('no projection');
    expect(row.rainRiskDaysBest).toBeLessThanOrEqual(row.rainRiskDaysWorst);
    if (
      row.daysToBaleWindowBest !== null &&
      row.daysToBaleWindowWorst !== null
    ) {
      expect(row.daysToBaleWindowBest).toBeLessThanOrEqual(
        row.daysToBaleWindowWorst,
      );
    }
  });

  test('manage_forage status survives a day-364 read', async () => {
    const state = withWindrow(pastureState(), 20);
    const run = await createRun({ seed: '1' });
    const session = createSession({
      ...run,
      state: { ...state, clock: dayClock(state, 364) },
    });
    const result = await invokeTool(session, 'manage_forage', {
      action: 'status',
    });
    expect(result.code).toBe('OK');
  });
});

describe('cut moisture and cut window', () => {
  test('cut moisture comes from the hay moisture model inside the cut band', () => {
    const moisture = forageCutMoisturePct('seed-1', 162, 'alfalfa');
    expect(moisture).toBeGreaterThanOrEqual(14);
    expect(moisture).toBeLessThanOrEqual(30);
    const cut = ordered(
      { ...pastureState(), clock: dayClock(pastureState(), 162) },
      'mow_forage',
    );
    expect(forageFor(cut)?.fields[0]?.moisturePct).toBe(
      forageCutMoisturePct(SEED, 162, 'cover_mix'),
    );
  });

  test('the cut window refuses a cold humid dry spell that cannot cure', () => {
    const winter = Array.from({ length: 7 }, () => ({
      tMaxC: 5,
      tMinC: -2,
      relativeHumidityPct: 95,
      precipMm: 0,
    }));
    expect(forageCutWindow(winter).canCut).toBe(false);
    const summer = Array.from({ length: 7 }, () => ({
      tMaxC: 30,
      tMinC: 16,
      relativeHumidityPct: 45,
      precipMm: 0,
    }));
    expect(forageCutWindow(summer).canCut).toBe(true);
  });

  test('the paired dry-vs-rained counterfactual prices the window', () => {
    const record: ForageFieldRecord = {
      fieldId: 'F-001',
      cropId: 'alfalfa',
      cutYearIndex: 0,
      cutDay: 0,
      moisturePct: 60,
      qualityPct: 80,
      rainHits: 0,
      status: 'curing',
    };
    const dry = Array.from({ length: 7 }, () => ({
      tMaxC: 30,
      tMinC: 16,
      relativeHumidityPct: 45,
      precipMm: 0,
    }));
    const rained = dry.map((day, index) =>
      index === 1 ? { ...day, precipMm: 12 } : day,
    );
    const pair = forageWeatherCounterfactual({
      record,
      dryForecast: dry,
      rainedForecast: rained,
    });
    expect(pair.dry.id).toBe('hay_dry_cured');
    expect(pair.rained.id).toBe('hay_rained_on');
    expect(pair.rained.rainHits).toBe(1);
    expect(pair.dry.valueCentsPerKg).toBeGreaterThanOrEqual(
      pair.rained.valueCentsPerKg,
    );
    expect(pair.deltaValueCentsPerKg).toBeGreaterThanOrEqual(0);
  });
});

describe('bale gate and status read', () => {
  test('a damp windrow below the severe gate bales with combustion risk', () => {
    const damp = ordered(
      withWindrow(pastureState(), 20),
      'bale_forage',
      'cover_mix',
      { storageId: 'barn' },
    );
    const lot = forageFor(damp)?.lots[0];
    expect(lot).toBeDefined();
    expect(lot?.combustionRiskPct ?? 0).toBeGreaterThan(0);
    expect(() => assertStateInvariants(damp)).not.toThrow();
  });

  test('the severe moisture gate still refuses a bale', () => {
    const refused = ordered(
      withWindrow(pastureState(), WET_BALING_SEVERE_MOISTURE_PCT),
      'bale_forage',
      'cover_mix',
      { storageId: 'barn' },
    );
    expect(forageFor(refused)?.lots ?? []).toHaveLength(0);
  });

  test('cover mix bales carry a grade and dispose clears a ruined windrow', () => {
    const baled = ordered(
      withWindrow(pastureState(), 16, 'ready'),
      'bale_forage',
      'cover_mix',
      { storageId: 'barn' },
    );
    const hayRow = baled.inventory.find((item) =>
      item.id.startsWith('L-FORAGE'),
    );
    expect(hayRow?.grade).toBeDefined();
    const discarded = discardForageWindrow(
      withWindrow(pastureState(), 24),
      pastureState().fields[0]?.id ?? '',
    );
    expect(discarded.ok).toBe(true);
    if (!discarded.ok) throw new TypeError('dispose failed');
    expect(forageFor(discarded.state)?.fields ?? []).toHaveLength(0);
  });

  test('status publishes cuttable stands, the cut window and equipment readiness', () => {
    const state = pastureState();
    expect(forageCuttableStands(state)).toHaveLength(1);
    const result = findToolInvoke(state, { action: 'status' });
    const data = result.data as Record<string, unknown>;
    expect(Array.isArray(data['cuttableStands'])).toBe(true);
    expect(data['cutWindow']).toBeDefined();
    const readiness = data['equipmentReadiness'] as Record<string, unknown>;
    expect(readiness['mow']).toBeDefined();
    expect(readiness['bale']).toBeDefined();
  });

  test('schedule echoes a forged moisturePct and names the next steps', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    await invokeTool(session, 'manage_pasture', {
      action: 'assign',
      fieldId: 'F-001',
      acres: 40,
    });
    const result = await invokeTool(session, 'manage_forage', {
      action: 'schedule',
      operation: 'mow_forage',
      fieldId: 'F-001',
      cropId: 'cover_mix',
      acres: 40,
      storageId: 'barn',
      moisturePct: 12,
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['ignoredArgs']).toContain('moisturePct');
    expect(Array.isArray(data['nextSteps'])).toBe(true);
    expect(data['equipmentReadiness']).toBeDefined();
  });
});

describe('night cure, spoilage and alerts', () => {
  test('small stored lots lose mass at the published rate', () => {
    const state = pastureState();
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    let next: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        forage: {
          fields: [],
          lots: [
            {
              id: 'FORAGE-L-TEST',
              inventoryLotId: 'L-FORAGE-TEST',
              fieldId: field.id,
              cropId: 'cover_mix',
              storageId: 'field',
              harvestedYearIndex: 0,
              harvestedDay: 1,
              moisturePct: 16,
              qualityPct: 80,
              quantityKg: 10,
              valueCentsPerKg: 10,
              depleted: false,
            },
          ],
          tests: [],
        },
      },
      inventory: [
        ...state.inventory,
        {
          id: 'L-FORAGE-TEST',
          productId: 'hay',
          quantity: 10,
          unit: 'kg',
          valueCents: 100,
        },
      ],
    };
    for (let day = 2; day <= 90; day += 1) {
      next = { ...next, clock: dayClock(next, day) };
      next = advanceForageNight(next, next.clock, SEED);
    }
    const held = next.inventory.find((item) => item.id === 'L-FORAGE-TEST');
    expect(held?.quantity ?? 0).toBeLessThan(10);
  });

  test('alerts skip baled windrows and flag a stalled cure', () => {
    const baled = withWindrow(pastureState(), 16, 'baled');
    expect(
      forageAlerts(baled).some((alert) => alert.id.startsWith('forage:rain:')),
    ).toBe(false);
    const stalled = withWindrow(pastureState(), 60, 'curing');
    const ids = forageAlerts(stalled).map((alert) => alert.id);
    expect(ids.some((id) => id.startsWith('forage:cure-stalled:'))).toBe(true);
  });
});

function findToolInvoke(
  state: FarmState,
  input: Record<string, unknown>,
): { code: string; data: unknown } {
  // Direct tool invocation keeps the regression free of a full session.
  const tool = require('../../../src/farmbench/tools/registry.ts').findTool(
    'manage_forage',
  );
  return tool.invoke(state, input, { seed: SEED, catalog });
}
