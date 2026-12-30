/**
 * Fixed-seed (seed 1) dispatcher probe: sell_spot scheduleHaul:true path.
 * Run-level seam: state.elevator = { tickets: 0 }.
 * At evening day 200 the path books the slot and returns DELIVERY_SCHEDULED
 * with a proposed haul work order; no cash moves at the offer.
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/32-delivery-enforcement-farmer/run/probe-schedulehaul.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';

type Session = ReturnType<typeof createSession>;
const stateOf = (session: Session) => session.run.state as any;
const out: Record<string, unknown> = {};

const run = await createRun({
  seed: '1',
  spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
});
const session = createSession(run);
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    elevator: { tickets: 0 },
    clock: clockAtTick((200 - 1) * 4 + 2), // evening day 200
    inventory: [
      ...session.run.state.inventory,
      {
        id: 'L-SCHED-PROBE',
        productId: 'corn',
        quantity: 1000,
        unit: 'bu',
        valueCents: 500000,
        grade: 'US No. 1',
        moisturePct: 14,
        storageStructureId: 'grain_bin_hopper',
      } as any,
    ],
    structures: session.run.state.structures.map((st: any) =>
      st.id === 'grain_bin_hopper' ? { ...st, capacity: 20000 } : st,
    ),
  },
} as typeof session.run;

const cashBefore = stateOf(session).finance.cashCents;
const sold = await invokeTool(
  session,
  'sell_spot',
  { lotId: 'L-SCHED-PROBE', crop: 'corn', quantity: 100, scheduleHaul: true },
  'schedulehaul-1',
);
out.sched = {
  code: sold.code,
  workOrderId: (sold.data as any)?.id ?? null,
  operation: (sold.data as any)?.operation ?? null,
  destination: (sold.data as any)?.destination ?? null,
  bookingId: (sold.data as any)?.bookingId ?? null,
  deliveryDay: (sold.data as any)?.deliveryDay ?? null,
  cashDelta: stateOf(session).finance.cashCents - cashBefore,
  scheduledItems: stateOf(session).scheduled.map((s: any) => ({
    id: s.id,
    kind: s.kind,
    productId: s.productId,
    quantity: s.quantity,
    dueDay: s.dueDay,
  })),
};
console.log(JSON.stringify(out, null, 2));
