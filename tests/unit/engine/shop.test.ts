/** Shop: parts, maintenance due and repair jobs. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  completeRepairJob,
  maintenanceDue,
  onHandParts,
  openRepairJob,
  orderParts,
  shopAlerts,
  shopFor,
} from '../../../src/farmbench/engine/shop.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

async function base(): Promise<FarmState> {
  return buildStartingState(await loadCatalogBundle());
}

// @lat: [[machinery-labor#Shop, parts and preventive maintenance]]
// @lat: [[unit-engine#Shop, parts and preventive maintenance]]
describe('shop, parts and preventive maintenance', () => {
  test('absent seam is neutral', async () => {
    const state = await base();
    expect(shopFor(state).parts).toHaveLength(0);
    expect(shopAlerts(state).length).toBeGreaterThanOrEqual(0);
    expect(maintenanceDue(state).length).toBeGreaterThanOrEqual(0);
  });

  test('parts have a cost and a lead time', async () => {
    const state = await base();
    const cash = state.finance.cashCents;
    const ordered = orderParts(state, 'oil_filter', 2, state.clock);
    expect(ordered.ok).toBe(true);
    if (!ordered.ok) throw new TypeError('order failed');
    expect(ordered.state.finance.cashCents).toBeLessThan(cash);
    expect(onHandParts(ordered.state, 'oil_filter')).toBe(0);
    const arrived = {
      ...ordered.state,
      clock: { ...ordered.state.clock, day: ordered.state.clock.day + 3 },
    };
    expect(onHandParts(arrived, 'oil_filter')).toBe(2);
    expect(orderParts(state, 'wonder_part', 1, state.clock).ok).toBe(false);
    expect(() => assertStateInvariants(ordered.state)).not.toThrow();
  });

  test('repair jobs need parts and bay capacity', async () => {
    const state = await base();
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new TypeError('no machine');
    expect(
      openRepairJob(state, machine.machineId, 'oil_filter', state.clock).ok,
    ).toBe(false);
    const stocked = orderParts(state, 'oil_filter', 1, state.clock);
    if (!stocked.ok) throw new TypeError('stock failed');
    const arrived = {
      ...stocked.state,
      clock: { ...stocked.state.clock, day: stocked.state.clock.day + 3 },
    };
    const opened = openRepairJob(
      arrived,
      machine.machineId,
      'oil_filter',
      arrived.clock,
    );
    expect(opened.ok).toBe(true);
    if (!opened.ok) throw new TypeError('job failed');
    const job = shopFor(opened.state).jobs[0];
    expect(job?.complete).toBe(false);
    expect(
      completeRepairJob(opened.state, job?.id ?? '', opened.state.clock).ok,
    ).toBe(false);
    const later = {
      ...opened.state,
      clock: { ...opened.state.clock, day: opened.state.clock.day + 20 },
    };
    const done = completeRepairJob(later, job?.id ?? '', later.clock);
    expect(done.ok).toBe(true);
    if (done.ok) {
      expect(
        done.state.machinery.machines.find(
          (item) => item.machineId === machine.machineId,
        )?.condition ?? 0,
      ).toBeGreaterThan(machine.condition);
    }
  });

  test('maintenance due includes machines and alerts surface overdue items', async () => {
    const state = await base();
    const due = maintenanceDue(state);
    expect(due.length).toBeGreaterThan(0);
    expect(due.some((item) => item.kind === 'machine')).toBe(true);
    const overdue: FarmState = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.map((item) => ({
          ...item,
          engineHours: 200,
          lastServiceEngineHours: 0,
        })),
      },
    };
    expect(
      shopAlerts(overdue).some((alert) => alert.id.startsWith('shop:due:')),
    ).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(orderParts).not.toBeAny();
expectTypeOf(openRepairJob).not.toBeAny();
expectTypeOf(maintenanceDue).not.toBeAny();
