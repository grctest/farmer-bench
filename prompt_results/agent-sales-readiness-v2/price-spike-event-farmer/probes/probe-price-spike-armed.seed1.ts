/**
 * Fixed-seed (seed 1) targeted dispatcher probe for the price-spike sale loop.
 *
 * Seed 1 has no natural seeded `price_spike` roll in its opening year (see
 * probe-event-roll.seed1.ts). This probe uses the public `arm_disaster_campaign`
 * tool (eventId form) to stage the catalog `price_spike` on day 3, then walks
 * the live tool surface: orientation, event observation, caller-price rejection,
 * engine-quote settlement, evening-close bump, expiry and price restoration.
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/price-spike-event-farmer/probes/probe-price-spike-armed.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);

const lot = {
  id: 'L-SPIKE-1',
  productId: 'corn',
  quantity: 2000,
  unit: 'bu',
  grade: 'US No. 1',
  valueCents: 2000 * 550,
};
(session.run as { state: any }).state = {
  ...session.run.state,
  inventory: [...session.run.state.inventory, lot],
};

const snapshot = (label: string) => {
  const state = session.run.state as any;
  return {
    label,
    clock: { yearIndex: state.clock.yearIndex, day: state.clock.day, phase: state.clock.phase, ticks: state.clock.ticks },
    cashCents: accountBalanceCents(state.ledger, 'cash'),
    navTotalCents: computeNav(state).total,
    corn: state.market?.pricesCents?.corn ?? null,
    baseCorn: state.market?.basePricesCents?.corn ?? null,
    spikeMultiplier: state.market?.spikeMultiplier ?? null,
    lastClose: state.market?.lastClose ?? null,
    closeHistoryTail: (state.market?.closeHistory ?? []).slice(-2),
  };
};

const s0 = snapshot('opening');

// Stage the catalog price spike on day 3 through the public tool surface.
const armed = await invokeTool(session, 'arm_disaster_campaign', {
  eventId: 'price_spike',
  startDay: 3,
});

// Advance to day 3 morning (two full days: day 1 and day 2).
const adv1 = await invokeTool(session, 'advance_one_day');
const adv2 = await invokeTool(session, 'advance_one_day');
const beforeSpikeMorning = snapshot('day3 morning (pre-tick)');

const eventsBefore = await invokeTool(session, 'get_events', {});
const marketBefore = await invokeTool(session, 'get_market_prices', {});
const inputBefore = await invokeTool(session, 'get_input_market', {});
const obsBefore = await invokeTool(session, 'get_observation', {});
const quoteBeforeTick = await invokeTool(session, 'get_spot_quote', { lotId: 'L-SPIKE-1' });

// Complete the day-3 morning tick: the event is now active and the market
// system should apply the spike multiplier to the live close.
const afterMorning = await invokeTool(session, 'end_phase');
const sAfterMorning = snapshot('day3 afternoon (after morning tick)');

const eventsAfter = await invokeTool(session, 'get_events', {});
const eventsSummaryAfter = await invokeTool(session, 'get_events', { action: 'summary' });
const marketAfter = await invokeTool(session, 'get_market_prices', {});
const inputAfter = await invokeTool(session, 'get_input_market', {});
const obsAfter = await invokeTool(session, 'get_observation', {});
const quoteAfter = await invokeTool(session, 'get_spot_quote', { lotId: 'L-SPIKE-1' });

// Caller-supplied spike price must be rejected before cash moves.
const cashPreForged = accountBalanceCents(session.run.state.ledger, 'cash');
const forged = await invokeTool(session, 'sell_spot', {
  crop: 'corn',
  lotId: 'L-SPIKE-1',
  quantity: 100,
  priceCents: 999_999,
});
const cashPostForged = accountBalanceCents(session.run.state.ledger, 'cash');

// Engine-quote sale into the spike.
const navPreSale = computeNav(session.run.state);
const cashPreSale = accountBalanceCents(session.run.state.ledger, 'cash');
const sale = await invokeTool(session, 'sell_spot', {
  crop: 'corn',
  lotId: 'L-SPIKE-1',
  quantity: 100,
});
const cashPostSale = accountBalanceCents(session.run.state.ledger, 'cash');
const navPostSale = computeNav(session.run.state);
const sAfterSale = snapshot('day3 afternoon after sale');

// Walk to the evening close and then past expiry.
const toEvening = await invokeTool(session, 'end_phase'); // afternoon -> evening
const eveningCloseBefore = snapshot('day3 evening before closing tick');
const toNight = await invokeTool(session, 'end_phase'); // evening tick closes
const afterEveningClose = snapshot('day3 night after evening close');
const marketAfterClose = await invokeTool(session, 'get_market_prices', {});

const toDay4Morning = await invokeTool(session, 'end_phase'); // night -> day4 morning
const day4Morning = snapshot('day4 morning');

// Expiry: event window is [tick 8, tick 12) -> already expired at day4 morning.
const eventsAfterExpiry = await invokeTool(session, 'get_events', {});
const inputAfterExpiry = await invokeTool(session, 'get_input_market', {});
const marketAfterExpiry = await invokeTool(session, 'get_market_prices', {});

const obsEvents = (obs: any) => ({
  activeEvents: (obs.data?.activeEvents ?? []).map((e: any) => ({ id: e.id, eventId: e.eventId, name: e.name })),
  alerts: (obs.data?.alerts ?? []).filter((a: any) => a.kind === 'event').map((a: any) => a.id),
  notices: (obs.data?.notices ?? []).filter((n: any) => String(n.code ?? '').includes('PRICE_SPIKE')).map((n: any) => ({ code: n.code, message: n.message })),
  dayEvents: (obs.data?.activity?.events ?? []).map((e: any) => ({ id: e.id, eventId: e.eventId })),
});

console.log(
  JSON.stringify(
    {
      seed: '1',
      opening: s0,
      armed: { code: armed.code, data: armed.data },
      adv1: adv1.code,
      adv2: adv2.code,
      beforeSpikeMorning,
      observationBefore: {
        eventsCode: eventsBefore.code,
        rawEvents: eventsBefore.data?.events ?? [],
        marketSpikeMultiplier: (marketBefore.data as any)?.spikeMultiplier,
        marketCorn: (marketBefore.data as any)?.pricesCents?.corn,
        inputMarketEvents: (inputBefore.data as any)?.marketStatus?.events,
        obs: obsEvents(obsBefore),
        quotePrice: (quoteBeforeTick.data as any)?.priceCentsPerUnit,
      },
      afterMorning: {
        code: afterMorning.code,
        snapshot: sAfterMorning,
        rawEvents: eventsAfter.data?.events ?? [],
        summaryEvents: eventsSummaryAfter.data?.events ?? [],
        marketSpikeMultiplier: (marketAfter.data as any)?.spikeMultiplier,
        marketBaseCorn: (marketAfter.data as any)?.basePricesCents?.corn,
        marketCorn: (marketAfter.data as any)?.pricesCents?.corn,
        marketLastClose: (marketAfter.data as any)?.lastClose,
        inputMarketEvents: (inputAfter.data as any)?.marketStatus?.events,
        obs: obsEvents(obsAfter),
        quote: quoteAfter.data,
      },
      callerPriceRejection: {
        code: forged.code,
        data: forged.data,
        cashUnchanged: cashPostForged === cashPreForged,
      },
      engineQuoteSale: {
        code: sale.code,
        data: sale.data,
        cashDeltaCents: cashPostSale - cashPreSale,
        navDeltaCents: navPostSale.total - navPreSale.total,
        stateAfter: sAfterSale,
      },
      eveningClose: {
        beforeClosingTick: eveningCloseBefore,
        afterEveningTick: afterEveningClose,
        marketAfterClose: {
          spikeMultiplier: (marketAfterClose.data as any)?.spikeMultiplier,
          baseCorn: (marketAfterClose.data as any)?.basePricesCents?.corn,
          corn: (marketAfterClose.data as any)?.pricesCents?.corn,
          lastClose: (marketAfterClose.data as any)?.lastClose,
        },
      },
      expiry: {
        day4Morning,
        events: eventsAfterExpiry.data?.events ?? [],
        inputMarketEvents: (inputAfterExpiry.data as any)?.marketStatus?.events,
        market: {
          spikeMultiplier: (marketAfterExpiry.data as any)?.spikeMultiplier,
          baseCorn: (marketAfterExpiry.data as any)?.basePricesCents?.corn,
          corn: (marketAfterExpiry.data as any)?.pricesCents?.corn,
          lastClose: (marketAfterExpiry.data as any)?.lastClose,
        },
      },
    },
    null,
    2,
  ),
);
