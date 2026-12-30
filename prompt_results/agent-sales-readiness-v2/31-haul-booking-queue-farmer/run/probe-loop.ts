/**
 * Fixed-seed (seed 1) dispatcher probe: full booking -> multi-load haul ->
 * settlement loop on a 5,000 bu daily slot. Injects one harvested corn lot.
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/31-haul-booking-queue-farmer/run/probe-loop.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(session: Session, name: string, args: unknown) {
  (session as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `loop-${seq}`);
}
const tick = (session: Session) => {
  session.run = endPhase(session.run, session.run.systems, session.run.expectedSystems, { validate: false });
};
const stateOf = (session: Session) => session.run.state as any;

const run = await createRun({ seed: '1', spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false } });
const session = createSession(run);
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    clock: clockAtTick((200 - 1) * 4),
    inventory: [
      ...session.run.state.inventory,
      {
        id: 'L-LOOP-PROBE',
        productId: 'corn',
        quantity: 5000,
        unit: 'bu',
        valueCents: 2300000,
        grade: 'US No. 1',
        moisturePct: 15,
        storageStructureId: 'grain_bin_hopper',
      } as any,
    ],
    structures: session.run.state.structures.map((st: any) =>
      st.id === 'grain_bin_hopper' ? { ...st, capacity: 20000 } : st,
    ),
  },
} as typeof session.run;

const out: Record<string, unknown> = { steps: [] as unknown[] };
const log = (entry: unknown) => (out.steps as unknown[]).push(entry);

const book = await call(session, 'schedule_delivery', { dest: 'coop_contract', bushels: 5000 });
log({ step: 'book', code: book.code, data: book.data });

const receipts: string[] = [];
let bookingRemaining = 5000;
let iteration = 0;
while (bookingRemaining > 1e-9 && iteration < 8) {
  iteration += 1;
  const bushels = Math.min(892, bookingRemaining);
  const cashBefore = stateOf(session).finance.cashCents;
  let haul: any = { code: 'NOT_RUN', data: null };
  let attempts = 0;
  while (attempts < 12) {
    attempts += 1;
    haul = await call(session, 'haul_load', {
      fieldId: 'F-001',
      lotId: 'L-LOOP-PROBE',
      bushels,
      dest: 'coop_contract',
      machineId: 'grain_truck_25t',
      operatorId: 'W-owner',
    });
    if (haul.code !== 'SMOKE_RESTRICTED') break;
    tick(session);
  }
  log({
    step: `haul${iteration}`,
    code: haul.code,
    bushels,
    workOrderId: (haul.data as any)?.workOrderId,
    freightCents: (haul.data as any)?.freightCents,
    queueWaitHours: (haul.data as any)?.queueWaitHours,
    queueIdleCents: (haul.data as any)?.queueIdleCents,
    acceptedBu: (haul.data as any)?.acceptedBu,
    deferredBu: (haul.data as any)?.deferredBu,
    cashDelta: stateOf(session).finance.cashCents - cashBefore,
  });
  if (haul.code !== 'OK') break;
  bookingRemaining -= bushels;
  const woId = (haul.data as any)?.workOrderId;
  let t = 0;
  while (t < 12 && !stateOf(session).inventory.some((l: any) => l.id === `L-${woId}-ELEV`)) {
    tick(session);
    t += 1;
  }
  const receipt = stateOf(session).inventory.find((l: any) => l.id === `L-${woId}-ELEV`);
  if (receipt) receipts.push(receipt.id);
  log({ step: `receipt${iteration}`, ticks: t, receipt: receipt ? { id: receipt.id, qty: receipt.quantity } : null });
}
out.remainingBooking = stateOf(session).scheduled.filter((x: any) => x.kind === 'delivery');

// Settle each receipt in order.
out.settlements = [];
for (const receiptId of receipts) {
  const before = stateOf(session).finance.cashCents;
  const res = await call(session, 'settle_elevator', { lotId: receiptId });
  log({
    step: `settle:${receiptId}`,
    code: res.code,
    settlementCents: (res.data as any)?.settlementCents,
    queueWaitHours: (res.data as any)?.queueWaitHours,
    deferredBu: (res.data as any)?.deferredBu,
    queuedBu: (res.data as any)?.queuedBu,
    cashDelta: stateOf(session).finance.cashCents - before,
    reconciles: stateOf(session).finance.cashCents - before === (res.data as any)?.settlementCents,
  });
}
out.elevatorSettlements = (stateOf(session).elevator?.settlements ?? []).length;
out.finalCash = stateOf(session).finance.cashCents;
console.log(JSON.stringify(out, null, 2));
