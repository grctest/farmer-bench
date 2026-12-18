/**
 * Fixed-seed probe: place_limit_order allocates its scheduled id from the
 * current array length, so after one resting order is removed a later order can
 * reuse a live id. The invariant hub rejects duplicate scheduled ids.
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/seasonal-price-path-farmer/probes/probe-limit-order-id.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { assertStateInvariants } from '../../../../src/farmbench/engine/state/invariants.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
// State after one limit order filled while SCHED-2 is still resting.
const seeded = {
  ...run,
  state: {
    ...run.state,
    scheduled: [
      {
        id: 'SCHED-2',
        dueDay: 30,
        kind: 'limit_order',
        amountCents: 500,
        productId: 'corn',
      },
    ],
  },
};
const session = createSession(seeded);
const placed = await invokeTool(session, 'place_limit_order', {
  crop: 'corn',
  quantity: 100,
  priceCents: 500,
  expiresDay: 20,
});
let invariant: string | null = null;
try {
  assertStateInvariants(session.run.state);
} catch (error) {
  invariant = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
}
console.log(
  JSON.stringify(
    {
      seed: '1',
      preexistingScheduledIds: ['SCHED-2'],
      placedOrderId: placed.data?.id ?? null,
      placedCode: placed.code,
      placedReason: placed.data?.reason ?? null,
      placedMessage: placed.data?.message ?? null,
      scheduledIdsAfter: session.run.state.scheduled.map((item) => item.id),
      invariantVerdict: invariant ?? 'pass (dispatcher rejected the duplicate before commit)',
    },
    null,
    2,
  ),
);
