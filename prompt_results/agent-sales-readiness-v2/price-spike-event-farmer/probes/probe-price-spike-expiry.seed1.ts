/**
 * Fixed-seed (seed 1) expiry probe: after an armed `price_spike` expires at
 * tick 12, does the spiked close remain quoted (and sellable) on day 4?
 * Handles reflection windows by closing them with end_day.
 * Run: bun prompt_results/agent-sales-readiness-v2/price-spike-event-farmer/probes/probe-price-spike-expiry.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const state = () => session.run.state as any;

(session.run as { state: any }).state = {
  ...session.run.state,
  inventory: [
    ...session.run.state.inventory,
    { id: 'L-EXP-1000', productId: 'corn', quantity: 1000, unit: 'bu', grade: 'US No. 1', valueCents: 1000 * 1000 },
  ],
};

const log: any[] = [];
const snap = (label: string) => ({
  label,
  clock: { ...state().clock },
  reflection: session.reflectionPhase,
  corn: state().market?.pricesCents?.corn,
  baseCorn: state().market?.basePricesCents?.corn,
  spikeMult: state().market?.spikeMultiplier,
  lastClose: state().market?.lastClose,
});

log.push(snap('opening'));
log.push({ arm: (await invokeTool(session, 'arm_disaster_campaign', { eventId: 'price_spike', startDay: 3 })).code });
await invokeTool(session, 'advance_one_day');
await invokeTool(session, 'advance_one_day');
log.push(snap('day3 morning'));

const step = async (label: string) => {
  if (session.reflectionPhase) {
    const closed = await invokeTool(session, 'end_day');
    log.push({ label: `${label} (closed reflection)`, code: closed.code, ...snap(label) });
  }
  const res = await invokeTool(session, 'end_phase');
  log.push({ label: `${label} end_phase`, code: res.code, ...snap(label) });
};

await step('d3 morning->afternoon');
await step('d3 afternoon->evening');
const eveningQuote = await invokeTool(session, 'get_spot_quote', { lotId: 'L-EXP-1000' });
log.push({ label: 'd3 evening quote', quote: eveningQuote.data });
await step('d3 evening->d4 morning');
log.push({ label: 'after d3 evening close', state: snap('d4 morning') });

for (let i = 0; i < 4; i++) {
  await step(`d4 step ${i}`);
  if (!session.reflectionPhase && state().clock.phase === 'evening') {
    const quote = await invokeTool(session, 'get_spot_quote', { lotId: 'L-EXP-1000' });
    log.push({ label: `d4 evening quote step ${i}`, quote: quote.data, state: snap('d4 evening') });
    break;
  }
}

const sale = await invokeTool(session, 'sell_spot', { crop: 'corn', lotId: 'L-EXP-1000', quantity: 100 });
log.push({
  label: 'post-expiry sale',
  sale: { code: sale.code, data: sale.data },
  state: snap('post sale'),
});

await invokeTool(session, 'advance_one_day');
log.push({ label: 'after advance_one_day to day5', state: snap('day5 morning') });

console.log(JSON.stringify(log, null, 2));
