/**
 * Fixed-seed (seed 1) dispatcher probe: full haul -> settle loop to the
 * top-ranked buyer, verifying the realized buyer, price, cash and NAV.
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/33-elevator-buyer-ranking-farmer/run/probe-settle.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { navFor } from '../../../../src/farmbench/engine/state/nav.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(session: Session, name: string, args: unknown) {
  (session as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `settle-probe-${seq}`);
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
    clock: clockAtTick((200 - 1) * 4 + 2),
    inventory: [
      ...session.run.state.inventory,
      {
        id: 'L-SETTLE-PROBE',
        productId: 'corn',
        quantity: 500,
        unit: 'bu',
        valueCents: 250000,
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

// Add a low-book-value elevator lot to isolate the payout cap.
session.run = {
  ...session.run,
  state: {
    ...stateOf(session),
    inventory: [
      ...stateOf(session).inventory,
      {
        id: 'L-SETTLE-LOWBOOK',
        productId: 'corn',
        quantity: 500,
        unit: 'bu',
        valueCents: 100000,
        grade: 'US No. 1',
        moisturePct: 14,
        storageStructureId: 'elevator',
      } as any,
    ],
  },
} as typeof session.run;

const matrix = await call(session, 'get_elevator_matrix', {
  lotId: 'L-SETTLE-PROBE',
});
const top = (matrix.data as any)?.destinations?.[0] ?? null;
out.rank = {
  code: matrix.code,
  dest: (matrix.data as any)?.dest,
  rankedBuyerId: (matrix.data as any)?.rankedBuyerId,
  topOffer: top,
  npcBookedBu: (matrix.data as any)?.npcBookedBu,
  farmBookedBu: (matrix.data as any)?.farmBookedBu,
};

// Day 201 afternoon (direct_csa's receiving slot).
setClock(session, 201, 1);
const booking = await call(session, 'schedule_delivery', {
  dest: top?.buyerId ?? 'direct_csa',
  bushels: 500,
  deliveryDay: 201,
});
out.booking = { code: booking.code, data: booking.data };

const haul = await call(session, 'haul_load', {
  field_id: 'F-001',
  lot_id: 'L-SETTLE-PROBE',
  bushels: 500,
  dest: top?.buyerId ?? 'direct_csa',
  machine_id: 'grain_truck_25t',
  operator_id: 'W-owner',
});
out.haul = {
  code: haul.code,
  dest: (haul.data as any)?.dest,
  workOrderId: (haul.data as any)?.workOrderId,
  activationCode: (haul.data as any)?.activationCode,
  freightCents: (haul.data as any)?.freightCents,
  queueWaitHours: (haul.data as any)?.queueWaitHours,
  queueIdleCents: (haul.data as any)?.queueIdleCents,
  data: haul.data,
};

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
      buyerId: receipt.buyerId ?? null,
      moisturePct: receipt.moisturePct,
    }
  : null;

if (receipt !== undefined) {
  setClock(session, stateOf(session).clock.day, 2); // evening
  const standingBefore = await call(session, 'get_market_standing', {});
  const cashBefore = stateOf(session).finance.cashCents;
  const navBefore = navFor(stateOf(session), 'holding').cents;
  const settle = await call(session, 'settle_elevator', {
    lotId: receipt.id,
  });
  const standingAfter = await call(session, 'get_market_standing', {});
  out.standingBefore = (standingBefore.data as any)?.counterpartyStanding;
  out.standingAfter = (standingAfter.data as any)?.counterpartyStanding;
  out.settle = {
    code: settle.code,
    data: settle.data,
    cashBeforeCents: cashBefore,
    cashAfterCents: stateOf(session).finance.cashCents,
    cashDeltaCents: stateOf(session).finance.cashCents - cashBefore,
    navBeforeCents: navBefore,
    navAfterCents: navFor(stateOf(session), 'holding').cents,
    navDeltaCents:
      navFor(stateOf(session), 'holding').cents - navBefore,
    receiptStillPresent: stateOf(session).inventory.some(
      (l: any) => l.id === receipt.id,
    ),
    settlementsCount: stateOf(session).elevator?.settlements?.length ?? 0,
    settledRow:
      stateOf(session).elevator?.settlements?.slice(-1)?.[0] ?? null,
  };

  // Second settlement: same crop/buyer but a lower book value, to isolate the
  // book-value cap inside settledLotPriceCents.
  const cashBefore2 = stateOf(session).finance.cashCents;
  const settleLow = await call(session, 'settle_elevator', {
    lotId: 'L-SETTLE-LOWBOOK',
    dest: 'direct_csa',
  });
  out.settleLowBook = {
    code: settleLow.code,
    data: settleLow.data,
    cashDeltaCents: stateOf(session).finance.cashCents - cashBefore2,
  };
}

console.log(JSON.stringify(out, null, 2));