/**
 * Fixed-seed dispatcher probe for a spot grain sale and caller-price rejection.
 * Run: bun prompt_results/agent-sales-readiness-v2/seasonal-price-path-farmer/probes/probe-spot-sale.ts
 * No test suite, no provider: createRun(seed 1) + real dispatcher + one synthetic corn lot.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { getBuyerStanding } from '../../../../src/farmbench/engine/buyer-standing.ts';
import { sellSpotLot } from '../../../../src/farmbench/engine/markets.ts';
import { COUNTERPARTY } from '../../../../src/farmbench/engine/reputation.ts';
import type { InventoryLotState } from '../../../../src/farmbench/engine/state/storage-state.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const SEED = '1';
const run = await createRun({ seed: SEED });
const cornLot: InventoryLotState = {
  id: 'L-PROBE-CORN',
  productId: 'corn',
  quantity: 1_000,
  unit: 'bu',
  valueCents: 460_000,
  grade: 'US No. 1',
  moisturePct: 14,
  testWeight: 56,
};
const seeded = {
  ...run,
  state: {
    ...run.state,
    inventory: [...run.state.inventory, cornLot],
  },
};
const session = createSession(seeded);

// Opening is morning day 1; spot sales are Evening-only.
await invokeTool(session, 'end_phase');
await invokeTool(session, 'end_phase');
const clock = session.run.state.clock;
const market = session.run.state.market;
const engineQuote = market?.pricesCents.corn ?? 0;
const standingBefore = getBuyerStanding(session.run.state, COUNTERPARTY.elevator);
const cashBefore = session.run.state.finance.cashCents;

const forged = await invokeTool(session, 'sell_spot', {
  crop: 'corn',
  quantity: 100,
  priceCents: 999_999,
});
const cashAfterForged = session.run.state.finance.cashCents;

const sold = await invokeTool(session, 'sell_spot', {
  crop: 'corn',
  quantity: 100,
});
const cashAfterSale = session.run.state.finance.cashCents;
const standingAfter = getBuyerStanding(session.run.state, COUNTERPARTY.elevator);

// Engine-level guard: a direct caller price with no state-derived flag must not settle.
const directFarm = {
  ...session.run.state,
  inventory: [
    ...session.run.state.inventory,
    { ...cornLot, id: 'L-PROBE-CORN-2', quantity: 100, valueCents: 46_000 },
  ],
};
const direct = sellSpotLot(
  directFarm,
  'L-PROBE-CORN-2',
  'corn',
  100,
  999_999,
  directFarm.clock,
);

console.log(
  JSON.stringify(
    {
      seed: SEED,
      clock: { day: clock.day, phase: clock.phase, yearIndex: clock.yearIndex },
      engineQuoteCents: engineQuote,
      callerPriceRejection: {
        code: forged.code,
        status: forged.status,
        rejectedPriceArgs: forged.data?.ignoredArgs ?? null,
        cashUnchanged: cashAfterForged === cashBefore,
      },
      settledSale: {
        code: sold.code,
        priceCentsPerUnit: sold.data?.priceCentsPerUnit,
        effectivePriceCentsPerUnit: sold.data?.effectivePriceCentsPerUnit,
        grossRevenueCents: sold.data?.grossRevenueCents,
        revenueCents: sold.data?.revenueCents,
        frictionCents: sold.data?.frictionCents,
        cashDeltaCents: cashAfterSale - cashBefore,
        buyerStandingBefore: standingBefore.score,
        buyerStandingAfter: standingAfter.score,
      },
      engineDirectCallerPrice: {
        callerPriceCents: 999_999,
        settledRevenueCents: direct.revenueCents,
        settledGrossCents: direct.grossRevenueCents,
        note: 'caller price ignored because priceIsStateDerived defaults to false',
      },
    },
    null,
    2,
  ),
);
