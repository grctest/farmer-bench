/**
 * Fixed-seed (seed 1) probe: auction observation/accounting edges.
 * - observation estimate vs settlement authority cap (grain_truck_25t)
 * - purchased-machine auction accounting (equipment credit + disposal loss)
 * - undelivered machine list
 * - observation slice after a listing (machineListingsDropped)
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/49-machinery-auction-farmer/probes/probe-auction-edge.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';
import {
  auctionHammerWithReserve,
  auctionRealisedGrossCents,
  fullConditionValueCents,
  machineBookValueCents,
} from '../../../../src/farmbench/engine/machinery.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(s: Session, name: string, args: any) {
  (s as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(s as any, name, args, `probe-${seq}`);
}
const stateOf = (s: Session) => s.run.state as any;

async function boot() {
  const run = await createRun({
    seed: '1',
    spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
  });
  return createSession(run);
}

// Observation estimate (uncapped, observe-views path) vs settlement authority.
const session = await boot();
const s = stateOf(session);
const rows = s.machinery.machines.map((m: any) => {
  const observationGross = auctionHammerWithReserve({
    bookCents: machineBookValueCents(m),
    condition: m.condition,
    engineHours: m.engineHours ?? null,
    seed: '1',
    yearIndex: s.clock.yearIndex,
    day: s.clock.day,
    machineId: m.machineId,
    reservePriceCents: null,
  }).grossCents;
  const realised = auctionRealisedGrossCents({
    bookCents: fullConditionValueCents(m),
    condition: m.condition,
    engineHours: m.engineHours ?? null,
    seed: '1',
    yearIndex: s.clock.yearIndex,
    day: s.clock.day,
    machineId: m.machineId,
  }).grossCents;
  const cap = Math.round((m.resaleValueCents ?? 0) * 1.1);
  return {
    machineId: m.machineId,
    resaleValueCents: m.resaleValueCents,
    capCents: cap,
    observationGrossCents: observationGross,
    settledGrossCents: Math.min(realised, cap),
    cappedByAuthority: realised > cap,
  };
});
console.log('OBS_ESTIMATE_VS_SETTLEMENT', JSON.stringify(rows));

// Observation slice after listing.
const list0: any = await call(session, 'list_machine_auction', {
  machineId: 'planter_8row',
  reservePriceCents: 900000,
});
const obs: any = await call(session, 'get_observation', {});
console.log(
  'OBS_AFTER_LISTING',
  JSON.stringify({
    listCode: list0.code,
    hasAuctions: obs.data?.sales?.auctions !== undefined,
    machineListingsDropped: obs.data?.sales?.machineListingsDropped,
    salesCharLength: JSON.stringify(obs.data?.sales ?? {}).length,
  }),
);

// Purchased-machine auction accounting.
const session2 = await boot();
const buy: any = await call(session2, 'buy_machine', {
  equipmentId: 'subsoiler',
});
const boughtId = buy.data?.machineId;
const equipmentBefore = accountBalanceCents(stateOf(session2).ledger, 'equipment');
const q2: any = await call(session2, 'get_auction_quote', {
  machineId: boughtId,
});
const list2: any = await call(session2, 'list_machine_auction', {
  machineId: boughtId,
  reservePriceCents: 0,
});
const settle2: any = await call(session2, 'settle_machine_auction', {
  listingId: list2.data?.listing?.id,
});
console.log(
  'PURCHASED_AUCTION_ACCOUNTING',
  JSON.stringify({
    buyCode: buy.code,
    machineId: boughtId,
    quoteGrossCents: q2.data?.grossCents,
    grossCents: settle2.data?.grossCents,
    proceedsCents: settle2.data?.proceedsCents,
    bookCents: settle2.data?.bookCents,
    gainCents: settle2.data?.gainCents,
    lossCents: settle2.data?.lossCents,
    equipmentBefore,
    equipmentAfter: accountBalanceCents(stateOf(session2).ledger, 'equipment'),
  }),
);

// Undelivered machine can be listed on day 1.
const session3 = await boot();
const buy3: any = await call(session3, 'buy_machine', {
  equipmentId: 'subsoiler',
});
const undeliveredId = buy3.data?.machineId;
const m3 = stateOf(session3).machinery.machines.find(
  (m: any) => m.machineId === undeliveredId,
);
const list3: any = await call(session3, 'list_machine_auction', {
  machineId: undeliveredId,
});
console.log(
  'UNDELIVERED_LIST',
  JSON.stringify({
    day: stateOf(session3).clock.day,
    availableDay: m3?.availableDay,
    deliveredNow:
      (m3?.availableYearIndex ?? 0) * 365 + (m3?.availableDay ?? 0) <=
      stateOf(session3).clock.yearIndex * 365 + stateOf(session3).clock.day,
    listCode: list3.code,
  }),
);
