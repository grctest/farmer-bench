import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { advancePhase } from '../../../src/farmbench/engine/clock.ts';
import { stateHash } from '../../../src/farmbench/engine/facade.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { phaseCapacity } from '../../../src/farmbench/engine/scheduler/capacity.ts';
import {
  postWorkOrderCosts,
  runScheduler,
} from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';

const catalog = await loadCatalogBundle();

describe('M4 scripted capacity gate', () => {
  test('a tillage work order consumes capacity and posts balanced fuel costs', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );

    const proposed = createWorkOrder({
      id: 'WO-TILL-001',
      operation: 'till',
      fieldId: field.id,
      acres: field.acres,
      plan,
      priority: 1,
      createdTick: 0,
      machineId: 'chisel_plow_12ft',
      operatorId: 'W-001',
    });
    const reserved = reserveWorkOrder(proposed, 'chisel_plow_12ft', 'W-001');
    const active = activateWorkOrder(reserved, 0);
    let current = { ...state, workOrders: [active] };

    const before = stateHash(current);
    let progressed = false;
    for (let day = 0; day < 5; day += 1) {
      const capacity = phaseCapacity(current.clock, {
        crew: 1,
        machines: 1,
        trucks: 0,
      });
      const result = runScheduler(current, capacity.fieldHours);
      current = {
        ...result.state,
        clock: advancePhase(result.state.clock),
      };
      if (current.workOrders[0]?.status === 'complete') {
        progressed = true;
        current = postWorkOrderCosts(
          current,
          current.workOrders[0],
          plan.timeHours * 12,
          plan.timeHours,
        );
        break;
      }
    }

    expect(progressed).toBe(true);
    expect(current.workOrders[0]?.status).toBe('complete');
    expect(current.workOrders[0]?.progressPct).toBe(100);
    assertLedgerBalanced(current.ledger);
    expect(stateHash(current)).not.toBe(before);
  });
});
