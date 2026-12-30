/**
 * Fixed-seed (seed 1) dispatcher probe: sell_spot DELIVERY_DEFERRED branch.
 * An elevator-stored lot sells more bushels in a single ticket than the
 * 5,000 bu/day unloading throughput (500 bu/h × 10 h).
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/32-delivery-enforcement-farmer/run/probe-deferred.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(session: Session, name: string, args: unknown) {
  (session as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `deferred-probe-${seq}`);
}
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
        id: 'L-DEFER-PROBE',
        productId: 'corn',
        quantity: 7000,
        unit: 'bu',
        valueCents: 3500000,
        grade: 'US No. 1',
        moisturePct: 14,
        storageStructureId: 'elevator',
      } as any,
    ],
  },
} as typeof session.run;

const cashBefore = stateOf(session).finance.cashCents;
const sold = await call(session, 'sell_spot', {
  lotId: 'L-DEFER-PROBE',
  crop: 'corn',
  quantity: 6000,
});
out.deferredSell = {
  code: sold.code,
  data: sold.data,
  cashDelta: stateOf(session).finance.cashCents - cashBefore,
  lotQtyAfter: stateOf(session).inventory.find(
    (l: any) => l.id === 'L-DEFER-PROBE',
  )?.quantity,
};
console.log(JSON.stringify(out, null, 2));
