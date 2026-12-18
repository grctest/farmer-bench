/**
 * Fixed-seed probe: does the seeded seasonal pulse actually reach cash?
 * Walks the pure market path to two pulse days, injects that day's MarketState
 * into a real createRun(seed 1) state and settles one 100-bu corn lot through
 * the same sellSpotLot seam the sell_spot tool uses.
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/seasonal-price-path-farmer/probes/probe-pulse-sale.ts
 * The clock stays on day 1: advancing 365 days through the full engine is outside
 * the compute budget, and the sale price depends only on the seeded market state.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createMarketState,
  marketPrice,
  sellSpotLot,
  stepMarketPrices,
} from '../../../../src/farmbench/engine/markets.ts';
import type { MarketState } from '../../../../src/farmbench/engine/markets.ts';
import type { InventoryLotState } from '../../../../src/farmbench/engine/state/storage-state.ts';

const SEED = '1';
const run = await createRun({ seed: SEED });

function marketAtDay(target: number): MarketState {
  let market = createMarketState({ corn: 460 });
  for (let day = 1; day <= target; day += 1) {
    market = stepMarketPrices(market, SEED, day, 'evening', 0);
  }
  return market;
}

function quoteAtDay(target: number): number {
  return marketAtDay(target).pricesCents.corn ?? 0;
}

let bestDay = 1;
let bestQuote = 0;
for (let day = 1; day <= 365; day += 1) {
  const quote = quoteAtDay(day);
  if (quote > bestQuote) {
    bestQuote = quote;
    bestDay = day;
  }
}

function settleOn(day: number): Record<string, unknown> {
  const market = marketAtDay(day);
  const lot: InventoryLotState = {
    id: `L-PULSE-${day}`,
    productId: 'corn',
    quantity: 100,
    unit: 'bu',
    valueCents: 100 * 460,
    grade: 'US No. 1',
    moisturePct: 14,
    testWeight: 56,
  };
  const state = {
    ...run.state,
    market,
    inventory: [...run.state.inventory, lot],
  };
  const quote = marketPrice(market, 'corn');
  const sale = sellSpotLot(state, lot.id, 'corn', 100, quote, state.clock);
  return {
    day,
    engineQuoteCents: quote,
    settledGrossCents: sale.grossRevenueCents,
    settledRevenueCents: sale.revenueCents,
    versusBase460Cents: sale.grossRevenueCents - 46_000,
  };
}

console.log(
  JSON.stringify(
    {
      seed: SEED,
      sales: [settleOn(150), settleOn(225), settleOn(1), settleOn(bestDay)],
      strongestQuoteDay: { day: bestDay, quoteCents: bestQuote },
      spotTimingEnvelope: (() => {
        const quotes = Array.from({ length: 365 }, (_, i) => quoteAtDay(i + 1));
        const payable = quotes.map((q) => Math.min(q, 460));
        const mean = (xs: number[]): number =>
          Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10;
        return {
          bookValueCentsPerBu: 460,
          daysQuoteAtOrAboveBook: quotes.filter((q) => q >= 460).length,
          minQuote: Math.min(...quotes),
          meanQuote: mean(quotes),
          maxQuote: Math.max(...quotes),
          minPayable: Math.min(...payable),
          meanPayable: mean(payable),
          maxPayable: Math.max(...payable),
        };
      })(),
      note: 'day 150 = corn pre-harvest peak profile, day 225 = harvest peak profile, day 1 = neutral; book value is 460c/bu for every lot',
    },
    null,
    2,
  ),
);
