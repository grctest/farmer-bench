/**
 * Fixed-seed (seed 1) dispatcher probe: buyer ranking matrix, headline vs net
 * revenue ordering, basis/premium, freight, queue and remaining capacity.
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/33-elevator-buyer-ranking-farmer/run/probe-matrix.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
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
  return invokeTool(session, name, args, `matrix-probe-${seq}`);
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
    clock: clockAtTick((200 - 1) * 4 + 2), // evening day 200
    inventory: [
      ...session.run.state.inventory,
      {
        id: 'L-RANK-PROBE',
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
  seed: '1',
  configId: st0.configId,
  clock: st0.clock,
  competitorCount: st0.competitors?.competitors?.length ?? 0,
  competitorShares: (st0.competitors?.competitors ?? []).map((c: any) => ({
    id: c.id,
    contractorCapacityPct: c.contractorCapacityPct,
  })),
};

const matrix = await call(session, 'get_elevator_matrix', {
  lotId: 'L-RANK-PROBE',
});
out.matrix = { code: matrix.code, data: matrix.data };

const d = (matrix.data as any) ?? {};
const destinations = (d.destinations ?? []) as Array<Record<string, unknown>>;
out.ordering = {
  rankedBuyerId: d.rankedBuyerId,
  dest: d.dest,
  marketQuoteCentsPerBu: d.marketQuoteCentsPerBu,
  destinations: destinations.map((row) => ({
    buyerId: row.buyerId,
    netRevenueCents: row.netRevenueCents,
    premiumCentsPerBu: row.premiumCentsPerBu,
    basisCentsPerBu: row.basisCentsPerBu,
    transportCostCents: row.transportCostCents,
    queueWaitHours: row.queueWaitHours,
    queueIdleCostCents: row.queueIdleCostCents,
    acceptedTodayBu: row.acceptedTodayBu,
    deferredBu: row.deferredBu,
    remainingCapacityBu: row.remainingCapacityBu,
  })),
  sortedByNet: destinations.every(
    (row, index) =>
      index === 0 ||
      (destinations[index - 1]?.netRevenueCents as number) >=
        (row.netRevenueCents as number),
  ),
  sameHeadlinePrice: new Set(destinations.map((row) => row.premiumCentsPerBu)).size,
};

// Force a non-top destination: ranking is bypassed and the offer reflects it.
const forced = await call(session, 'get_elevator_matrix', {
  lotId: 'L-RANK-PROBE',
  dest: 'spot_elevator',
});
out.forcedDest = {
  code: forced.code,
  dest: (forced.data as any)?.dest,
  rankedBuyerId: (forced.data as any)?.rankedBuyerId,
  rankingBypassed: (forced.data as any)?.rankingBypassed,
  settlementCents: (forced.data as any)?.settlementCents,
  realizedPriceCentsPerBu: (forced.data as any)?.realizedPriceCentsPerBu,
  basisCentsPerBu: (forced.data as any)?.basisCentsPerBu,
  premiumCentsPerBu: (forced.data as any)?.premiumCentsPerBu,
};

// Does the observation expose buyer terms/freight/occupancy before a sale?
const obs = await call(session, 'get_observation', {});
const obsJson = JSON.stringify(obs.data ?? {});
out.observation = {
  keys: Object.keys(obs.data ?? {}),
  salesKeys: Object.keys((obs.data as any)?.sales ?? {}),
  hasBuyerTerms:
    /basisCentsPerBu|premiumCentsPerBu|netRevenueCents|buyerTerms/.test(obsJson),
  hasFreight: /freight|transportCost/.test(obsJson),
  hasOccupancy:/queueWaitHours|queuedBu|npcBookedBu|receivingCapacity/.test(obsJson),
  buyerMatches:
    obsJson.match(
      /.{0,80}(buyer|elevator|basis|basisCents|queueWait|npcBooked|freight).{0,80}/gi,
    )?.slice(0, 12) ?? null,
};

// NAV before any settlement (inventory injected).
out.navBefore = navFor(st0, 'holding').cents;

console.log(JSON.stringify(out, null, 2));