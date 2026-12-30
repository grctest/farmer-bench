/**
 * Fixed-seed (seed 1) dispatcher probe for the spot-sale anti-mint lens.
 *
 * Exercises orientation, tool exposure, caller-price rejection, engine quote,
 * friction, livestock price aliases and the no-mint invariant through the
 * public dispatcher surface.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/29-spot-sale-anti-mint-farmer/run/probe-anti-mint-loop.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { listTools } from '../../../../src/farmbench/tools/registry.ts';
import { COUNTERPARTY } from '../../../../src/farmbench/engine/reputation.ts';
import {
  spotQuoteForLot,
  sellSpotLot,
  marketPrice,
  createMarketState,
} from '../../../../src/farmbench/engine/markets.ts';
import { counterpartySalePriceCents } from '../../../../src/farmbench/engine/market-system.ts';
import { settledLotPriceCents } from '../../../../src/farmbench/engine/market-sale-paths.ts';
import { spotSaleFrictionCents } from '../../../../src/farmbench/engine/transaction-friction.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(session: Session, name: string, args: unknown) {
  (session as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `probe-${seq}`);
}
const stateOf = (session: Session) => session.run.state as any;

const harvestLot = {
  id: 'L-MINT-CORN',
  productId: 'corn',
  quantity: 10000,
  unit: 'bu',
  valueCents: 4600000,
  moisturePct: 15.5,
  grade: 'US No. 1',
  storageStructureId: 'elevator',
  harvestReport: {
    fieldId: 'F-001',
    cropId: 'corn',
    harvestYearIndex: 0,
    day: 1,
    yieldBu: 10000,
  },
};

// ---- 1. Orientation on a fresh seed-1 run.
const run = await createRun({ seed: '1' });
const session = createSession(run);
const obs1: any = (await call(session, 'get_observation', {})).data;
const standing1: any = await call(session, 'get_standing', {});
const rep1: any = await call(session, 'get_reputation', { counterpartyId: 'elevator' });
const mktStanding1: any = await call(session, 'get_market_standing', {});
console.log(
  'OBS_DAY1',
  JSON.stringify({
    day: stateOf(session).clock.day,
    phase: stateOf(session).clock.phase,
    salesKeys:
      obs1?.sales === undefined ? [] : Object.keys(obs1.sales).sort(),
    saleableLots: obs1?.sales?.saleableLots ?? null,
    lotId: obs1?.sales?.lotId ?? null,
    buyerStanding: obs1?.sales?.buyerStanding ?? null,
    getStandingElevator: standing1.data?.reputation?.find((r: any) => r.id === 'elevator') ?? null,
    getReputationElevator: rep1.data ?? null,
    getMarketStanding: mktStanding1.data ?? null,
  }),
);

// ---- 2. Tool exposure.
const names = listTools().map((t) => t.name);
console.log(
  'TOOL_EXPOSURE',
  JSON.stringify({
    registered: names.includes('sell_spot'),
    totalTools: names.length,
    sellSpotEntry: listTools().find((t) => t.name === 'sell_spot') ?? null,
  }),
);

// ---- 3. Orientation with a saleable corn lot injected at day 1 evening.
session.run = {
  ...session.run,
  state: {
    ...stateOf(session),
    inventory: [...stateOf(session).inventory, harvestLot],
    clock: clockAtTick((1 - 1) * 4 + 2),
  },
} as typeof session.run;
const obs2: any = (await call(session, 'get_observation', {})).data;
const saleable2 = obs2?.sales?.saleableLots ?? [];
console.log(
  'OBS_WITH_LOT',
  JSON.stringify({
    saleableLots: saleable2,
    buyerStanding: obs2?.sales?.buyerStanding ?? null,
    spotQuote: saleable2.find((l: any) => l.lotId === 'L-MINT-CORN') ?? null,
  }),
);

// ---- 4. Caller-supplied price rejection.
const allRejected: any[] = [];
for (const [field, value] of [
  ['priceCents', 9999],
  ['price', 9999],
  ['unitPriceCents', 9999],
  ['priceCentsPerUnit', 9999],
  ['quoteCents', 9999],
] as const) {
  const r = await call(session, 'sell_spot', {
    crop: 'corn',
    lotId: 'L-MINT-CORN',
    quantity: 100,
    [field]: value,
  });
  allRejected.push({
    field,
    code: r.code,
    rejectionCode: r.data?.rejectionCode ?? null,
    hasEnablingTool: r.data?.enablingTool !== undefined,
    data: r.data,
  });
}
console.log('PRICE_REJECTION', JSON.stringify(allRejected));

// ---- 5. Clean engine-quote sale: reconcile cash against quote * paid - friction.
const quoteBefore = spotQuoteForLot(stateOf(session), 'L-MINT-CORN');
const marketBase = marketPrice(
  stateOf(session).market ?? createMarketState(),
  'market',
);
const cashBefore = stateOf(session).finance.cashCents;
const invBefore = stateOf(session).inventory.find(
  (l: any) => l.id === 'L-MINT-CORN',
).quantity;
const navBefore = computeNav(stateOf(session)).total;
const sale = await call(session, 'sell_spot', {
  crop: 'corn',
  lotId: 'L-MINT-CORN',
  quantity: 2500,
});
const stateAfter = stateOf(session);
const invAfter = stateAfter.inventory.find(
  (l: any) => l.id === 'L-MINT-CORN',
)?.quantity ?? 0;
const cashDelta = stateAfter.finance.cashCents - cashBefore;
const paidQty = sale.data?.paidQuantity ?? 0;
const effPrice = sale.data?.effectivePriceCentsPerUnit ?? 0;
const friction = spotSaleFrictionCents({
  quantity: paidQty,
  bidUnitCents: effPrice,
  askUnitCents: effPrice,
  revenueCents: sale.data?.revenueCents ?? 0,
});
console.log(
  'ENGINE_QUOTE_SALE',
  JSON.stringify({
    code: sale.code,
    data: sale.data,
    quoteBefore: quoteBefore.priceCentsPerUnit,
    quoteSource: quoteBefore.source,
    marketBase,
    inventoryDelta: invBefore - invAfter,
    paidQty,
    effectivePrice: effPrice,
    expectedModel: effPrice * paidQty - friction.totalCents,
    friction,
    cashDelta,
    navDelta: computeNav(stateAfter).total - navBefore,
    navBeforeTotal: navBefore,
    navAfterTotal: computeNav(stateAfter).total,
  }),
);

// ---- 6. Direct engine clamp: caller price with priceIsStateDerived=false.
{
  const fresh = await createRun({ seed: '1' });
  const s = fresh.state;
  const withLot = {
    ...s,
    clock: clockAtTick((1 - 1) * 4 + 2),
    inventory: [...s.inventory, { ...harvestLot, id: 'L-CLAMP-CORN' }],
  };
  const quote = spotQuoteForLot(withLot, 'L-CLAMP-CORN');
  const callerPrice = 9999;
  const settled = sellSpotLot(
    withLot,
    'L-CLAMP-CORN',
    'corn',
    100,
    callerPrice, // caller threat
    withLot.clock,
    0,
    100,
    'probe direct clamp',
    'cash',
    false,
    false, // priceIsStateDerived = false
  );
  const settledDerived = sellSpotLot(
    withLot,
    'L-CLAMP-CORN',
    'corn',
    100,
    callerPrice,
    withLot.clock,
    0,
    100,
    'probe direct derived',
    'cash',
    false,
    true, // priceIsStateDerived = true
  );
  console.log(
    'SELL_SPOT_LOT_CLAMP',
    JSON.stringify({
      quoteCentsPerUnit: quote.priceCentsPerUnit,
      callerPrice,
      revenueWithCallerNonDerived: settled.revenueCents,
      revenueWithStateDerived: settledDerived.revenueCents,
      clampedToQuote:
        settled.revenueCents === Math.round(100 * quote.priceCentsPerUnit),
      derivedHonoured:
        settledDerived.revenueCents === Math.round(100 * callerPrice),
    }),
  );
}

// ---- 7. Counterparty quote helper: live caller check.
console.log(
  'COUNTERPARTY_HELPER',
  JSON.stringify({
    counterpartySalePriceCentsCorn: counterpartySalePriceCents(
      stateOf(session),
      COUNTERPARTY.elevator,
      'corn',
    ),
    spotQuoteForLotCorn: spotQuoteForLot(stateOf(session), 'L-MINT-CORN')
      .priceCentsPerUnit,
    settledLotPriceCentsExport: typeof settledLotPriceCents,
  }),
);

// ---- 8. Livestock price alias rejection via sell_product.
const livestockPrice = await call(session, 'sell_product', {
  product: 'beef-calf',
  quantity: 1,
  priceCents: 999999,
});
const livestockNoPrice = await call(session, 'sell_product', {
  product: 'beef-calf',
  quantity: 1,
});
const livestockAliasResults: any[] = [];
for (const [field, value] of [
  ['unitPriceCents', 999999],
  ['pricePerHead', 999999],
  ['priceCentsPerHead', 999999],
  ['priceCentsPerKg', 999999],
] as const) {
  const r = await call(session, 'sell_product', {
    product: 'beef-calf',
    quantity: 1,
    [field]: value,
  });
  livestockAliasResults.push({ field, code: r.code, data: r.data });
}
console.log(
  'LIVESTOCK_PRICE_ALIAS',
  JSON.stringify({
    withPrice: { code: livestockPrice.code, data: livestockPrice.data },
    withoutPrice: { code: livestockNoPrice.code, data: livestockNoPrice.data },
    aliasResults: livestockAliasResults,
  }),
);
