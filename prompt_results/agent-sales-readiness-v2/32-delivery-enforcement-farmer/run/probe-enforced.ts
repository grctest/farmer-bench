/**
 * Fixed-seed (seed 1) dispatcher probe: delivery-enforced spot sale loop.
 * Run-level seam: state.elevator = { tickets: 0 } (delivery infrastructure).
 * Flow: sell_spot (rejected) -> schedule_delivery + haul_load -> tick ->
 *       settle_elevator / sell_spot on the received lot.
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/32-delivery-enforcement-farmer/run/probe-enforced.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { deliveryEnforcementEnabled } from '../../../../src/farmbench/engine/market-system.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(session: Session, name: string, args: unknown) {
  (session as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `enforced-probe-${seq}`);
}
const stateOf = (session: Session) => session.run.state as any;
const setClock = (session: Session, day: number, phaseOffset: number) => {
  session.run = {
    ...session.run,
    state: { ...session.run.state, clock: clockAtTick((day - 1) * 4 + phaseOffset) },
  } as typeof session.run;
};
const tick = (session: Session) => {
  session.run = endPhase(
    session.run,
    session.run.systems,
    session.run.expectedSystems,
    { validate: false },
  );
};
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
        id: 'L-ENF-PROBE',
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

const st0 = stateOf(session);
out.run = {
  configId: st0.configId,
  hasElevatorSeam: st0.elevator !== undefined,
  deliveryEnforcementEnabled: deliveryEnforcementEnabled(st0),
  clock: st0.clock,
};

// 1. Enforced sell before any booking/haul.
const cashBefore = st0.finance.cashCents;
const r1 = await call(session, 'sell_spot', {
  lotId: 'L-ENF-PROBE',
  crop: 'corn',
  quantity: 100,
});
out.sellBeforeBooking = {
  code: r1.code,
  data: r1.data,
  cashDelta: stateOf(session).finance.cashCents - cashBefore,
  lotQty: stateOf(session).inventory.find((l: any) => l.id === 'L-ENF-PROBE')
    ?.quantity,
};

// 2. Booking alone is not deliverable — schedule_delivery then sell still refuses.
setClock(session, 201, 0); // morning
const rBook = await call(session, 'schedule_delivery', {
  dest: 'elevator',
  bushels: 100,
});
out.booking = { code: rBook.code, data: rBook.data };
setClock(session, 201, 2); // evening
const rSellAfterBooking = await call(session, 'sell_spot', {
  lotId: 'L-ENF-PROBE',
  crop: 'corn',
  quantity: 100,
});
out.sellAfterBookingNoHaul = {
  code: rSellAfterBooking.code,
  data: rSellAfterBooking.data,
};

// 3. haul_load moves the lot (needs the same-day booking).
setClock(session, 201, 0); // morning
const rHaul = await call(session, 'haul_load', {
  fieldId: 'F-001',
  lotId: 'L-ENF-PROBE',
  bushels: 100,
  dest: 'elevator',
  machineId: 'grain_truck_25t',
  operatorId: 'W-owner',
});
out.haul = {
  code: rHaul.code,
  workOrderId: (rHaul.data as any)?.workOrderId,
  activationCode: (rHaul.data as any)?.activationCode,
  freightCents: (rHaul.data as any)?.freightCents,
  deliveryEnforcementEnabled: (rHaul.data as any)?.deliveryEnforcementEnabled,
  acceptedBu: (rHaul.data as any)?.acceptedBu,
  deferredBu: (rHaul.data as any)?.deferredBu,
};

// 4. Advance ticks until the haul work order deposits a receipt lot at the elevator.
const receiptOf = () =>
  stateOf(session).inventory.find((l: any) => String(l.id).includes('ELEV'));
let ticks = 0;
while (ticks < 48 && receiptOf() === undefined) {
  tick(session);
  ticks += 1;
}
out.ticksToReceipt = ticks;
const receipt = receiptOf();
out.receipt = receipt
  ? {
      id: receipt.id,
      productId: receipt.productId,
      quantity: receipt.quantity,
      storageStructureId: receipt.storageStructureId,
    }
  : null;
out.lotAfterHaul = stateOf(session).inventory
  .filter((l: any) => l.id === 'L-ENF-PROBE')
  .map((l: any) => ({ id: l.id, quantity: l.quantity, storage: l.storageStructureId }));

// 5. Enforced sell on the delivered (elevator-stored) lot settles cash.
if (receipt !== undefined) {
  if (stateOf(session).clock.phase !== 'evening') setClock(session, stateOf(session).clock.day, 2);
  const cashBeforeSell = stateOf(session).finance.cashCents;
  const sold = await call(session, 'sell_spot', {
    lotId: receipt.id,
    crop: 'corn',
    quantity: 50,
  });
  out.sellAfterDelivery = {
    code: sold.code,
    deliveryEnforcementEnabled: (sold.data as any)?.deliveryEnforcementEnabled,
    buyer: (sold.data as any)?.buyer ?? null,
    buyerStanding: (sold.data as any)?.buyerStanding ?? null,
    deliveredLotId: (sold.data as any)?.deliveredLotId ?? null,
    netRevenueCents: (sold.data as any)?.netRevenueCents ?? null,
    cashDelta: stateOf(session).finance.cashCents - cashBeforeSell,
  };
  // 6. settle_elevator is the delivered-ticket settlement path.
  if (stateOf(session).clock.phase !== 'evening') setClock(session, stateOf(session).clock.day, 2);
  const cashBeforeSettle = stateOf(session).finance.cashCents;
  const settle = await call(session, 'settle_elevator', {
    lotId: receipt.id,
    bushels: 25,
    dest: 'elevator',
  });
  out.settleElevator = {
    code: settle.code,
    settlementCents: (settle.data as any)?.settlementCents,
    ticketId: (settle.data as any)?.ticketId,
    cashDelta: stateOf(session).finance.cashCents - cashBeforeSettle,
  };
}

// 7. scheduleHaul:true path creates a booking + work order without cash.
if (stateOf(session).inventory.some((l: any) => l.id === 'L-ENF-PROBE')) {
  if (stateOf(session).clock.phase !== 'evening') setClock(session, stateOf(session).clock.day, 2);
  const cashBeforeSched = stateOf(session).finance.cashCents;
  const rs = await call(session, 'sell_spot', {
    lotId: 'L-ENF-PROBE',
    crop: 'corn',
    quantity: 50,
    scheduleHaul: true,
  });
  out.sellWithScheduleHaul = {
    code: rs.code,
    workOrderId: (rs.data as any)?.id ?? (rs.data as any)?.workOrderId ?? null,
    bookingId: (rs.data as any)?.bookingId ?? null,
    cashDelta: stateOf(session).finance.cashCents - cashBeforeSched,
  };
}

// 8. Caller price rejection: priceCents (rejected) vs priceCentsPerBu (ignored).
const rPriceKnown = await call(session, 'sell_spot', {
  lotId: 'L-ENF-PROBE',
  crop: 'corn',
  quantity: 10,
  priceCents: 99999,
});
out.callerPriceInList = { code: rPriceKnown.code, data: rPriceKnown.data };
const rPricePerBu = await call(session, 'sell_spot', {
  lotId: 'L-ENF-PROBE',
  crop: 'corn',
  quantity: 10,
  priceCentsPerBu: 99999,
});
out.callerPricePerBu = {
  code: rPricePerBu.code,
  effectivePriceCentsPerUnit: (rPricePerBu.data as any)
    ?.effectivePriceCentsPerUnit ?? null,
  ignoredArgs: (rPricePerBu.data as any)?.ignoredArgs ?? null,
};

console.log(JSON.stringify(out, null, 2));
