/**
 * Fixed-seed (seed 1) dispatcher probe: does competitor occupancy change the
 * buyer ranking, queue or quoted price?
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/33-elevator-buyer-ranking-farmer/run/probe-competitor.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { advanceCompetitorArenaState } from '../../../../src/farmbench/engine/competitor-arena.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(session: Session, name: string, args: unknown) {
  (session as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `competitor-probe-${seq}`);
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
    clock: clockAtTick((200 - 1) * 4 + 2),
    inventory: [
      ...session.run.state.inventory,
      {
        id: 'L-COMP-PROBE',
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

const summarize = (data: any) => ({
  dest: data?.dest,
  rankedBuyerId: data?.rankedBuyerId,
  npcBookedBu: data?.npcBookedBu,
  queuedBu: data?.queuedBu,
  queueWaitHours: data?.queueWaitHours,
  queueIdleCostCents: data?.queueIdleCostCents,
  destinations: (data?.destinations ?? []).map((row: any) => ({
    buyerId: row.buyerId,
    netRevenueCents: row.netRevenueCents,
    premiumCentsPerBu: row.premiumCentsPerBu,
    basisCentsPerBu: row.basisCentsPerBu,
    transportCostCents: row.transportCostCents,
    queueWaitHours: row.queueWaitHours,
    queueIdleCostCents: row.queueIdleCostCents,
    remainingCapacityBu: row.remainingCapacityBu,
  })),
});

const baseline = await call(session, 'get_elevator_matrix', {
  lotId: 'L-COMP-PROBE',
});
out.baseline = { code: baseline.code, ...summarize(baseline.data) };

const compBefore = await call(session, 'get_competitors', {});
out.competitorsBefore = {
  code: compBefore.code,
  data: compBefore.data,
};

// Advance the competitor system one full day: does occupancy move?
const advanced = advanceCompetitorArenaState(
  stateOf(session),
  session.run.catalog.competitors,
  clockAtTick((201 - 1) * 4),
);
session.run = { ...session.run, state: advanced } as typeof session.run;
const afterAdvance = await call(session, 'get_elevator_matrix', {
  lotId: 'L-COMP-PROBE',
});
out.afterCompetitorDayAdvance = {
  code: afterAdvance.code,
  ...summarize(afterAdvance.data),
};

// Simulate a rival filling the shared capacity: set every competitor to 100%.
session.run = {
  ...session.run,
  state: {
    ...stateOf(session),
    competitors: {
      ...stateOf(session).competitors,
      competitors: stateOf(session).competitors.competitors.map((c: any) => ({
        ...c,
        contractorCapacityPct: 100,
      })),
    },
  },
} as typeof session.run;
const full = await call(session, 'get_elevator_matrix', {
  lotId: 'L-COMP-PROBE',
});
out.rivalsAtFullCapacity = { code: full.code, ...summarize(full.data) };

// Idle rivals: zero occupancy.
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
const idle = await call(session, 'get_elevator_matrix', {
  lotId: 'L-COMP-PROBE',
});
out.rivalsIdle = { code: idle.code, ...summarize(idle.data) };

console.log(JSON.stringify(out, null, 2));