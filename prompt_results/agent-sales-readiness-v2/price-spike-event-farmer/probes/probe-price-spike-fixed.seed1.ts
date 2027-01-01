/**
 * Fixed-seed (seed 1) price-spike verification probe after the sales-readiness
 * fixes. Uses the deterministic `priceSpikeScenario` arm path so a fixed seed
 * can exercise the event even though the 20% natural draw misses.
 *
 * Checks:
 *  - the event opens at morning and bumps the close (1.32x)
 *  - get_market_prices publishes eventAdjusted + closeAgeDays + base close
 *  - get_spot_quote publishes eventAdjusted/bookCapped and clears the book cap
 *  - get_observation publishes the marketEvents slice and an enablingTool
 *  - get_events returns { events, count } and accepts action=summary
 *  - after expiresAtTick the close resets to the unshocked base
 */
import {
  createRun,
  endPhase,
} from '../../../../src/farmbench/engine/facade.ts';
import { settledLotPriceCents } from '../../../../src/farmbench/engine/market-sale-paths.ts';
import { findTool } from '../../../../src/farmbench/tools/registry.ts';

let run = await createRun({
  seed: '1',
  priceSpikeScenario: { startDay: 3 },
});
const context = { catalog: run.catalog, seed: run.seed };
const tool = (name: string) => {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} missing`);
  return entry;
};

run = {
  ...run,
  state: {
    ...run.state,
    inventory: [
      ...run.state.inventory,
      {
        id: 'L-CORN-460',
        productId: 'corn',
        quantity: 1000,
        unit: 'bu',
        grade: 'US No. 1',
        valueCents: 460 * 1000,
      },
    ],
  },
};

for (let index = 0; index < 9; index += 1) run = endPhase(run);
const activeState = run.state;
const marketPrices = tool('get_market_prices').invoke(activeState, {}, context);
const spotQuote = tool('get_spot_quote').invoke(
  activeState,
  { lotId: 'L-CORN-460' },
  context,
);
const observation = tool('get_observation').invoke(activeState, {}, context);
const eventsList = tool('get_events').invoke(activeState, {}, context);
const eventsSummary = tool('get_events').invoke(
  activeState,
  { action: 'summary' },
  context,
);

const observed = observation.data as any;
const eventAlert = (observed.alerts ?? []).find((alert: any) =>
  String(alert.id).startsWith('event:'),
);

for (let index = 0; index < 8; index += 1) run = endPhase(run);
const expiredState = run.state;
const expiredMarket = tool('get_market_prices').invoke(
  expiredState,
  {},
  context,
);
const expiredQuote = tool('get_spot_quote').invoke(
  expiredState,
  { lotId: 'L-CORN-460' },
  context,
);

const bookCap = settledLotPriceCents({
  cropId: 'corn',
  lotId: 'L-CORN-460',
  quantity: 1000,
  grade: 'US No. 1',
  valueCents: 460 * 1000,
  marketPriceCentsPerUnit: 605,
  basePriceCentsPerUnit: 460,
  counterpartyScore: 50,
  hasStateSignedBuyer: true,
  eventPriceMultiplier: 1.32,
});

console.log(
  JSON.stringify(
    {
      activeTick: activeState.clock.ticks,
      activeMarket: {
        spikeMultiplier: (marketPrices.data as any).spikeMultiplier,
        baseCorn: (marketPrices.data as any).basePricesCents?.corn,
        corn: (marketPrices.data as any).pricesCents?.corn,
        eventAdjusted: (marketPrices.data as any).eventAdjusted,
        closeAgeDays: (marketPrices.data as any).closeAgeDays,
      },
      activeSpotQuote: {
        priceCentsPerUnit: (spotQuote.data as any).priceCentsPerUnit,
        marketPriceCentsPerUnit: (spotQuote.data as any)
          .marketPriceCentsPerUnit,
        bookCapped: (spotQuote.data as any).bookCapped,
        eventAdjusted: (spotQuote.data as any).eventAdjusted,
        source: (spotQuote.data as any).source,
      },
      observationMarketEvents: observed.marketEvents ?? null,
      eventAlert: eventAlert ?? null,
      eventsDefaultShape:
        eventsList.data !== null && typeof eventsList.data === 'object'
          ? Object.keys(eventsList.data as object)
          : 'array',
      eventsSummaryCode: eventsSummary.code,
      eventsSummaryCount: (eventsSummary.data as any).count,
      expiredTick: expiredState.clock.ticks,
      expiredMarket: {
        spikeMultiplier: (expiredMarket.data as any).spikeMultiplier,
        baseCorn: (expiredMarket.data as any).basePricesCents?.corn,
        corn: (expiredMarket.data as any).pricesCents?.corn,
        eventAdjusted: (expiredMarket.data as any).eventAdjusted,
      },
      expiredSpotQuote: {
        priceCentsPerUnit: (expiredQuote.data as any).priceCentsPerUnit,
        marketPriceCentsPerUnit: (expiredQuote.data as any)
          .marketPriceCentsPerUnit,
        bookCapped: (expiredQuote.data as any).bookCapped,
        eventAdjusted: (expiredQuote.data as any).eventAdjusted,
      },
      eventAwareBookCap: bookCap,
    },
    null,
    2,
  ),
);
