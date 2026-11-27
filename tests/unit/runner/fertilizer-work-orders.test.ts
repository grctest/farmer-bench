/** Fertilizer work orders. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-runner#Runner unit tests#fertilizer work orders]]
describe('fertilizer work orders', () => {
  test('require inventory and reserve it across field-work tools', async () => {
    const run = await createRun({ seed: 'fertilizer-order-reservation-test' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, day: 365, phase: 'evening' },
        livestock: [],
      },
    };

    const ordered = await invokeTool(session, 'order_input', {
      product: 'fertilizer-n',
      quantity: 500,
    });
    expect(ordered.code).toBe('PARTIAL_FILL');
    expect(ordered.data).toMatchObject({
      requestedQuantity: 500,
      fulfilledQuantity: 450,
      quantity: 450,
    });
    expect((await invokeTool(session, 'advance_one_day')).code).toBe('OK');

    const proposed = await invokeTool(session, 'fertilise_field', {
      field_id: 'F-001',
      product_id: 'fertilizer-n',
      rate_lb_ac: 10,
    });
    expect(['OK', 'QUEUED']).toContain(proposed.code);
    expect(session.run.state.workOrders[0]?.effectData).toEqual({
      kind: 'fertilize_soil',
      productId: 'fertilizer-n',
      rateLbPerAcre: 10,
    });

    const overReserved = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'fertilize',
      rate_lb_ac: 3,
      product_id: 'fertilizer-n',
    });
    expect(overReserved.code).toBe('INSUFFICIENT_INVENTORY');
    expect(session.run.state.workOrders).toHaveLength(1);
    assertLedgerBalanced(session.run.state.ledger);
    const fertilizerOrder = session.run.state.workOrders[0];
    if (fertilizerOrder === undefined)
      throw new Error('missing fertilizer order');
    expect(() =>
      assertStateInvariants({
        ...session.run.state,
        workOrders: [
          ...session.run.state.workOrders,
          {
            ...fertilizerOrder,
            id: 'WO-OVER-RESERVED',
            status: 'queued',
            machineId: null,
            operatorId: null,
            pausedReason: 'phase_capacity',
          },
        ],
      }),
    ).toThrow(/reserve more fertilizer-n than available inventory/);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(assertLedgerBalanced).not.toBeAny();
expectTypeOf(assertStateInvariants).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
