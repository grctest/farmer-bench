/**
 * Batch slice 19b: coverage column tiling, absolute due-date urgency, mask
 * fallback reasons, zone composition, zoned lime incorporation, and the
 * owner-exhausted pause TTL.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  carryOverOwnerPause,
  pausedDays,
} from '../../../src/farmbench/engine/scheduler/carry-over.ts';
import {
  activateWorkOrder,
  advanceWorkOrder,
  coverageColumnSlices,
  createWorkOrder,
  reserveWorkOrder,
  sortWorkOrders,
  type WorkOrderState,
  type WorkOrderZone,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { applyZoneCompletion } from '../../../src/farmbench/engine/scheduler/zone-commit.ts';
import { createGridRef } from '../../../src/farmbench/engine/spatial/grid.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-19b]]
const catalog = await loadCatalogBundle();
const plan = planOperation(
  { acres: 40, widthM: 200, lengthM: 809 },
  { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
);

function zonedOrder(
  id: string,
  zones: readonly WorkOrderZone[],
  acres = 40,
): WorkOrderState {
  return createWorkOrder({
    id,
    operation: 'till',
    fieldId: 'F-001',
    acres,
    plan,
    createdTick: 0,
    zones,
    cellM: 10,
  });
}

function activeOrder(order: WorkOrderState): WorkOrderState {
  return activateWorkOrder(reserveWorkOrder(order, 'M-001', 'W-001'), 0);
}

function fieldById(state: ReturnType<typeof buildStartingState>, id: string) {
  const field = state.fields.find((candidate) => candidate.id === id);
  if (field === undefined) throw new Error(`missing field ${id}`);
  return field;
}

describe('coverage column slices', () => {
  test('adjacent zone slices tile the grid without overlap', () => {
    const grid = createGridRef('F-001', 100, 100, 1);
    expect(grid.cols).toBe(100);
    const slices = coverageColumnSlices(
      grid,
      [
        { id: 'Z-1', acres: 33.7 },
        { id: 'Z-2', acres: 66.3 },
      ],
      100,
    );
    expect(slices).toEqual([
      { c0: 0, c1: 34 },
      { c0: 34, c1: 100 },
    ]);
    for (let index = 1; index < slices.length; index += 1) {
      expect(slices[index]?.c0).toBe(slices[index - 1]?.c1);
    }
  });

  test('a headland remainder leaves trailing columns unworked', () => {
    const grid = createGridRef('F-001', 100, 100, 1);
    const slices = coverageColumnSlices(
      grid,
      [
        { id: 'Z-1', acres: 20 },
        { id: 'Z-2', acres: 20 },
      ],
      100,
    );
    expect(slices).toEqual([
      { c0: 0, c1: 20 },
      { c0: 20, c1: 40 },
    ]);
  });
});

describe('work-order urgency ordering', () => {
  test('due dates compare on absolute run days across the year boundary', () => {
    const lateThisYear = createWorkOrder({
      id: 'WO-YEAR0',
      operation: 'till',
      fieldId: 'F-001',
      acres: 40,
      plan,
      createdTick: 0,
      dueDay: 300,
      dueYearIndex: 0,
    });
    const earlyNextYear = createWorkOrder({
      id: 'WO-YEAR1',
      operation: 'till',
      fieldId: 'F-001',
      acres: 40,
      plan,
      createdTick: 0,
      dueDay: 5,
      dueYearIndex: 1,
    });
    expect(
      sortWorkOrders([earlyNextYear, lateThisYear]).map((order) => order.id),
    ).toEqual(['WO-YEAR0', 'WO-YEAR1']);
  });

  test('same-year due dates keep their ascending order', () => {
    const later = createWorkOrder({
      id: 'WO-LATER',
      operation: 'till',
      fieldId: 'F-001',
      acres: 40,
      plan,
      createdTick: 0,
      dueDay: 20,
    });
    const sooner = createWorkOrder({
      id: 'WO-SOONER',
      operation: 'till',
      fieldId: 'F-001',
      acres: 40,
      plan,
      createdTick: 0,
      dueDay: 5,
    });
    expect(sortWorkOrders([later, sooner]).map((order) => order.id)).toEqual([
      'WO-SOONER',
      'WO-LATER',
    ]);
  });
});

describe('mask fallback reasons', () => {
  test('an unsupported cellM notes the resolution instead of staying silent', () => {
    const order = activeOrder(
      createWorkOrder({
        id: 'WO-CELL-2',
        operation: 'till',
        fieldId: 'F-001',
        acres: 40,
        plan,
        createdTick: 0,
        zoneId: 'Z-1',
        zoneAcres: 40,
        cellM: 2,
      }),
    );
    const notes: string[] = [];
    advanceWorkOrder(order, 1, 1, (message) => notes.push(message));
    expect(notes.some((note) => note.includes('unsupported cellM 2'))).toBe(
      true,
    );
  });

  test('a supported resolution under the cap emits no fallback note', () => {
    const order = activeOrder(
      createWorkOrder({
        id: 'WO-CELL-10',
        operation: 'till',
        fieldId: 'F-001',
        acres: 40,
        plan,
        createdTick: 0,
        zoneId: 'Z-1',
        zoneAcres: 40,
        cellM: 10,
      }),
    );
    const notes: string[] = [];
    advanceWorkOrder(order, 1, 1, (message) => notes.push(message));
    expect(notes.some((note) => note.includes('unsupported cellM'))).toBe(
      false,
    );
  });
});

describe('zone composition', () => {
  test('zones below order acres still compose to the legacy factor', () => {
    const base = buildStartingState(catalog);
    const target = fieldById(base, 'F-001');
    const seeded = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === target.id ? { ...field, residueKgHa: 1000 } : field,
      ),
    };
    const order: WorkOrderState = {
      ...zonedOrder(
        'WO-COMPOSE',
        [
          { id: 'Z-1', acres: 20 },
          { id: 'Z-2', acres: 20 },
        ],
        80,
      ),
      zoneProgress: { 'Z-1': 100, 'Z-2': 0 },
    };
    const first = applyZoneCompletion(seeded, order, 'Z-1', seeded.clock);
    const afterFirst = fieldById(first.state, target.id);
    expect(afterFirst.residueKgHa).toBeCloseTo(1000 * Math.sqrt(0.5), 9);
    const second = applyZoneCompletion(
      first.state,
      {
        ...order,
        committedZones: ['Z-1'],
        zoneProgress: { 'Z-1': 100, 'Z-2': 100 },
      },
      'Z-2',
      seeded.clock,
    );
    expect(fieldById(second.state, target.id).residueKgHa).toBeCloseTo(
      500,
      9,
    );
  });
});

describe('zoned lime incorporation', () => {
  test('partial till keeps lime pending and composes the pH credit', () => {
    const base = buildStartingState(catalog);
    const target = fieldById(base, 'F-001');
    const seeded = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === target.id
          ? {
              ...field,
              lime: { status: 'applied_pending_incorporation' as const },
              soil: { ...field.soil, ph: 5 },
            }
          : field,
      ),
    };
    const zones: WorkOrderZone[] = [
      { id: 'Z-1', acres: 10 },
      { id: 'Z-2', acres: 10 },
      { id: 'Z-3', acres: 20 },
    ];
    const order: WorkOrderState = {
      ...zonedOrder('WO-LIME', zones),
      zoneProgress: { 'Z-1': 100, 'Z-2': 0, 'Z-3': 0 },
    };
    const first = applyZoneCompletion(seeded, order, 'Z-1', seeded.clock);
    const afterFirst = fieldById(first.state, target.id);
    expect(afterFirst.lime?.status).toBe('applied_pending_incorporation');
    expect(afterFirst.soil.ph).toBeGreaterThan(5);
    expect(afterFirst.soil.ph).toBeLessThan(5.36);

    const second = applyZoneCompletion(
      first.state,
      {
        ...order,
        committedZones: ['Z-1'],
        zoneProgress: { 'Z-1': 100, 'Z-2': 100, 'Z-3': 0 },
      },
      'Z-2',
      seeded.clock,
    );
    const third = applyZoneCompletion(
      second.state,
      {
        ...order,
        committedZones: ['Z-1', 'Z-2'],
        zoneProgress: { 'Z-1': 100, 'Z-2': 100, 'Z-3': 100 },
      },
      'Z-3',
      seeded.clock,
    );
    const afterAll = fieldById(third.state, target.id);
    expect(afterAll.lime?.status).toBe('incorporated');
    expect(afterAll.soil.ph).toBeCloseTo(5 + (6.8 - 5) * 0.2, 3);
  });

  test('a zoned till with no pending lime leaves pH untouched', () => {
    const base = buildStartingState(catalog);
    const target = fieldById(base, 'F-001');
    const order: WorkOrderState = {
      ...zonedOrder('WO-NO-LIME', [{ id: 'Z-1', acres: 40 }]),
      zoneProgress: { 'Z-1': 100 },
    };
    const result = applyZoneCompletion(base, order, 'Z-1', base.clock);
    const after = fieldById(result.state, target.id);
    expect(after.lime).toBeUndefined();
    expect(after.soil.ph).toBe(target.soil.ph);
  });
});

describe('owner-exhausted pause TTL', () => {
  test('a still-exhausted owner does not reset the pause age', () => {
    const paused: WorkOrderState = {
      ...createWorkOrder({
        id: 'WO-OWNER-TTL',
        operation: 'till',
        fieldId: 'F-001',
        acres: 10,
        plan,
        createdTick: 0,
      }),
      status: 'paused_operator',
      operatorId: 'W-owner',
      pausedReason: 'operator_exhausted',
      pausedDay: 1,
      pausedYearIndex: 0,
    };
    const carried = carryOverOwnerPause(paused, true);
    // Same reference: the Night pass writes nothing while the owner is out.
    expect(carried).toBe(paused);
    expect(pausedDays(carried, 20, 0)).toBe(19);
    expect(pausedDays(carried, 22, 0)).toBe(21);
    const recovered = carryOverOwnerPause(paused, false);
    expect(recovered).toMatchObject({
      pausedDay: 1,
      pausedYearIndex: 0,
      pausedReason: 'owner recovered',
    });
  });
});
