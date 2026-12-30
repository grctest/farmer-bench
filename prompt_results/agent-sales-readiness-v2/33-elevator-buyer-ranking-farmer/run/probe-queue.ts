/**
 * Fixed-seed (seed 1) dispatcher probe: queue/throughput interaction in the
 * buyer ranking vs the queue the haul/settlement path actually charges, for a
 * non-elevator buyer (direct_csa) and the shared elevator.
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/33-elevator-buyer-ranking-farmer/run/probe-queue.ts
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
  return invokeTool(session, name, args, `queue-probe-${seq}`);
}
const stateOf = (session: Session) => session.run.state as any;
const out: Record<string, unknown> = {};

const run = await createRun({
  seed: '1',
  spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
});
const session = createSession(run);
const scheduled = [
  {
    id: 'PROBE-DELIVERY-1',
    kind: 'delivery',
    productId: 'coop_contract',
    quantity: 5000,
    amountCents: 0,
    dueDay: 200,
    dueYearIndex: 0,
    createdAtDay: 200,
  },
];
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    clock: clockAtTick((200 - 1) * 4 + 2),
    scheduled: [...session.run.state.scheduled, ...(scheduled as any)],
    inventory: [
      ...session.run.state.inventory,
      {
        id: 'L-QUEUE-PROBE',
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

const rowOf = (data: any, buyerId: string) =>
  (data?.destinations ?? []).find((row: any) => row.buyerId === buyerId) ?? null;

const matrix = await call(session, 'get_elevator_matrix', {
  lotId: 'L-QUEUE-PROBE',
});
out.rankWithBookingAndNpcQueue = {
  code: matrix.code,
  npcBookedBu: (matrix.data as any)?.npcBookedBu,
  farmBookedBu: (matrix.data as any)?.farmBookedBu,
  queuedBu: (matrix.data as any)?.queuedBu,
  queueWaitHours: (matrix.data as any)?.queueWaitHours,
  queueIdleCostCents: (matrix.data as any)?.queueIdleCostCents,
  directCsa: rowOf(matrix.data, 'direct_csa'),
  spotElevator: rowOf(matrix.data, 'spot_elevator'),
  coop: rowOf(matrix.data, 'coop_contract'),
};

// Idle competitors: does the ranking change for the same farm booking?
session.run = {
  ...session.run,
  state: {
    ...stateOf(session),
    competitors: {
      ...stateOf(session).competitors,
      competitors: stateOf(session).competitors.competitors.map((c: any) => ({
        ...c,
        contractorCapacityPct: 0,
      })),
    },
  },
} as typeof session.run;
const matrixIdle = await call(session, 'get_elevator_matrix', {
  lotId: 'L-QUEUE-PROBE',
});
out.rankWithBookingIdleRivals = {
  code: matrixIdle.code,
  npcBookedBu: (matrixIdle.data as any)?.npcBookedBu,
  directCsa: rowOf(matrixIdle.data, 'direct_csa'),
  spotElevator: rowOf(matrixIdle.data, 'spot_elevator'),
  coop: rowOf(matrixIdle.data, 'coop_contract'),
};

// Restore baseline competitors (4000 NPC) and run the live haul to the top buyer.
session.run = {
  ...session.run,
  state: {
    ...stateOf(session),
    competitors: {
      ...stateOf(session).competitors,
      competitors: stateOf(session).competitors.competitors.map((c: any) =>
        c.id === 'npc-hansen'
          ? { ...c, contractorCapacityPct: 35 }
          : c.id === 'npc-orchard'
            ? { ...c, contractorCapacityPct: 20 }
            : c.id === 'npc-prairie'
              ? { ...c, contractorCapacityPct: 55 }
              : { ...c, contractorCapacityPct: 10 },
      ),
    },
  },
} as typeof session.run;

const haul = await call(session, 'haul_load', {
  field_id: 'F-001',
  lot_id: 'L-QUEUE-PROBE',
  bushels: 500,
  dest: 'coop_contract',
  machine_id: 'grain_truck_25t',
  operator_id: 'W-owner',
});
out.haulToBookedBuyer = {
  code: haul.code,
  data: haul.data,
  dest: (haul.data as any)?.dest,
  rankedBuyerId: (haul.data as any)?.rankedBuyerId,
  rankedNetRevenueCents:
    (haul.data as any)?.rankedDestinations?.find(
      (row: any) => row.buyerId === 'coop_contract',
    )?.netRevenueCents ?? null,
  queuedBu: (haul.data as any)?.queuedBu,
  queueWaitHours: (haul.data as any)?.queueWaitHours,
  queueIdleCents: (haul.data as any)?.queueIdleCents,
  freightCents: (haul.data as any)?.freightCents,
  rankedTransportCostCents:
    rowOf(matrix.data, 'coop_contract')?.transportCostCents ?? null,
  rankedQueueWaitHours:
    rowOf(matrix.data, 'coop_contract')?.queueWaitHours ?? null,
  rankedQueueIdleCostCents:
    rowOf(matrix.data, 'coop_contract')?.queueIdleCostCents ?? null,
  rankedNetRevenueBeforeQueue:
    rowOf(matrix.data, 'coop_contract')?.netRevenueCents ?? null,
  activationCode: (haul.data as any)?.activationCode,
};

console.log(JSON.stringify(out, null, 2));