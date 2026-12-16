/** Acceptance tests for shared irrigation gates, catalog parity and live water helpers. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  WellCapacityState,
} from '../../src/farmbench/engine/state/types.ts';
import {
  DEFAULT_TILE_SYSTEM,
  type FieldDrainage,
} from '../../src/farmbench/engine/tile-drainage.ts';
import { advanceWaterOpsNight } from '../../src/farmbench/engine/water-operations.ts';
import {
  cropDayOrdinal,
  ensureFieldWater,
  frostGuardActiveOn,
} from '../../src/farmbench/engine/water-rights.ts';
import { assertIrrigationOrderGates } from '../../src/farmbench/tools/registry/field-work.ts';
import { parityWellCapacityLpm } from '../../src/farmbench/tools/registry/water.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import { createIrrigateWorkOrder } from '../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit#Unit test suite#final-assets-water]]
const catalog = await loadCatalogBundle();
const FIELD_ID = 'F-001';

function base(): FarmState {
  return buildStartingState(catalog);
}

function dryField(state: FarmState): FarmState {
  const { water: _water, ...withoutWater } = state;
  void _water;
  return {
    ...withoutWater,
    fields: state.fields.map((field) =>
      field.id === FIELD_ID
        ? {
            ...field,
            soil: { ...field.soil, waterMm: 20, fieldCapacityMm: 200 },
          }
        : field,
    ),
  };
}

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new TypeError(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: 'final-assets', catalog });
}

describe('final assets: shared irrigation order gates', () => {
  test('the sensor advice path refuses a field with no water right', () => {
    const state = dryField(base());
    const tool = findTool('schedule_irrigation');
    if (tool === undefined) throw new TypeError('missing schedule_irrigation');
    const result = tool.invoke(
      state,
      { fieldId: FIELD_ID },
      {
        seed: 'final-assets',
      },
    );
    expect(result.code).toBe('NO_WATER_RIGHT');
    expect(result.state.workOrders).toHaveLength(state.workOrders.length);
    expect(result.state.finance.cashCents).toBe(state.finance.cashCents);
  });

  test('the same gates reject a saturated field at order time', () => {
    const baseState = base();
    const field = baseState.fields.find(
      (candidate) => candidate.id === FIELD_ID,
    );
    if (field === undefined) throw new TypeError('missing field');
    const resolved = ensureFieldWater(
      undefined,
      field,
      baseState.clock.yearIndex,
      ['home_yard'],
      baseState.clock.day,
    );
    if (resolved === undefined) throw new TypeError('missing resolved water');
    const saturated: FarmState = {
      ...baseState,
      water: resolved.water,
      fields: baseState.fields.map((candidate) =>
        candidate.id === FIELD_ID
          ? {
              ...candidate,
              soil: {
                ...candidate.soil,
                waterMm: candidate.soil.fieldCapacityMm,
              },
            }
          : candidate,
      ),
    };
    const created = createIrrigateWorkOrder(saturated, {
      fieldId: FIELD_ID,
      mm: 10,
    });
    const gated = assertIrrigationOrderGates(saturated, created);
    expect(gated.code).toBe('SOIL_SATURATED');
    expect(gated.state.workOrders).toHaveLength(saturated.workOrders.length);
    expect(gated.state.finance.cashCents).toBe(saturated.finance.cashCents);
  });
});

describe('final assets: catalog-derived well parity', () => {
  test('a home-yard domestic well matches the catalog baseline', () => {
    const state = {
      ...base(),
      fields: base().fields.map((field) =>
        field.id === FIELD_ID
          ? { ...field, parcelFeatures: ['home_yard'] }
          : field,
      ),
    };
    expect(parityWellCapacityLpm(state, FIELD_ID, { catalog })).toBe(138);
    const result = invoke('buy_water_right', state, {
      fieldId: FIELD_ID,
      sourceId: 'domestic_well',
      allowCapacityRegression: false,
    });
    expect(result.code).toBe('OK');
    const data = result.data as { parityBasisLpm?: number };
    expect(data.parityBasisLpm).toBe(138);
  });

  test('a real downgrade from a 420 LPM well still fails the guard', () => {
    const state = base();
    const well: WellCapacityState = {
      id: `WELL-${FIELD_ID}`,
      waterRightId: `WR-${FIELD_ID}`,
      capacityLpm: 420,
      pumpEfficiency: 0.65,
      energyKwhPerMl: 1.8,
      condition: 100,
    };
    const withWell: FarmState = {
      ...state,
      water: { rights: [], wells: [well], irrigationEvents: [] },
    };
    expect(parityWellCapacityLpm(withWell, FIELD_ID, { catalog })).toBe(420);
    const result = invoke('buy_water_right', withWell, {
      fieldId: FIELD_ID,
      sourceId: 'domestic_well',
      allowCapacityRegression: false,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
  });
});

describe('final assets: live water helper consumers', () => {
  test('frostGuardActiveOn is the canonical previous-night predicate', () => {
    const state = base();
    const now = cropDayOrdinal(state.clock.yearIndex, state.clock.day);
    expect(
      frostGuardActiveOn(now - 1, state.clock.yearIndex, state.clock.day),
    ).toBe(true);
    expect(
      frostGuardActiveOn(now - 2, state.clock.yearIndex, state.clock.day),
    ).toBe(false);
  });

  test('night resolution does not overwrite a live previous-night guard', () => {
    const state = base();
    const ordinal = cropDayOrdinal(state.clock.yearIndex, state.clock.day) - 1;
    const clock = state.clock;
    const guarded: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        waterOps: {
          frostArms: [
            {
              id: 'FROST-final-assets',
              fieldId: FIELD_ID,
              armedYearIndex: clock.yearIndex,
              armedDay: clock.day,
              targetYearIndex: clock.yearIndex,
              targetDay: clock.day,
              resolved: false,
              cropId: 'pumpkin',
            },
          ],
          troughChecks: [],
          heatedTroughs: [],
        },
      },
      fields: state.fields.map((field) =>
        field.id === FIELD_ID
          ? {
              ...field,
              frostGuardOrdinal: ordinal,
              frostGuardSurvivalFactor: 1,
            }
          : field,
      ),
    };
    const next = advanceWaterOpsNight(guarded, clock, 'final-assets');
    const field = next.fields.find((candidate) => candidate.id === FIELD_ID);
    expect(field?.frostGuardOrdinal).toBe(ordinal);
    expect(field?.frostGuardSurvivalFactor).toBe(1);
    const status = invoke('manage_water_ops', next, { action: 'status' });
    const data = status.data as { frostGuards?: readonly unknown[] };
    expect(data.frostGuards?.length).toBe(1);
  });

  test('block and unblock reach the pure tile outlet helper', () => {
    const baseState = base();
    const drainage: FieldDrainage = {
      acres: 40,
      tileInstalled: true,
      tile: { ...DEFAULT_TILE_SYSTEM },
      wetSpotFraction: 0.2,
      waterwayFraction: 0.05,
    };
    const state: FarmState = {
      ...baseState,
      fields: baseState.fields.map((field) =>
        field.id === FIELD_ID ? { ...field, drainage } : field,
      ),
    };
    const blocked = invoke('manage_water_ops', state, {
      action: 'block',
      fieldId: FIELD_ID,
    });
    expect(blocked.code).toBe('OK');
    expect(
      blocked.state.fields.find((field) => field.id === FIELD_ID)?.drainage
        ?.outletBlocked,
    ).toBe(true);
    const cleared = invoke('manage_water_ops', blocked.state, {
      action: 'unblock',
      fieldId: FIELD_ID,
    });
    expect(
      cleared.state.fields.find((field) => field.id === FIELD_ID)?.drainage
        ?.outletBlocked,
    ).toBe(false);
  });
});

describe('final assets: prompt and schema parity', () => {
  test('water prompts note the live tool names behind historical helpers', async () => {
    const note = await Bun.file('plan-prompt/water-01-domestic-well.md').text();
    expect(note).toContain('Live tool-name notes');
    expect(note).toContain('schedule_irrigation');
    expect(note).toContain('inspect_pivot');
    expect(note).toContain('repair_tile');
  });

  test('land prompts no longer call live lease helpers advisory', async () => {
    const note = await Bun.file('plan-prompt/land-01-home-place-40.md').text();
    expect(note).toContain('stores requests as `pending`');
    expect(note).toContain('live helpers');
  });

  test('buy_land publishes both id aliases as required', () => {
    const tool = findTool('buy_land');
    expect(tool).toBeDefined();
    const schema = tool?.inputSchema as {
      properties?: Record<string, unknown>;
      allOf?: readonly Record<string, unknown>[];
    };
    expect(schema.properties?.['parcelId']).toBeDefined();
    expect(schema.properties?.['parcel_id']).toBeDefined();
    expect(JSON.stringify(schema.allOf)).toContain('parcel_id');
    const result = invoke('buy_land', base(), {
      parcel_id: 'crp_ready_strip_35',
      financed: false,
    });
    expect(result.code).not.toBe('UNKNOWN_PARCEL');
  });
});
