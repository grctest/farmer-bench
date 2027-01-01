/**
 * Fresh probe (2026-12-31) for the fixed elevator buyer-ranking path:
 *  - ranked buyer premium reaches cash above a low harvest book value;
 *  - competitor occupancy varies by calendar day;
 *  - caller pricing keys return CALLER_PRICING_IGNORED on every rail.
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/33-elevator-buyer-ranking-farmer/run/probe-regression-fixed.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import {
  competitorElevatorQueueUnitsForDay,
  createCompetitorArenaState,
} from '../../../../src/farmbench/engine/competitor-arena.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(session: Session, name: string, args: unknown) {
  (session as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `regression-fixed-probe-${seq}`);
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
    clock: clockAtTick((201 - 1) * 4),
    inventory: [
      ...session.run.state.inventory,
      {
        id: 'L-FIXED-PROBE',
        productId: 'corn',
        quantity: 500,
        unit: 'bu',
        valueCents: 100000,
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

const matrix = await call(session, 'get_elevator_matrix', {
  lotId: 'L-FIXED-PROBE',
});
const top = (matrix.data as any)?.destinations?.[0] ?? null;
out.matrix = {
  code: matrix.code,
  dest: (matrix.data as any)?.dest,
  rankedBuyerId: (matrix.data as any)?.rankedBuyerId,
  topOffer: top,
  excludedDestinations: (matrix.data as any)?.excludedDestinations,
};

out.matrixBasisRejected = await call(session, 'get_elevator_matrix', {
  lotId: 'L-FIXED-PROBE',
  basisCentsPerBu: 999,
});

const booking = await call(session, 'schedule_delivery', {
  dest: top?.buyerId ?? 'coop_contract',
  bushels: 500,
  deliveryDay: 201,
});
out.booking = { code: booking.code, data: booking.data };

const haul = await call(session, 'haul_load', {
  fieldId: 'F-001',
  lotId: 'L-FIXED-PROBE',
  bushels: 500,
  dest: top?.buyerId ?? 'coop_contract',
  machineId: 'grain_truck_25t',
  operatorId: 'W-owner',
});
out.haul = {
  code: haul.code,
  dest: (haul.data as any)?.dest,
  freightCents: (haul.data as any)?.freightCents,
  queueWaitHours: (haul.data as any)?.queueWaitHours,
  queueIdleCents: (haul.data as any)?.queueIdleCents,
};

const receiptOf = () =>
  stateOf(session).inventory.find((l: any) => String(l.id).includes('ELEV'));
let ticks = 0;
while (ticks < 24 && receiptOf() === undefined) {
  session.run = endPhase(
    session.run,
    session.run.systems,
    session.run.expectedSystems,
    { validate: false },
  );
  ticks += 1;
}
const receipt = receiptOf();
out.ticksToReceipt = ticks;
out.receipt = receipt
  ? { id: receipt.id, quantity: receipt.quantity, buyerId: receipt.buyerId ?? null }
  : null;

if (receipt !== undefined) {
  session.run = {
    ...session.run,
    state: { ...stateOf(session), clock: clockAtTick((stateOf(session).clock.day - 1) * 4 + 2) },
  } as typeof session.run;
  const cashBefore = stateOf(session).finance.cashCents;
  const settled = await call(session, 'settle_elevator', {
    lotId: receipt.id,
  });
  out.settle = {
    code: settled.code,
    dest: (settled.data as any)?.dest,
    buyerId: (settled.data as any)?.buyerId,
    premiumCentsPerBu: (settled.data as any)?.premiumCentsPerBu,
    basisCentsPerBu: (settled.data as any)?.basisCentsPerBu,
    realizedPriceCentsPerBu: (settled.data as any)?.realizedPriceCentsPerBu,
    priceCentsPerUnit: (settled.data as any)?.priceCentsPerUnit,
    settlementCents: (settled.data as any)?.settlementCents,
    bookValueCents: 100000,
    cashDeltaCents: stateOf(session).finance.cashCents - cashBefore,
  };
}

const catalog = await loadCatalogBundle();
const arena = createCompetitorArenaState(catalog.competitors ?? [], '1');
out.competitorOccupancyByDay = Array.from({ length: 14 }, (_unused, day) => ({
  absoluteDay: day,
  npcBookedBu: competitorElevatorQueueUnitsForDay(arena.competitors, day),
}));

console.log(JSON.stringify(out, null, 2));
