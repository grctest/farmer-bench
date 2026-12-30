/**
 * Fixed-seed (seed 1) probe: machinery auction loop.
 * Orientation -> quote -> forged price -> list -> failed reserve -> relist ->
 * settle -> determinism -> hammer inputs -> MACHINE_IN_USE -> next-day draw.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/49-machinery-auction-farmer/probes/probe-auction-loop.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';
import {
  AUCTION_RELIST_COST_CENTS,
  auctionMeetsReserve,
  auctionRealisedGrossCents,
  auctionSettlement,
  fullConditionValueCents,
} from '../../../../src/farmbench/engine/machinery.ts';
import { planOperation } from '../../../../src/farmbench/engine/physics.ts';
import {
  createWorkOrder,
  reserveWorkOrder,
} from '../../../../src/farmbench/engine/scheduler/work-orders.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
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
const cashOf = (s: Session) => stateOf(s).finance.cashCents;
const listingOf = (s: Session, id: string) =>
  (stateOf(s).machineAuctions ?? []).find((l: any) => l.id === id);
async function boot() {
  const run = await createRun({
    seed: '1',
    spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
  });
  return createSession(run);
}

const session = await boot();

let obs: any = await call(session, 'get_observation', {});
console.log(
  'ORIENT_BEFORE_LISTING',
  JSON.stringify({
    salesKeys: Object.keys(obs.data?.sales ?? {}),
    hasAuctions: obs.data?.sales?.auctions !== undefined,
    assetSalesMachineRowCount: (obs.data?.sales?.assetSales?.machines ?? [])
      .length,
  }),
);

const quote: any = await call(session, 'get_auction_quote', {
  machineId: 'planter_8row',
});
console.log('QUOTE', JSON.stringify(quote.data));

const forged: any = await call(session, 'list_machine_auction', {
  machineId: 'planter_8row',
  reservePriceCents: 500000,
  priceCents: 999999999,
});
console.log(
  'FORGED_PRICE_LIST',
  JSON.stringify({
    code: forged.code,
    ignoredArgs: forged.data?.ignoredArgs,
    issues: forged.data?.issues,
    listingsAfter: (stateOf(session).machineAuctions ?? []).length,
  }),
);

const listHigh: any = await call(session, 'list_machine_auction', {
  machineId: 'planter_8row',
  reservePriceCents: 900000,
});
const listingId = listHigh.data?.listing?.id;
console.log(
  'LIST_HIGH',
  JSON.stringify({ code: listHigh.code, listingId, listing: listHigh.data?.listing }),
);

obs = await call(session, 'get_observation', {});
console.log(
  'ORIENT_AFTER_LISTING',
  JSON.stringify({
    hasAuctions: obs.data?.sales?.auctions !== undefined,
    machineListingsDropped: obs.data?.sales?.machineListingsDropped,
  }),
);

const cashBeforeFail = cashOf(session);
const settleFail: any = await call(session, 'settle_machine_auction', {
  listingId,
});
console.log(
  'SETTLE_FAIL',
  JSON.stringify({
    code: settleFail.code,
    sold: settleFail.data?.sold,
    grossCents: settleFail.data?.grossCents,
    reserveMet: settleFail.data?.reserveMet,
    relistFeeCents: settleFail.data?.relistFeeCents,
    relistCostCents: settleFail.data?.relistCostCents,
    feeOnceKey: settleFail.data?.feeOnceKey,
    cashDelta: cashOf(session) - cashBeforeFail,
    listing: listingOf(session, listingId),
  }),
);

const settleAgain: any = await call(session, 'settle_machine_auction', {
  listingId,
});
console.log(
  'SETTLE_NOT_SOLD_AGAIN',
  JSON.stringify({ code: settleAgain.code, data: settleAgain.data }),
);

const cashBeforeRelist = cashOf(session);
const relist: any = await call(session, 'relist_machine_auction', {
  listingId,
  reservePriceCents: 0,
});
console.log(
  'RELIST',
  JSON.stringify({
    code: relist.code,
    relistFeeCents: relist.data?.relistFeeCents,
    status: relist.data?.status,
    cashDelta: cashOf(session) - cashBeforeRelist,
  }),
);

const navBeforeSale = computeNav(stateOf(session));
const cashBeforeSale = cashOf(session);
const settleSold: any = await call(session, 'settle_machine_auction', {
  listingId,
});
const afterSale = stateOf(session);
const navAfterSale = computeNav(afterSale);
console.log(
  'SETTLE_SOLD',
  JSON.stringify({
    code: settleSold.code,
    sold: settleSold.data?.sold,
    grossCents: settleSold.data?.grossCents,
    commissionCents: settleSold.data?.commissionCents,
    transportCents: settleSold.data?.transportCents,
    proceedsCents: settleSold.data?.proceedsCents,
    gainCents: settleSold.data?.gainCents,
    lossCents: settleSold.data?.lossCents,
    cashDelta: cashOf(session) - cashBeforeSale,
    machineStillPresent: afterSale.machinery.machines.some(
      (m: any) => m.machineId === 'planter_8row',
    ),
    equipmentLedger: accountBalanceCents(afterSale.ledger, 'equipment'),
    nav: {
      before: navBeforeSale.total,
      after: navAfterSale.total,
      machineryBefore: navBeforeSale.machinery,
      machineryAfter: navAfterSale.machinery,
    },
  }),
);

const settleClosed: any = await call(session, 'settle_machine_auction', {
  listingId,
});
console.log(
  'SETTLE_CLOSED',
  JSON.stringify({ code: settleClosed.code, data: settleClosed.data }),
);

const session2 = await boot();
const quote2: any = await call(session2, 'get_auction_quote', {
  machineId: 'planter_8row',
});
const list2: any = await call(session2, 'list_machine_auction', {
  machineId: 'planter_8row',
  reservePriceCents: 0,
});
const settle2: any = await call(session2, 'settle_machine_auction', {
  listingId: list2.data?.listing?.id,
});
console.log(
  'DETERMINISM',
  JSON.stringify({
    quoteEqual: JSON.stringify(quote.data) === JSON.stringify(quote2.data),
    settleGross: [settleSold.data?.grossCents, settle2.data?.grossCents],
    settleProceeds: [
      settleSold.data?.proceedsCents,
      settle2.data?.proceedsCents,
    ],
  }),
);

const baseInput = {
  bookCents: 1_000_000,
  condition: 60,
  engineHours: 3000,
  seed: '1',
  yearIndex: 0,
  day: 1,
  machineId: 'planter_8row',
  acquisitionYearIndex: 0,
  acquisitionDay: 1,
};
console.log(
  'HAMMER_INPUTS',
  JSON.stringify({
    base: auctionRealisedGrossCents(baseInput),
    bookUp: auctionRealisedGrossCents({
      ...baseInput,
      bookCents: 1_200_000,
    }),
    conditionUp: auctionRealisedGrossCents({ ...baseInput, condition: 90 }),
    ageUp: auctionRealisedGrossCents({ ...baseInput, yearIndex: 4 }),
    unstampedAgeIgnored: auctionRealisedGrossCents({
      ...baseInput,
      acquisitionYearIndex: undefined,
      acquisitionDay: undefined,
    }),
    noiseAnotherDay: auctionRealisedGrossCents({ ...baseInput, day: 2 }),
    noiseAnotherSeed: auctionRealisedGrossCents({ ...baseInput, seed: '9' }),
    hours: [0, 2500, 3000, 6000].map((h) => ({
      h,
      gross: auctionRealisedGrossCents({ ...baseInput, engineHours: h })
        .grossCents,
    })),
    reserveEqual: auctionMeetsReserve(742500, 742500),
    reserveAbove: auctionMeetsReserve(742500, 742501),
    reserveNone: auctionMeetsReserve(742500),
    settlement: auctionSettlement(742500),
    relistConstant: AUCTION_RELIST_COST_CENTS,
  }),
);

const session3 = await boot();
const s3 = stateOf(session3);
const field = s3.fields[0];
const target = s3.machinery.machines.find(
  (m: any) => m.machineId === 'chisel_plow_12ft',
);
const plan = planOperation(
  { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
  { implementWidthM: 4, speedKmh: 8, baseEfficiency: 0.75 },
);
const wo = createWorkOrder({
  id: 'WO-AUCTION-BIND',
  operation: 'till',
  fieldId: field.id,
  acres: field.acres,
  plan,
  createdTick: s3.clock.ticks,
});
const reserved = reserveWorkOrder(wo, target.machineId, 'W-owner');
session3.run = {
  ...session3.run,
  state: { ...stateOf(session3), workOrders: [reserved] },
};
const boundList: any = await call(session3, 'list_machine_auction', {
  machineId: target.machineId,
});
console.log(
  'MACHINE_IN_USE_LIST',
  JSON.stringify({ code: boundList.code, data: boundList.data }),
);

const session4 = await boot();
const list4: any = await call(session4, 'list_machine_auction', {
  machineId: 'planter_8row',
  reservePriceCents: 900000,
});
const lid4 = list4.data?.listing?.id;
const fail4: any = await call(session4, 'settle_machine_auction', {
  listingId: lid4,
});
await call(session4, 'relist_machine_auction', {
  listingId: lid4,
  reservePriceCents: 0,
});
for (let i = 0; i < 3; i++) await call(session4, 'end_phase', {});
await call(session4, 'end_day', {});
const sold4: any = await call(session4, 'settle_machine_auction', {
  listingId: lid4,
});
console.log(
  'RELIST_NEXT_DAY',
  JSON.stringify({
    sameDayFailGross: fail4.data?.grossCents,
    nextDaySoldGross: sold4.data?.grossCents,
    noise: [fail4.data?.noisePct, sold4.data?.noisePct],
    day: stateOf(session4).clock.day,
  }),
);
