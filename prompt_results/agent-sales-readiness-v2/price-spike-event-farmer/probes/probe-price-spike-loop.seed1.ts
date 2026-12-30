/**
 * Fixed-seed (seed 1) price-spike sale-loop dispatcher probe.
 *
 * Arms the catalog `price_spike` on day 3 (seed 1 never rolls one naturally),
 * then exercises the real public tool path:
 *   - event observation (get_events / get_events summary / get_input_market / get_observation)
 *   - live market quote after the bump (get_market_prices / get_spot_quote)
 *   - caller-price rejection (sell_spot with forged priceCents)
 *   - engine-quote settlement in the evening sale window (sell_spot)
 *   - book-value cap vs spiked market quote (two lots)
 *   - evening-close persistence and post-expiry stale quote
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

const makeLot = (id: string, bookPerBu: number, quantity: number) => ({
  id,
  productId: 'corn',
  quantity,
  unit: 'bu',
  grade: 'US No. 1',
  valueCents: quantity * bookPerBu,
});

(session.run as { state: any }).state = {
  ...session.run.state,
  inventory: [
    ...session.run.state.inventory,
    makeLot('L-BOOK-500', 500, 500),
    makeLot('L-BOOK-1000', 1000, 500),
  ],
};

const state = () => session.run.state as any;
const snap = (label: string) => ({
  label,
  clock: { y: state().clock.yearIndex, d: state().clock.day, p: state().clock.phase, t: state().clock.ticks },
  cash: accountBalanceCents(state().ledger, 'cash'),
  nav: computeNav(state()).total,
  corn: state().market?.pricesCents?.corn,
  baseCorn: state().market?.basePricesCents?.corn,
  spikeMult: state().market?.spikeMultiplier,
  lastClose: state().market?.lastClose,
});

const out: any = {
  opening: snap('opening'),
  arm: await invokeTool(session, 'arm_disaster_campaign', { eventId: 'price_spike', startDay: 3 }),
};
await invokeTool(session, 'advance_one_day');
await invokeTool(session, 'advance_one_day');
out.day3Morning = snap('day3 morning pre-tick');

// Complete morning -> afternoon, applying the active price spike to the market.
const tick1 = await invokeTool(session, 'end_phase');
out.day3Afternoon = snap('day3 afternoon after morning tick');
out.eventsRawType = Array.isArray((await invokeTool(session, 'get_events', {})).data)
  ? 'array'
  : typeof (await invokeTool(session, 'get_events', {})).data;
const eventsEnv = await invokeTool(session, 'get_events', {});
out.eventsDefault = { code: eventsEnv.code, data: eventsEnv.data };
const eventsSummaryEnv = await invokeTool(session, 'get_events', { action: 'summary' });
out.eventsSummary = { code: eventsSummaryEnv.code, data: eventsSummaryEnv.data };
const obsEnv = await invokeTool(session, 'get_observation', {});
out.obsEventAlerts = (obsEnv.data?.alerts ?? []).filter((a: any) => a.kind === 'event');
out.obsNotices = (obsEnv.data?.notices ?? []).filter((n: any) => String(n.code ?? '').includes('PRICE_SPIKE'));
out.obsActivityEvents = obsEnv.data?.activity?.events ?? [];
const inputMarketEnv = await invokeTool(session, 'get_input_market', {});
out.inputMarketEvents = inputMarketEnv.data?.marketStatus?.events;
const marketEnv = await invokeTool(session, 'get_market_prices', {});
out.marketSpike = {
  spikeMultiplier: marketEnv.data?.spikeMultiplier,
  baseCorn: marketEnv.data?.basePricesCents?.corn,
  corn: marketEnv.data?.pricesCents?.corn,
};
const quote500 = await invokeTool(session, 'get_spot_quote', { lotId: 'L-BOOK-500' });
const quote1000 = await invokeTool(session, 'get_spot_quote', { lotId: 'L-BOOK-1000' });
out.quotesDuringSpike = {
  book500: quote500.data,
  book1000: quote1000.data,
};

// Evening sale window (sell_spot is evening-only).
const tick2 = await invokeTool(session, 'end_phase');
out.day3Evening = snap('day3 evening');
out.eveningQuotes = {
  book500: (await invokeTool(session, 'get_spot_quote', { lotId: 'L-BOOK-500' })).data,
  book1000: (await invokeTool(session, 'get_spot_quote', { lotId: 'L-BOOK-1000' })).data,
};

const cashBeforeForged = accountBalanceCents(state().ledger, 'cash');
const forged = await invokeTool(session, 'sell_spot', {
  crop: 'corn',
  lotId: 'L-BOOK-1000',
  quantity: 100,
  priceCents: 999_999,
});
out.forgedSale = {
  code: forged.code,
  data: forged.data,
  cashUnchanged: accountBalanceCents(state().ledger, 'cash') === cashBeforeForged,
};

const navBeforeSale = computeNav(state());
const cashBeforeSale = accountBalanceCents(state().ledger, 'cash');
const realSale = await invokeTool(session, 'sell_spot', {
  crop: 'corn',
  lotId: 'L-BOOK-1000',
  quantity: 100,
});
const cashAfterSale = accountBalanceCents(state().ledger, 'cash');
const navAfterSale = computeNav(state());
out.realSaleBook1000 = {
  code: realSale.code,
  data: realSale.data,
  cashDeltaCents: cashAfterSale - cashBeforeSale,
  navDeltaCents: navAfterSale.total - navBeforeSale.total,
};

const sale500 = await invokeTool(session, 'sell_spot', {
  crop: 'corn',
  lotId: 'L-BOOK-500',
  quantity: 100,
});
out.realSaleBook500 = {
  code: sale500.code,
  data: sale500.data,
  cashAfter: accountBalanceCents(state().ledger, 'cash'),
};

const standingEnv = await invokeTool(session, 'get_market_standing', {});
out.standing = standingEnv.data;

// Close the evening: evening tick writes the bumped evening close, then night.
const closeTick = await invokeTool(session, 'end_phase');
out.day4Morning = snap('day4 morning after evening close');
out.closeHistoryDay3 = (state().market?.closeHistory ?? []).find(
  (row: any) => row.yearIndex === 0 && row.day === 3,
);

// Move through day 4 to evening: event expired at tick 12; check whether the
// spiked close is still quoted after expiry.
await invokeTool(session, 'end_phase'); // morning -> afternoon
await invokeTool(session, 'end_phase'); // afternoon -> evening
out.day4EveningPostExpiry = snap('day4 evening post-expiry');
out.postExpiryQuotes = {
  book500: (await invokeTool(session, 'get_spot_quote', { lotId: 'L-BOOK-500' })).data,
  book1000: (await invokeTool(session, 'get_spot_quote', { lotId: 'L-BOOK-1000' })).data,
};
const postExpirySale = await invokeTool(session, 'sell_spot', {
  crop: 'corn',
  lotId: 'L-BOOK-1000',
  quantity: 100,
});
out.postExpirySale = { code: postExpirySale.code, data: postExpirySale.data };

await invokeTool(session, 'end_phase'); // close day4 evening -> day5 morning
out.day5Morning = snap('day5 morning post-reset');
out.closeHistoryDay4 = (state().market?.closeHistory ?? []).find(
  (row: any) => row.yearIndex === 0 && row.day === 4,
);

console.log(JSON.stringify(out, null, 2));
