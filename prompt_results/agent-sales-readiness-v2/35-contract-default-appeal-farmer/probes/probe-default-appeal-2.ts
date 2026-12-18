/** Second fixed-seed probe: collection settler, band blacklist, caller price. */
import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';
import { settleDueForwardContracts } from '/workspace/farmer-bench/src/farmbench/engine/marketing-contracts.ts';
import { clockAtTick } from '/workspace/farmer-bench/src/farmbench/engine/clock.ts';
import { getBuyerStanding, buyerStandingBlock } from '/workspace/farmer-bench/src/farmbench/engine/buyer-standing.ts';

const run = await createRun({ seed: '1' });
const clock = clockAtTick(6); // day 2 evening
const base = run.state;
const buyer = 'band_buyer';

// 1) A booked collection item settles cash only when the contract array exists.
const collectionItem = {
  id: 'COLLECT-PROBE',
  dueDay: 2,
  dueYearIndex: 0,
  kind: 'collection',
  amountCents: 5000,
  productId: buyer,
  quantity: 10,
  unit: 'bu',
};
const dummyContract = {
  id: 'C-DUMMY',
  type: 'forward',
  cropId: 'corn',
  buyer,
  quantity: 10,
  unit: 'bu',
  priceCentsPerUnit: 500,
  deliveryYearIndex: 0,
  deliveryDay: 100,
  deliverySlot: 'evening',
  status: 'open',
  deliveredQuantity: 0,
  shortfallQuantity: 0,
  settlementCents: null,
};
for (const [label, contracts] of [
  ['no contracts array', undefined],
  ['with a contract', [dummyContract]],
] as const) {
  const withCollection = {
    ...base,
    clock,
    ...(contracts === undefined
      ? {}
      : { market: { ...(base.market as any), contracts } }),
    scheduled: [...base.scheduled, collectionItem],
  } as typeof base;
  const settled = settleDueForwardContracts(withCollection, clock, run.catalog.grainHandling);
  console.log(`== collection settler (${label}) ==`);
  console.log('cash delta', settled.finance.cashCents - withCollection.finance.cashCents);
  console.log('remaining scheduled ids', settled.scheduled.map((s) => s.id).filter((id) => id.includes('COLLECT')));
  console.log('notices', settled.notices.slice(withCollection.notices.length).map((n) => n.code));
}

// 2) Band blacklist (score < 15) with no persisted list entry: appeal refused.
const bandState = {
  ...base,
  clock,
  reputation: {
    ...base.reputation,
    counterparties: {
      ...(base.reputation?.counterparties ?? {}),
      [buyer]: {
        score: 10,
        defaults: 0,
        violations: 0,
        lastUpdateYearIndex: 0,
        lastUpdateDay: 1,
        lastReason: 'probe',
      },
    },
  },
  extendedSystems: {
    ...base.extendedSystems,
    marketSalePaths: {
      contracts: 0,
      defaults: 0,
      blacklistedBuyers: [],
      counterpartyStanding: {},
    },
  },
} as typeof base;
console.log('\n== band blacklist ==');
console.log('standing', getBuyerStanding(bandState, buyer));
console.log('block', buyerStandingBlock(bandState, buyer));
const bandSession = createSession({ ...run, state: bandState });
const bandAppeal = await invokeTool(bandSession, 'appeal_contract_default', {
  buyer,
  evidence: 'please',
});
console.log('appeal ok', bandAppeal.ok, 'code', bandAppeal.code, JSON.stringify(bandAppeal.data));

// 3) Caller-supplied price is rejected by the live contract tool.
const channel = run.catalog.markets.channels.find(
  (c) => c.crop_ids.includes('corn') && c.delivery_slots.includes('morning'),
);
console.log('\n== caller price ==');
console.log('channel', channel?.id);
const priceSession = createSession(run);
const priced = await invokeTool(priceSession, 'sign_marketing_contract', {
  crop: 'corn',
  buyer: channel?.id,
  quantity: 10,
  deliveryDay: 10,
  deliverySlot: 'morning',
  priceCents: 9999,
});
console.log('ok', priced.ok, 'code', priced.code, JSON.stringify(priced.data));
