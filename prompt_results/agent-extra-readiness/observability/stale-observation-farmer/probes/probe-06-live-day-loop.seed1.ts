/**
 * Seed-1 probe: a short live dispatcher loop (no clock injection) that orders
 * imagery on day 1 and walks the clock to the expiry boundary through the
 * public phase/sleep tools, recording freshness and alerts at each step.
 * NOTE: advancing 15 simulated days costs ~90 s; not a full year.
 * Run: bun prompt_results/agent-extra-readiness/observability/stale-observation-farmer/probes/probe-06-live-day-loop.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool, sessionState } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);

const order: any = await invokeTool(session, 'order_imagery', { fieldId: 'F-001', productId: 'satellite_ndvi' });
const rows: any[] = [];

const snapshot = async (label: string, via: string, code: string) => {
  const st: any = sessionState(session);
  const status: any = await invokeTool(session, 'get_imagery_status', {});
  const o = (status.data?.orders ?? [])[0] ?? null;
  rows.push({
    label,
    via,
    code,
    clock: { yearIndex: st.clock.yearIndex, day: st.clock.day, phase: st.clock.phase, ticks: st.clock.ticks },
    daysToExpiry: o?.daysToExpiry ?? null,
    fresh: o?.fresh ?? null,
    staleCount: status.data?.stale ?? null,
    expiringSoonCount: status.data?.expiringSoon ?? null,
    alert: (status.data?.alerts ?? [])[0] ?? null,
    cashCents: st.finance.cashCents,
  });
};

await snapshot('day1 ordered', 'order_imagery', order.code);

let r: any = await invokeTool(session, 'advance_one_day', {});
await snapshot('after advance_one_day', 'advance_one_day', r.code);

r = await invokeTool(session, 'end_phase', { wake_in_days: 11, interrupt: 'none' });
await snapshot('after end_phase wake 11', 'end_phase', r.code);

while (true) {
  const st: any = sessionState(session);
  if (st.clock.day >= 16) break;
  r = await invokeTool(session, 'advance_one_day', {});
  await snapshot(`after advance_one_day (day ${st.clock.day + 1})`, 'advance_one_day', r.code);
  if (sessionState(session).clock.day > 16) break;
}

console.log(JSON.stringify({ seed, orderId: order.data?.orderId, orderCostCents: order.data?.costCents, rows }, null, 2));
