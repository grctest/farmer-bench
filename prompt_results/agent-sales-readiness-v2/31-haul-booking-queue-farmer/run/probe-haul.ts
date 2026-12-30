/**
 * Fixed-seed (seed 1) dispatcher probe for the haul booking queue lens.
 * Drives the public tool surface: get_elevator_matrix, schedule_delivery,
 * haul_load, settle_elevator. Injects one harvested corn lot (5,000 bu) so the
 * loop can be exercised without waiting for harvest.
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/31-haul-booking-queue-farmer/run/probe-haul.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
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
  return invokeTool(session, name, args, `haul-probe-${seq}`);
}
const tick = (session: Session) => {
  session.run = endPhase(
    session.run,
    session.run.systems,
    session.run.expectedSystems,
    { validate: false },
  );
};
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
    clock: clockAtTick((200 - 1) * 4),
    inventory: [
      ...session.run.state.inventory,
      {
        id: 'L-HAUL-PROBE',
        productId: 'corn',
        quantity: 5000,
        unit: 'bu',
        valueCents: 2500000,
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
out.clock = stateOf(session).clock;

// 1. Orientation: elevator matrix before any booking.
const matrix = await call(session, 'get_elevator_matrix', {
  crop: 'corn',
  bushels: 5000,
});
out.matrix = {
  code: matrix.code,
  dest: (matrix.data as any)?.dest,
  rankedBuyerId: (matrix.data as any)?.rankedBuyerId,
  queueWaitHours: (matrix.data as any)?.queueWaitHours,
  queueIdleCostCents: (matrix.data as any)?.queueIdleCostCents,
  farmBookedBu: (matrix.data as any)?.farmBookedBu,
  npcBookedBu: (matrix.data as any)?.npcBookedBu,
  remainingCapacityBu: (matrix.data as any)?.remainingCapacityBu,
  receivingDestinations: (matrix.data as any)?.receivingDestinations,
  destinationRows: ((matrix.data as any)?.destinations ?? []).map((d: any) => ({
    buyerId: d.buyerId,
    netRevenueCents: d.netRevenueCents,
    transportCostCents: d.transportCostCents,
    queueWaitHours: d.queueWaitHours,
    remainingCapacityBu: d.remainingCapacityBu,
  })),
};
const matrixByLot = await call(session, 'get_elevator_matrix', {
  lotId: 'L-HAUL-PROBE',
  bushels: 1000,
});
out.matrixByLot = {
  code: matrixByLot.code,
  quantityRanked: (matrixByLot.data as any)?.quantityBu,
  dest: (matrixByLot.data as any)?.dest,
  destinations: ((matrixByLot.data as any)?.destinations ?? []).map((d: any) => d.buyerId),
};

// 1b. haul_load with no prior booking must be rejected.
const haulNoBooking = await call(session, 'haul_load', {
  fieldId: 'F-001',
  lotId: 'L-HAUL-PROBE',
  bushels: 500,
  dest: 'coop_contract',
  machineId: 'grain_truck_25t',
  operatorId: 'W-owner',
});
out.haulNoBooking = { code: haulNoBooking.code, data: haulNoBooking.data };

// 2. Daily cap: elevator shared slot is crowded by the NPC arena (4000 of 5000).
const bookElevator = await call(session, 'schedule_delivery', {
  dest: 'elevator',
  bushels: 1500,
});
out.elevatorOverNpc = { code: bookElevator.code, data: bookElevator.data };

// 3. Daily cap on coop_contract (6000/day): book 5000, then overbook.
const bookCoop = await call(session, 'schedule_delivery', {
  dest: 'coop_contract',
  bushels: 5000,
});
out.bookCoop5000 = { code: bookCoop.code, data: bookCoop.data };
const overCoop = await call(session, 'schedule_delivery', {
  dest: 'coop_contract',
  bushels: 1500,
});
out.overbookCoop = { code: overCoop.code, data: overCoop.data };

// 4. haul_load above the booking must be rejected.
const haulOver = await call(session, 'haul_load', {
  fieldId: 'F-001',
  lotId: 'L-HAUL-PROBE',
  bushels: 5100,
  dest: 'coop_contract',
  machineId: 'grain_truck_25t',
});
out.haulOverBooked = { code: haulOver.code, data: haulOver.data };

// 4b. One truck payload ceiling (25 short tons -> 892 bu at 56 lb/bu).
const haulPayload = await call(session, 'haul_load', {
  fieldId: 'F-001',
  lotId: 'L-HAUL-PROBE',
  bushels: 1000,
  dest: 'coop_contract',
  machineId: 'grain_truck_25t',
  operatorId: 'W-owner',
});
out.haulOverPayload = { code: haulPayload.code, data: haulPayload.data };

// 5. Success path: haul 5000 against the booking.
const cashBeforeHaul = stateOf(session).finance.cashCents;
const haul = await call(session, 'haul_load', {
  fieldId: 'F-001',
  lotId: 'L-HAUL-PROBE',
  bushels: 892,
  dest: 'coop_contract',
  machineId: 'grain_truck_25t',
  operatorId: 'W-owner',
});
out.haul = {
  code: haul.code,
  dest: (haul.data as any)?.dest,
  freightCents: (haul.data as any)?.freightCents,
  distanceKm: (haul.data as any)?.distanceKm,
  truckLoads: (haul.data as any)?.truckLoads,
  queuedBu: (haul.data as any)?.queuedBu,
  queueWaitHours: (haul.data as any)?.queueWaitHours,
  queueIdleCents: (haul.data as any)?.queueIdleCents,
  acceptedBu: (haul.data as any)?.acceptedBu,
  deferredBu: (haul.data as any)?.deferredBu,
  workOrderId: (haul.data as any)?.workOrderId,
  activationCode: (haul.data as any)?.activationCode,
  rankedBuyerId: (haul.data as any)?.rankedBuyerId,
  bookingDest: (haul.data as any)?.bookingDest,
};
out.cashDeltaAfterHaul = stateOf(session).finance.cashCents - cashBeforeHaul;

// 6. Advance ticks until the haul work order completes.
const receiptOf = () =>
  stateOf(session).inventory.find((l: any) => String(l.id).includes('ELEV'));
let ticks = 0;
while (ticks < 24 && receiptOf() === undefined) {
  tick(session);
  ticks += 1;
}
out.ticksToReceipt = ticks;
out.receipt = receiptOf()
  ? {
      id: receiptOf().id,
      productId: receiptOf().productId,
      quantity: receiptOf().quantity,
      storageStructureId: receiptOf().storageStructureId,
    }
  : null;
out.lotAfterHaul = stateOf(session).inventory
  .filter((l: any) => l.id === 'L-HAUL-PROBE')
  .map((l: any) => ({ id: l.id, quantity: l.quantity, storage: l.storageStructureId }));
out.workOrders = stateOf(session).workOrders.map((w: any) => ({
  id: w.id,
  operation: w.operation,
  status: w.status,
  effect: w.effectData?.kind,
}));

// 7. settle_elevator on the received lot.
const receipt = stateOf(session).inventory.find(
  (l: any) => l.id === haul.data?.workOrderId ? `L-${haul.data?.workOrderId}-ELEV` : false,
) ?? stateOf(session).inventory.find((l: any) => String(l.id).includes('ELEV'));
const cashBeforeSettle = stateOf(session).finance.cashCents;
const settle = receipt
  ? await call(session, 'settle_elevator', { lotId: receipt.id })
  : { code: 'NO_RECEIPT', data: null };
out.settle = {
  code: settle.code,
  settlementCents: (settle.data as any)?.settlementCents,
  ticketId: (settle.data as any)?.ticketId,
  queueWaitHours: (settle.data as any)?.queueWaitHours,
  deliveryMissPenaltyCents: (settle.data as any)?.deliveryMissPenaltyCents,
};
out.cashDeltaAfterSettle = stateOf(session).finance.cashCents - cashBeforeSettle;

console.log(JSON.stringify(out, null, 2));
