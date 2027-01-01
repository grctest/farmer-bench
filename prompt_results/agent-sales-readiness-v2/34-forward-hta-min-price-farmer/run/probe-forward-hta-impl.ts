/**
 * Fixed-seed (seed 1) 365-day dispatcher probe for the forward / HTA / basis /
 * min-price contract lens.
 *
 * The 365-day clock advances through the engine's real `markets` tick system
 * (the same system `createStandardSystems` injects, and the only caller of
 * `settleDueForwardContracts`). Every read and mutation goes through the
 * public dispatcher tool surface.
 *
 * Inventory lots are injected on the delivery day so no storage decay/moisture
 * change contaminates the contract-side price, grade and moisture observations.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/34-forward-hta-min-price-farmer/run/probe-forward-hta.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { createMarketSystem } from '../../../../src/farmbench/engine/market-system.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import { harvestToInventory } from '../../../../src/farmbench/engine/harvest.ts';
import { marketPrice } from '../../../../src/farmbench/engine/markets.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(session: Session, name: string, args: unknown) {
  (session as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `fwd-season-${seq}`);
}
const stateOf = (session: Session) => session.run.state as any;
function accountBalance(ledger: any, accountId: string): number {
  let cents = 0;
  for (const posting of ledger?.postings ?? []) {
    for (const line of posting.lines ?? posting.entries ?? []) {
      if (line.accountId !== accountId) continue;
      cents += line.direction === 'debit' ? line.amountCents : -line.amountCents;
    }
  }
  return cents;
}

const run = await createRun({
  seed: '1',
  spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
});
const session = createSession(run);
const marketSystem = createMarketSystem(run.catalog.grainHandling);
function tickMarket(session: Session) {
  session.run = {
    ...session.run,
    state: runTick(
      session.run.state,
      [marketSystem] as any,
      { seed: session.run.seed },
      undefined,
      { validate: false, allowPartialSystems: true },
    ),
  };
}
function advanceTo(day: number, phase: 'morning' | 'afternoon' | 'evening' = 'morning') {
  let prevTicks = -1;
  for (let guard = 0; guard < 4000; guard += 1) {
    const clock = stateOf(session).clock;
    if (clock.day === day && clock.phase === phase) return;
    if (clock.day > day) return;
    if (clock.ticks === prevTicks) return;
    prevTicks = clock.ticks;
    tickMarket(session);
  }
}
function injectLot(id: string, quantity: number, moisture: number, grade: string, cropId = 'corn') {
  const lot = harvestToInventory({
    id,
    cropId,
    harvestedQuantity: quantity,
    unit: 'bu',
    moisturePct: moisture,
    grade,
    valueCentsPerUnit: marketPrice(stateOf(session).market ?? {}, cropId) ?? 500,
    handlingClass: 'grain',
    basePriceCentsPerUnit: 500,
  });
  session.run = {
    ...session.run,
    state: {
      ...stateOf(session),
      inventory: [...stateOf(session).inventory, lot],
    },
  } as typeof session.run;
  return lot;
}
const spot = () => marketPrice(stateOf(session).market ?? {}, 'corn') ?? 0;

const events: string[] = [];
const results: Record<string, any> = {};

// ---- Day 1 orientation through the public tool surface --------------------
const offers = await call(session, 'get_market_offers', {});
results.orientation = {
  marketOffersCode: offers.code,
  forwardOfferCorn:
    offers.data?.forwardOffers?.find((r: any) => r.crop === 'corn') ?? null,
  offersHasVariantField: (offers.data?.forwardOffers ?? []).some(
    (r: any) => r.variants !== undefined,
  ),
  offersHasFeeBands: offers.data?.feeBands !== undefined,
};
const obs1 = await call(session, 'get_observation', {});
results.observationDay1 = {
  code: obs1.code,
  contractsSlice: obs1.data?.contracts ?? null,
  salesContractsSlice: obs1.data?.sales?.contracts ?? null,
  salesKeys:
    obs1.data?.sales === undefined ? null : Object.keys(obs1.data.sales).sort(),
};

// ---- Day 120: sign the four variants --------------------------------------
advanceTo(120, 'morning');
results.spotAtSign = spot();

const forgeSign = await call(session, 'sign_marketing_contract', {
  crop: 'corn',
  buyer: 'spot_elevator',
  qty: 100,
  deliveryDay: 150,
  type: 'forward',
  priceCents: 9999,
});
results.forgedSign = { code: forgeSign.code, reason: forgeSign.data?.reason ?? null };

const forgeQuote = await call(session, 'sign_marketing_contract', {
  crop: 'corn',
  buyer: 'spot_elevator',
  qty: 100,
  deliveryDay: 150,
  type: 'forward',
  price: 9999,
});
results.forgedQuote = { code: forgeQuote.code, reason: forgeQuote.data?.reason ?? null };

async function sign(label: string, args: Record<string, unknown>) {
  const cashBefore = stateOf(session).finance.cashCents;
  const res = await call(session, 'sign_marketing_contract', args);
  const cashAfter = stateOf(session).finance.cashCents;
  results[`sign_${label}`] = {
    code: res.code,
    contractId: res.data?.id ?? null,
    type: res.data?.type ?? null,
    pricingVariant: res.data?.pricingVariant ?? null,
    priceCentsPerUnit: res.data?.priceCentsPerUnit ?? null,
    appliedFloorCentsPerUnit: res.data?.appliedFloorCentsPerUnit ?? null,
    appliedBasisCentsPerUnit: res.data?.appliedBasisCentsPerUnit ?? null,
    minPriceFeeBps: res.data?.minPriceFeeBps ?? null,
    basisFeeCents: res.data?.basisFeeCents ?? null,
    ignoredArgs: res.data?.ignoredArgs ?? null,
    cashDeltaCents: cashAfter - cashBefore,
  };
  events.push(`sign:${label}:${res.code}:${res.data?.id ?? ''}`);
  return res.data?.id as string;
}

const forwardId = await sign('forward', {
  crop: 'corn', buyer: 'spot_elevator', qty: 400, deliveryDay: 150,
  type: 'forward', deliverySlot: 'morning',
});
const htaId = await sign('hta', {
  crop: 'corn', buyer: 'spot_elevator', qty: 400, deliveryDay: 152,
  type: 'hta', deliverySlot: 'morning',
});
const basisId = await sign('basis', {
  crop: 'corn', buyer: 'spot_elevator', qty: 400, deliveryDay: 154,
  type: 'basis', basisCentsPerUnit: 20, deliverySlot: 'morning',
});
const offerCents = (offers.data?.forwardOffers ?? []).find(
  (r: any) => r.crop === 'corn',
)?.forwardPriceCents ?? 0;
const floorBid = Math.round(offerCents * 0.97);
const minPriceId = await sign('min_price', {
  crop: 'corn', buyer: 'spot_elevator', qty: 400, deliveryDay: 156,
  type: 'min_price', floorPriceCentsPerUnit: floorBid, deliverySlot: 'morning',
});
const moistureId = await sign('moisture', {
  crop: 'corn', buyer: 'spot_elevator', qty: 400, deliveryDay: 158,
  type: 'forward', maxMoisturePct: 16, deliverySlot: 'morning',
});
const shortfallId = await sign('shortfall', {
  crop: 'soybean', buyer: 'spot_elevator', qty: 600, deliveryDay: 160,
  type: 'forward', deliverySlot: 'morning',
});
const deferredId = await sign('deferred_pay', {
  crop: 'corn', buyer: 'spot_elevator', qty: 400, deliveryDay: 162,
  paymentDay: 200, type: 'deferred_pay', deliverySlot: 'morning',
});
results.contractIds = {
  forwardId, htaId, basisId, minPriceId, moistureId, shortfallId, deferredId,
};
const obsAfterSign = await call(session, 'get_observation', {});
results.observationAfterSign = {
  contractsSlice: obsAfterSign.data?.contracts ?? null,
  salesContractsSlice: obsAfterSign.data?.sales?.contracts ?? null,
};
const termsAfterSign = await call(session, 'get_contract_terms', {});
results.termsAfterSign = {
  code: termsAfterSign.code,
  contractCount: termsAfterSign.data?.contracts?.length ?? 0,
  firstFeeBands: termsAfterSign.data?.contracts?.[0]?.feeBands ?? null,
  hasTopLevelFeeBands: termsAfterSign.data?.feeBands !== undefined,
};

// ---- price_hta on day 130: lock the HTA reference price -------------------
advanceTo(130, 'morning');
results.spotAtHtaPrice = spot();
{
  const cashBefore = stateOf(session).finance.cashCents;
  const priced = await call(session, 'price_hta', { contractId: htaId });
  const cashAfter = stateOf(session).finance.cashCents;
  results.priceHta = {
    code: priced.code,
    priceCentsPerUnit: priced.data?.priceCentsPerUnit ?? null,
    htaPriced: priced.data?.htaPriced ?? null,
    lockFeeCents: priced.data?.lockFeeCents ?? null,
    cashDeltaCents: cashAfter - cashBefore,
  };
  events.push(`price_hta:${priced.code}`);
  const repriced = await call(session, 'price_hta', { contractId: htaId });
  results.priceHtaRepeat = { code: repriced.code, reason: repriced.data?.reason ?? null };
}

// ---- Delivery days: inject fresh lots, then let the morning phase close ----
const deliveryDays: Record<number, { label: string; qty: number; moisture: number; grade: string; cropId?: string }> = {
  150: { label: 'forward', qty: 400, moisture: 14, grade: 'US No. 1' },
  152: { label: 'hta', qty: 400, moisture: 14, grade: 'US No. 1' },
  154: { label: 'basis', qty: 400, moisture: 14, grade: 'US No. 1' },
  156: { label: 'min_price', qty: 400, moisture: 14, grade: 'US No. 1' },
  158: { label: 'moisture', qty: 400, moisture: 20, grade: 'US No. 2' },
  160: { label: 'shortfall', qty: 200, moisture: 14, grade: 'US No. 1', cropId: 'soybean' },
  162: { label: 'deferred_pay', qty: 400, moisture: 14, grade: 'US No. 1' },
};
const deliveryOutcomes: Record<string, any> = {};
for (let day = 131; day <= 365; day += 1) {
  advanceTo(day, 'morning');
  const injection = deliveryDays[day];
  if (injection !== undefined) {
    const lot = injectLot(
      `L-FWD-${injection.label.toUpperCase()}`,
      injection.qty,
      injection.moisture,
      injection.grade,
      injection.cropId ?? 'corn',
    );
    const spotBefore = spot();
    // Close the morning phase (the contract's delivery slot) so settlement runs.
    tickMarket(session);
    const settlement = await call(session, 'get_contract_settlement', {});
    const c = (stateOf(session).market?.contracts ?? []).find(
      (x: any) => x.id !== undefined &&
        x.deliveryDay === day &&
        x.cropId === (injection.cropId ?? 'corn') &&
        x.deliverySlot === 'morning' &&
        x.status !== 'open',
    );
    const row = (settlement.data?.settlements ?? []).find(
      (x: any) => x.id === c?.id,
    );
    deliveryOutcomes[injection.label] = {
      day,
      spotAtDelivery: spotBefore,
      injected: { id: lot.id, quantity: injection.qty, moisturePct: injection.moisture, grade: injection.grade },
      contract: c === undefined ? null : {
        id: c.id,
        pricingVariant: c.pricingVariant ?? null,
        status: c.status,
        priceCentsPerUnit: c.priceCentsPerUnit,
        deliveredQuantity: c.deliveredQuantity,
        grossDeliveredQuantity: c.grossDeliveredQuantity ?? null,
        scaleShrinkQuantity: c.scaleShrinkQuantity ?? 0,
        moistureRejectedQuantity: c.moistureRejectedQuantity ?? 0,
        shortfallQuantity: c.shortfallQuantity,
        settlementCents: c.settlementCents,
        dryingFeeCents: c.dryingFeeCents ?? 0,
        receipt: c.receipt
          ? {
              grossCents: c.receipt.grossCents,
              dryingFeeCents: c.receipt.dryingFeeCents,
              penaltyCents: c.receipt.penaltyCents,
              netCents: c.receipt.netCents,
              deliveredBu: c.receipt.deliveredBu,
              shortfallQuantity: c.shortfallQuantity,
            }
          : null,
      },
      settlementRow: row ?? null,
    };
  }
}

results.receivableAfterDeferredDelivery = accountBalance(
  stateOf(session).ledger, 'receivables');
// ---- Finish the 365-day clock ---------------------------------------------
advanceTo(365, 'evening');
const finalState = stateOf(session);
const nav = computeNav(finalState);
results.deliveryOutcomes = deliveryOutcomes;
results.final = {
  day: finalState.clock.day,
  cashCents: finalState.finance.cashCents,
  receivablesCents: accountBalance(finalState.ledger, 'receivables'),
  navTotal: nav.total,
  contracts: (finalState.market?.contracts ?? []).map((c: any) => ({
    id: c.id,
    type: c.type,
    pricingVariant: c.pricingVariant ?? null,
    status: c.status,
    quantity: c.quantity,
    priceCentsPerUnit: c.priceCentsPerUnit,
    basisCentsPerUnit: c.basisCentsPerUnit ?? null,
    maxMoisturePct: c.maxMoisturePct ?? null,
    htaPriced: c.htaPriced ?? null,
    deliveredQuantity: c.deliveredQuantity,
    grossDeliveredQuantity: c.grossDeliveredQuantity ?? null,
    moistureRejectedQuantity: c.moistureRejectedQuantity ?? null,
    shortfallQuantity: c.shortfallQuantity,
    settlementCents: c.settlementCents,
  })),
  buyerStanding:
    finalState.reputation?.counterparties?.spot_elevator ??
    finalState.reputation?.counterparties?.elevator ??
    null,
  contractPostings: (finalState.ledger?.postings ?? [])
    .filter((p: any) =>
      /Forward contract delivery|Min-price floor fee|Basis lock fee|HTA lock fee|Forward shortfall buyback/.test(
        String(p.memo),
      ),
    )
    .map((p: any) => ({ memo: p.memo, lines: p.lines ?? p.entries ?? null })),
  noticesAdded: (finalState.notices ?? [])
    .filter((n: any) => /CONTRACT/.test(String(n.code)))
    .map((n: any) => ({ code: n.code, message: n.message })),
};

console.log(JSON.stringify({ events, results }, null, 2));
