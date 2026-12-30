/**
 * Seed-1 probe: every observation slice acted on in probes 1-5 settles real
 * state (cash, reserves, scheduled deliveries, workforce), not a notice-only
 * result.
 * Run: bun prompt_results/agent-extra-readiness/observability/observation-surface-farmer/probes/probe-08-settlement-effects.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);
const st = () => (session as any).run.state;
const herd = () => st().livestock.find((h: any) => h.id === 'H-001');

const snapshot = () => ({
  cashCents: st().finance.cashCents,
  feedReserveKg: herd().feedReserveKg,
  waterReserveL: herd().waterReserveL,
  ledgerPostings: st().ledger?.postings?.length ?? 0,
  scheduled: (st().scheduled ?? []).length,
  workers: (st().labour?.workers ?? []).filter((w: any) => w.employed).length,
});

const before = snapshot();
const feed = await invokeTool(session, 'husbandry_task', { herdId: 'H-001', task: 'feed' });
const afterFeed = snapshot();
const water = await invokeTool(session, 'husbandry_task', { herdId: 'H-001', task: 'water' });
const afterWater = snapshot();
const order = await invokeTool(session, 'order_input', { product: 'layer-ration', quantity: 10 });
const afterOrder = snapshot();
const hire = await invokeTool(session, 'hire_worker', { workerId: 'W-1', role: 'operator', hourlyWageCents: 1800 });
const afterHire = snapshot();

console.log(JSON.stringify({
  seed,
  feed: { ok: feed.ok, code: feed.code },
  water: { ok: water.ok, code: water.code },
  order: { ok: order.ok, code: order.code, dueDay: (order.data as any)?.dueDay },
  hire: { ok: hire.ok, code: hire.code, id: (hire.data as any)?.id },
  snapshots: { before, afterFeed, afterWater, afterOrder, afterHire },
}, null, 2));
