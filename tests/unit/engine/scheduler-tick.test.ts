import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { advancePhase } from '../../../src/farmbench/engine/clock.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { createSchedulerSystem } from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';

const catalog = await loadCatalogBundle();

describe('scheduler wired into tick', () => {
  test('advances a work order and posts costs on completion', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0]!;
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const proposed = createWorkOrder({
      id: 'WO-TILL-002',
      operation: 'till',
      fieldId: field.id,
      acres: field.acres,
      plan,
      priority: 1,
      createdTick: 0,
      machineId: 'chisel_plow_12ft',
      operatorId: 'W-001',
    });
    const active = activateWorkOrder(
      reserveWorkOrder(proposed, 'chisel_plow_12ft', 'W-001'),
      0,
    );
    const seeded = { ...state, workOrders: [active] };
    const scheduler = createSchedulerSystem({
      resources: { crew: 1, machines: 1, trucks: 0 },
    });

    let current = seeded;
    let completed = false;
    for (let i = 0; i < 20; i += 1) {
      current = runTick(current, [scheduler]);
      if (current.workOrders[0]?.status === 'complete') {
        completed = true;
        break;
      }
    }
    expect(completed).toBe(true);
    assertLedgerBalanced(current.ledger);
    expect(current.notices.some((n) => n.code === 'WORK_ORDER_COMPLETE')).toBe(
      true,
    );
  });
});
