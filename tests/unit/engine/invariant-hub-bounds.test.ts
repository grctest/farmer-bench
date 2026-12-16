/** The invariant hub bounds work-order numerics and resolves bound ids. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  createWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#invariant-hub-bounds]]
const catalog = await loadCatalogBundle();

function baseWithOrder(
  patch?: Partial<WorkOrderState>,
): FarmState {
  const state = buildStartingState(catalog);
  const field = state.fields[0];
  if (field === undefined) throw new TypeError('no field');
  const plan = planOperation(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
  );
  const order = createWorkOrder({
    id: 'WO-INV-1',
    operation: 'till',
    fieldId: field.id,
    acres: field.acres,
    plan,
    priority: 0,
    createdTick: 0,
    machineId: state.machinery.machines[0]?.machineId ?? null,
  });
  return { ...state, workOrders: [{ ...order, ...patch }] };
}

describe('invariant hub bounds', () => {
  test('a valid queued order passes', () => {
    expect(() => assertStateInvariants(baseWithOrder())).not.toThrow();
  });

  test('NaN progress and acreage are rejected', () => {
    expect(() =>
      assertStateInvariants(baseWithOrder({ progressPct: Number.NaN })),
    ).toThrow(/progress/);
    expect(() =>
      assertStateInvariants(baseWithOrder({ acres: Number.NaN })),
    ).toThrow(/acres/);
  });

  test('dangling field, machine and operator references are rejected', () => {
    expect(() =>
      assertStateInvariants(baseWithOrder({ fieldId: 'F-999' })),
    ).toThrow(/unknown field/);
    expect(() =>
      assertStateInvariants(baseWithOrder({ machineId: 'M-9999' })),
    ).toThrow(/unknown machine/);
    expect(() =>
      assertStateInvariants(baseWithOrder({ operatorId: 'W-9999' })),
    ).toThrow(/unknown operator/);
  });
});
