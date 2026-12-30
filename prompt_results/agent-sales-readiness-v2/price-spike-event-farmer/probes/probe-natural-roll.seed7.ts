/**
 * Contrast probe: seed 7 is the first seed in 1..40 whose exact events-stream
 * draw rolls `price_spike` in the opening year (day 24, night). It walks the
 * public dispatcher to day 25 evening, observes the event, and sells into the
 * engine-derived close. No state is fabricated except one saleable corn lot.
 * Run: bun prompt_results/agent-sales-readiness-v2/price-spike-event-farmer/probes/probe-natural-roll.seed7.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '7' });
const session = createSession(run);
const state = () => session.run.state as any;

(session.run as { state: any }).state = {
  ...session.run.state,
  inventory: [
    ...session.run.state.inventory,
    { id: 'L-NAT-1000', productId: 'corn', quantity: 1000, unit: 'bu', grade: 'US No. 1', valueCents: 1000 * 1000 },
  ],
};

const log: any[] = [];
for (let day = 0; day < 25; day += 1) {
  await invokeTool(session, 'advance_one_day');
  const spikes = state().events.filter((e: any) => e.eventId === 'price_spike');
  if (spikes.length > 0) {
    log.push({
      day: state().clock.day,
      phase: state().clock.phase,
      spikes,
      corn: state().market?.pricesCents?.corn,
      baseCorn: state().market?.basePricesCents?.corn,
      spikeMult: state().market?.spikeMultiplier,
    });
  }
}

// At day 25 morning the event should still be active/expired depending on roll.
const events = await invokeTool(session, 'get_events', {});
const market = await invokeTool(session, 'get_market_prices', {});
const obs = await invokeTool(session, 'get_observation', {});
const input = await invokeTool(session, 'get_input_market', {});
const quote = await invokeTool(session, 'get_spot_quote', { lotId: 'L-NAT-1000' });

// Move to evening (sell window) if the event is still live.
await invokeTool(session, 'end_phase');
await invokeTool(session, 'end_phase');
const eveningState = {
  clock: { ...state().clock },
  corn: state().market?.pricesCents?.corn,
  baseCorn: state().market?.basePricesCents?.corn,
  spikeMult: state().market?.spikeMultiplier,
  lastClose: state().market?.lastClose,
};
const eveningQuote = await invokeTool(session, 'get_spot_quote', { lotId: 'L-NAT-1000' });
const cashBefore = accountBalanceCents(state().ledger, 'cash');
const sale = await invokeTool(session, 'sell_spot', { crop: 'corn', lotId: 'L-NAT-1000', quantity: 100 });
const cashAfter = accountBalanceCents(state().ledger, 'cash');

console.log(
  JSON.stringify(
    {
      seed: '7',
      spikesSeen: log,
      atDay25Morning: {
        events: events.data,
        market: {
          spikeMultiplier: (market.data as any)?.spikeMultiplier,
          baseCorn: (market.data as any)?.basePricesCents?.corn,
          corn: (market.data as any)?.pricesCents?.corn,
        },
        inputEvents: (input.data as any)?.marketStatus?.events,
        obsEventAlerts: (obs.data?.alerts ?? []).filter((a: any) => a.kind === 'event' && String(a.id).startsWith('event:')).map((a: any) => a.id),
        quote: quote.data,
      },
      day25Evening: eveningState,
      eveningQuote: eveningQuote.data,
      sale: { code: sale.code, data: sale.data },
      cashDeltaCents: cashAfter - cashBefore,
    },
    null,
    2,
  ),
);
