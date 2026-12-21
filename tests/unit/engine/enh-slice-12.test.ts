/** Observation-slice fixes: due-day inversion, per-field windows, read payloads. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  type AlertObservation,
  buildObservation,
} from '../../../src/farmbench/engine/observe.ts';
import { alertPriority } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { weatherForSprayStop } from '../../../src/farmbench/engine/spray-ticket-terms.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { observabilityToolEntries } from '../../../src/farmbench/tools/registry/observability.ts';
import type { ToolDefinition } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-12]]
const catalog = await loadCatalogBundle();
const FIELD = 'F-001';
const SEED = 'enh-slice-12';

function base(): FarmState {
  return buildStartingState(catalog);
}

function clockFor(yearIndex: number, day: number): FarmState['clock'] {
  return clockAtTick((yearIndex * 365 + day - 1) * 4);
}

function tool(name: string): ToolDefinition {
  const found = observabilityToolEntries.find(
    (entry) => entry.tool.name === name,
  );
  if (found === undefined) throw new Error(`missing tool ${name}`);
  return found.tool;
}

function invoke<T>(
  name: string,
  state: FarmState,
  args: unknown,
  context?: unknown,
): T {
  return tool(name).invoke(state, args, context as never).data as T;
}

function withHerdCare(
  state: FarmState,
  clock: FarmState['clock'],
  care: { readonly lastFedYearIndex?: number; readonly lastFedDay?: number },
): FarmState {
  return {
    ...state,
    clock,
    livestock: state.livestock.map((herd, index) =>
      index === 0
        ? {
            ...herd,
            feedReserveKg: 500,
            waterReserveL: 500,
            care: { ...care, recentTasks: [] },
          }
        : herd,
    ),
  };
}

function herdCareRow(state: FarmState) {
  const herdId = state.livestock[0]?.id;
  const row = buildObservation(state).readiness.herdCare.find(
    (candidate) => candidate.herdId === herdId,
  );
  if (row === undefined) throw new Error('missing herd-care row');
  return row;
}

describe('herd-care due day is one-based', () => {
  test('reports the chore day, not the previous day', () => {
    const state = withHerdCare(base(), clockFor(0, 10), {
      lastFedYearIndex: 0,
      lastFedDay: 8,
    });
    const row = herdCareRow(state);
    expect(row.due).toContain('feed');
    expect(row.dueYearIndex).toBe(0);
    expect(row.dueDay).toBe(9);
  });

  test('rolls into the next crop year as day 1, never day 0', () => {
    const state = withHerdCare(base(), clockFor(1, 2), {
      lastFedYearIndex: 0,
      lastFedDay: 365,
    });
    const row = herdCareRow(state);
    expect(row.due).toContain('feed');
    expect(row.dueYearIndex).toBe(1);
    expect(row.dueDay).toBe(1);
  });
});

describe('get_field_microclimate work window is per field', () => {
  test('each row uses its own trafficability and names both levers', () => {
    const state = base();
    const first = state.fields[0];
    if (first === undefined) throw new Error('missing field');
    const twoFields: FarmState = {
      ...state,
      fields: [
        { ...first, id: 'F-001', trafficable: false },
        { ...first, id: 'F-002', trafficable: true },
      ],
    };
    const data = invoke<{
      readonly microclimates: readonly {
        readonly fieldId: string;
        readonly enablingTool: string;
        readonly workWindow: {
          readonly spray: {
            readonly code: string;
            readonly enablingTool?: string;
          };
          readonly outdoor: {
            readonly code: string;
            readonly enablingTool?: string;
          };
        };
      }[];
    }>('get_field_microclimate', twoFields, {});
    const wet = data.microclimates.find((row) => row.fieldId === 'F-001');
    const dry = data.microclimates.find((row) => row.fieldId === 'F-002');
    expect(wet?.workWindow.outdoor.code).toBe('TRAFFICABILITY');
    expect(dry?.workWindow.outdoor.code).toBe('OK');
    expect(wet?.workWindow.outdoor.enablingTool).toBe('install_tile');
    expect(dry?.workWindow.outdoor.enablingTool).toBe('manage_work_windows');
    expect(wet?.enablingTool).toBe('set_field_microclimate');
    expect(dry?.enablingTool).toBe('set_field_microclimate');
  });
});

describe('get_nitrogen_balance payload', () => {
  test('publishes the mineralization flux and the persisted process ledger', () => {
    const state = base();
    const enriched: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              soil: {
                ...field.soil,
                activeOrganicNitrogenKgHa: 100,
                temperatureC: 20,
                nitrogenProcessLedger: {
                  mineralizedKgHa: 12.5,
                  denitrifiedKgHa: 3.25,
                  leachedKgHa: 1.5,
                  events: 4,
                },
              },
            }
          : field,
      ),
    };
    const data = invoke<Record<string, unknown>>(
      'get_nitrogen_balance',
      enriched,
      { fieldId: FIELD },
    );
    expect(data['mineralizationKgHaToday'] as number).toBeGreaterThan(0);
    expect(data['seasonMineralizedKgHa']).toBe(12.5);
    expect(data['seasonDenitrifiedKgHa']).toBe(3.25);
    expect(data['seasonLeachedKgHa']).toBe(1.5);
    expect(data['processEvents']).toBe(4);
  });

  test('omits ledger fields when no ledger exists and reports zero mineralization when cold', () => {
    const state = base();
    const cold: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? { ...field, soil: { ...field.soil, temperatureC: 0 } }
          : field,
      ),
    };
    const data = invoke<Record<string, unknown>>('get_nitrogen_balance', cold, {
      fieldId: FIELD,
    });
    expect(data['mineralizationKgHaToday']).toBe(0);
    expect(data).not.toHaveProperty('seasonMineralizedKgHa');
  });
});

describe('get_spray_stop_status day authority', () => {
  test('previews the requested completion day and defaults to today', () => {
    const state = base();
    const fieldId = state.fields[0]?.id ?? FIELD;
    const weather = (day: number) =>
      weatherForSprayStop({ seed: SEED, fieldId, day });
    let wetDay = 1;
    let dryDay = 1;
    let minPrecip = Number.POSITIVE_INFINITY;
    let maxPrecip = Number.NEGATIVE_INFINITY;
    for (let day = 1; day <= 365; day += 1) {
      const precipMm = weather(day).precipMm;
      if (precipMm > maxPrecip) {
        maxPrecip = precipMm;
        wetDay = day;
      }
      if (precipMm < minPrecip) {
        minPrecip = precipMm;
        dryDay = day;
      }
    }
    expect(maxPrecip).toBeGreaterThan(minPrecip);
    const rainRisk = (minPrecip + maxPrecip) / 2;
    const stopRule = { rainRisk };
    const read = (args: Record<string, unknown>) =>
      invoke<{
        readonly weatherDay: number;
        readonly breach: { readonly breached: boolean };
      }>(
        'get_spray_stop_status',
        state,
        { fieldId, stopRule, ...args },
        {
          seed: SEED,
        },
      );
    const wet = read({ completionDay: wetDay });
    const dry = read({ completion_day: dryDay });
    expect(wet.weatherDay).toBe(wetDay);
    expect(wet.breach.breached).toBe(true);
    expect(dry.weatherDay).toBe(dryDay);
    expect(dry.breach.breached).toBe(false);
    const today = read({});
    expect(today.weatherDay).toBe(state.clock.day);
    expect(today.breach.breached).toBe(
      weather(state.clock.day).precipMm > rainRisk,
    );
  });
});

describe('subscription offers name the buying tool', () => {
  test('every available offer carries enablingTool subscribe', () => {
    const state = base();
    const withInfo: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        infoNetwork: { rumours: 0, subscriptionRecords: [] },
      },
    };
    const observation = buildObservation(withInfo);
    expect(observation.info).toBeDefined();
    const offers = observation.info?.availableSubscriptions ?? [];
    expect(offers.length).toBeGreaterThan(0);
    for (const offer of offers) {
      expect(offer.enablingTool).toBe('subscribe');
    }
    expect(observation.info?.enablingTool).toBe('get_advice');
  });
});

describe('alert priority orders critical first', () => {
  test('critical < high < medium < low < unknown', () => {
    const rank = (severity: string): number =>
      alertPriority({
        id: 'A',
        kind: 'event',
        message: 'm',
        severity,
      } as unknown as AlertObservation);
    expect(rank('critical')).toBeLessThan(rank('high'));
    expect(rank('high')).toBeLessThan(rank('medium'));
    expect(rank('medium')).toBeLessThan(rank('low'));
    expect(rank('low')).toBeLessThan(rank('unexpected'));
  });
});
