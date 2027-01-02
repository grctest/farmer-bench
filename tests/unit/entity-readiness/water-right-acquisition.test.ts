/** Regression coverage for the water-right-acquisition findings (WRA-01,03..07). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  checkIrrigationFeasibility,
  ensureFieldWater,
  remainingMlForRight,
} from '../../../src/farmbench/engine/water-rights.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

const catalog = await loadCatalogBundle();
const SEED = 'water-right-acquisition-regression';
const FIELD_ID = 'F-001';

function base(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  context: { seed: string; catalog?: typeof catalog } = {
    seed: SEED,
    catalog,
  },
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, context);
}

function fieldOf(state: FarmState) {
  const field = state.fields.find((candidate) => candidate.id === FIELD_ID);
  if (field === undefined) throw new Error('missing field');
  return field;
}

function buySurface(
  state: FarmState,
  years = 1,
): { state: FarmState; data: Record<string, unknown> } {
  const result = invoke('buy_water_right', state, {
    fieldId: FIELD_ID,
    sourceId: 'river_surface_right',
    years,
  });
  if (result.code !== 'OK') throw new Error(`buy failed: ${result.code}`);
  return { state: result.state, data: result.data as Record<string, unknown> };
}

function withDrought(state: FarmState, severity = 1): FarmState {
  return {
    ...state,
    events: [
      ...state.events,
      {
        id: 'EV-DROUGHT-WRA',
        eventId: 'drought',
        name: 'Drought',
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        phase: state.clock.phase,
        startTick: Math.max(0, state.clock.ticks - 1),
        expiresAtTick: state.clock.ticks + 100,
        severity: severity >= 1 ? 'high' : severity >= 0.7 ? 'medium' : 'low',
        affectedSystems: ['agronomy'],
      },
    ],
  };
}

describe('WRA-01 summary readouts carry expiry, acres and limits', () => {
  test('buy and get_water_status surface the right term and acreage', () => {
    const { state, data } = buySurface(base(), 1);
    expect(data['expiresYearIndex']).toBe(state.clock.yearIndex + 1);
    expect(data['acres']).toBe(fieldOf(state).acres);
    const status = invoke('get_water_status', state, {});
    expect(status.code).toBe('OK');
    const rows = (
      status.data as {
        rights?: {
          rightId: string;
          acres?: number;
          annualLimitMl?: number;
          usedMl?: number;
          expiresYearIndex?: number;
        }[];
      }
    ).rights;
    const row = rows?.find((entry) => entry.rightId === `WR-${FIELD_ID}`);
    expect(row?.acres).toBe(fieldOf(state).acres);
    expect(row?.expiresYearIndex).toBe(state.clock.yearIndex + 1);
    expect(row?.annualLimitMl ?? 0).toBeGreaterThan(0);
    expect(row?.usedMl).toBe(0);
  });

  test('a purchased right alerts before lapse and a dry field does not', () => {
    const alertsOf = (probe: FarmState) =>
      (
        buildObservation(probe, { seed: SEED }) as {
          alerts?: readonly { id: string; enablingTool?: string }[];
        }
      ).alerts ?? [];
    const { state } = buySurface(base(), 1);
    const alert = alertsOf(state).find(
      (entry) => entry.id === `water:right_expiry:WR-${FIELD_ID}`,
    );
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('buy_water_right');
    const dry = alertsOf(base());
    expect(
      dry.some((entry) => entry.id.startsWith('water:right_expiry:')),
    ).toBe(false);
  });
});

describe('WRA-03 drought cutoff is a distinct, actionable refusal', () => {
  test('a drought-closed surface source refuses with the drought code', () => {
    const { state } = buySurface(base(), 1);
    const field = fieldOf(state);
    const refusal = checkIrrigationFeasibility({
      ...(state.water === undefined ? {} : { water: state.water }),
      field,
      mm: 1,
      acres: field.acres,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      parcelFeatures: field.parcelFeatures,
      droughtSeverity: 1,
    });
    expect(refusal.ok).toBe(false);
    if (refusal.ok) throw new Error('drought should refuse');
    expect(refusal.code).toBe('SOURCE_UNAVAILABLE_DROUGHT');
    expect(refusal.data['enablingTool']).toBe('get_water_status');
    expect(refusal.data['remedies']).toContain('wait_for_drought_end');
  });

  test('get_water_status remaining volume follows the drought cut', () => {
    const { state } = buySurface(base(), 1);
    const right = (state.water?.rights ?? []).find(
      (candidate) => candidate.id === `WR-${FIELD_ID}`,
    );
    if (right === undefined) throw new Error('missing right');
    const clear = remainingMlForRight(right, 0);
    const cut = remainingMlForRight(right, 1);
    expect(clear).toBeGreaterThan(0);
    expect(cut).toBe(0);
    const status = invoke('get_water_status', withDrought(state, 1), {});
    const rows = (
      status.data as {
        rights?: { rightId: string; remainingLitres?: number }[];
      }
    ).rights;
    const row = rows?.find((entry) => entry.rightId === `WR-${FIELD_ID}`);
    expect(row?.remainingLitres).toBe(0);
  });
});

describe('WRA-04 the expiry boundary grants exactly the purchased years', () => {
  test('a one-year right expires at the next crop year', () => {
    const { state } = buySurface(base(), 1);
    const nextYear: FarmState = {
      ...state,
      clock: { ...state.clock, yearIndex: state.clock.yearIndex + 1 },
    };
    expect(
      ensureFieldWater(
        nextYear.water,
        fieldOf(nextYear),
        nextYear.clock.yearIndex,
        fieldOf(nextYear).parcelFeatures,
        nextYear.clock.day,
      ),
    ).toBeUndefined();
    const refusal = checkIrrigationFeasibility({
      ...(nextYear.water === undefined ? {} : { water: nextYear.water }),
      field: fieldOf(nextYear),
      mm: 1,
      acres: fieldOf(nextYear).acres,
      yearIndex: nextYear.clock.yearIndex,
      day: nextYear.clock.day,
      parcelFeatures: fieldOf(nextYear).parcelFeatures,
    });
    expect(refusal.ok).toBe(false);
    if (refusal.ok) throw new Error('expired right should refuse');
    expect(refusal.code).toBe('WATER_RIGHT_EXPIRED');
    expect(computeNav(nextYear).waterRights).toBe(0);
  });

  test('a two-year right stays valid in year one', () => {
    const { state } = buySurface(base(), 2);
    const nextYear: FarmState = {
      ...state,
      clock: { ...state.clock, yearIndex: state.clock.yearIndex + 1 },
    };
    expect(
      ensureFieldWater(
        nextYear.water,
        fieldOf(nextYear),
        nextYear.clock.yearIndex,
        fieldOf(nextYear).parcelFeatures,
        nextYear.clock.day,
      ),
    ).toBeDefined();
    expect(computeNav(nextYear).waterRights).toBeGreaterThan(0);
  });
});

describe('WRA-05 purchase cannot bypass a parcel without irrigation capability', () => {
  test('a flood-risk parcel refuses the purchase and a pivot parcel succeeds', () => {
    const state = base();
    const flood: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD_ID
          ? {
              ...field,
              parcelId: 'river_bottom_80',
              parcelFeatures: ['flood_risk'],
            }
          : field,
      ),
    };
    const refused = invoke('buy_water_right', flood, {
      fieldId: FIELD_ID,
      sourceId: 'river_surface_right',
    });
    expect(refused.code).not.toBe('OK');
    const pivot: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD_ID
          ? {
              ...field,
              parcelId: 'irrigated_120',
              parcelFeatures: ['irrigation_pivot'],
            }
          : field,
      ),
    };
    const bought = invoke('buy_water_right', pivot, {
      fieldId: FIELD_ID,
      sourceId: 'river_surface_right',
    });
    expect(bought.code).toBe('OK');
  });

  test('an existing right on an explicitly unserviced parcel is not honoured', () => {
    const { state } = buySurface(base(), 1);
    const field = fieldOf(state);
    expect(
      ensureFieldWater(
        state.water,
        field,
        state.clock.yearIndex,
        ['flood_risk'],
        state.clock.day,
      ),
    ).toBeUndefined();
    // Legacy saves without features keep compatibility.
    expect(
      ensureFieldWater(
        state.water,
        field,
        state.clock.yearIndex,
        undefined,
        state.clock.day,
      ),
    ).toBeDefined();
  });
});

describe('WRA-06 renewal keeps priority seniority', () => {
  test('re-purchase preserves the original priority year', () => {
    const { state } = buySurface(base(), 1);
    const later: FarmState = {
      ...state,
      clock: { ...state.clock, yearIndex: 5 },
    };
    const renewed = invoke('buy_water_right', later, {
      fieldId: FIELD_ID,
      sourceId: 'river_surface_right',
      years: 2,
    });
    expect(renewed.code).toBe('OK');
    const right = (renewed.state.water?.rights ?? []).find(
      (candidate) => candidate.id === `WR-${FIELD_ID}`,
    );
    expect(right?.priorityYear).toBe(state.clock.yearIndex);
  });
});

describe('WRA-07 VRI refusal and capacity refusal name their next tool', () => {
  test('an out-of-range VRI factor returns a reasoned validation error', () => {
    const state = base();
    const field = fieldOf(state);
    const zoneId = field.zones?.[0]?.id ?? '';
    if (zoneId === '') throw new Error('missing zone');
    const refused = invoke('set_variable_irrigation', state, {
      fieldId: FIELD_ID,
      rates: [{ zoneId, factor: 0.4 }],
    });
    expect(refused.code).toBe('VALIDATION_ERROR');
    const data = refused.data as {
      reason?: string;
      enablingTool?: string;
    };
    expect(typeof data.reason).toBe('string');
    expect(data.enablingTool).toBe('set_variable_irrigation');
  });

  test('a daily-capacity refusal keeps the irrigation tool pointer', () => {
    const state = base();
    const field = fieldOf(state);
    const refusal = checkIrrigationFeasibility({
      ...(state.water === undefined ? {} : { water: state.water }),
      field,
      mm: 1,
      acres: field.acres,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      parcelFeatures: field.parcelFeatures,
    });
    expect(refusal.ok).toBe(false);
    if (refusal.ok) throw new Error('capacity should refuse');
    expect(refusal.code).toBe('WELL_CAPACITY_EXCEEDED');
    expect(refusal.data['enablingTool']).toBe('irrigate_field');
  });
});
