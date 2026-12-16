/** Refuel settles winter protection from the drawn diesel lot, not a caller label. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { coldStartFailureRisk } from '../../../src/farmbench/engine/machinery.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-diesel-grade]]
const catalog = await loadCatalogBundle();

type FuelGrade = 'summer' | 'winter';

/**
 * Opening state with the yard diesel lot re-stamped and one machine drained.
 * Purpose: the refuel path must read persisted lot state, so the fixture only
 * ever changes the lot stamp and never feeds a grade through the machine.
 */
function fixture(lotGrade: FuelGrade | null): {
  readonly state: FarmState;
  readonly machineId: string;
} {
  const base = buildStartingState(catalog);
  const machine = base.machinery.machines.find(
    (candidate) => candidate.fuelCapacityL !== undefined,
  );
  if (machine === undefined) throw new Error('missing fuelled machine');
  return {
    machineId: machine.machineId,
    state: {
      ...base,
      inventory: base.inventory.map((lot) =>
        lot.productId === 'diesel'
          ? {
              id: lot.id,
              productId: lot.productId,
              quantity: lot.quantity,
              unit: lot.unit,
              valueCents: lot.valueCents,
              ...(lot.storageStructureId === undefined
                ? {}
                : { storageStructureId: lot.storageStructureId }),
              ...(lotGrade === null ? {} : { fuelGrade: lotGrade }),
            }
          : lot,
      ),
      machinery: {
        machines: base.machinery.machines.map((candidate) =>
          candidate.machineId === machine.machineId
            ? { ...candidate, fuelTankL: 0 }
            : candidate,
        ),
      },
    },
  };
}

/** Invokes `refuel` directly against a state. */
function refuel(state: FarmState, args: Record<string, unknown>) {
  const tool = findTool('refuel');
  if (tool === undefined) throw new Error('refuel tool is missing');
  return tool.invoke(state, args, { catalog });
}

/** Result data as a record. */
function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

/** Machine by id after an action. */
function machineOf(state: FarmState, machineId: string) {
  return state.machinery.machines.find(
    (machine) => machine.machineId === machineId,
  );
}

describe('refuel derives winter diesel from the drawn lot', () => {
  test('drawing a winter-grade lot stamps winterDiesel', () => {
    const { state, machineId } = fixture('winter');
    const result = refuel(state, { machineId, litres: 50 });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['grade']).toBe('winter');
    expect(dataOf(result)['winterDiesel']).toBe(true);
    expect(machineOf(result.state, machineId)?.winterDiesel).toBe(true);
    expect(coldStartFailureRisk(true, true)).toBe(0);
  });

  test('a caller winter label over summer stock is ignored and echoed', () => {
    const { state, machineId } = fixture('summer');
    const result = refuel(state, {
      machineId,
      litres: 50,
      grade: 'winter',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['grade']).toBe('summer');
    expect(dataOf(result)['ignoredArgs']).toEqual(['grade']);
    expect(dataOf(result)['winterDiesel']).toBe(false);
    expect(machineOf(result.state, machineId)?.winterDiesel).not.toBe(true);
  });

  test('an ungraded lot fails closed before drawing or posting', () => {
    const { state, machineId } = fixture(null);
    const result = refuel(state, { machineId, litres: 50 });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(dataOf(result)['field']).toBe('grade');
    expect(dataOf(result)['lotId']).toBe('L-001');
    expect(result.state).toBe(state);
    expect(machineOf(result.state, machineId)?.fuelTankL).toBe(0);
  });
});
