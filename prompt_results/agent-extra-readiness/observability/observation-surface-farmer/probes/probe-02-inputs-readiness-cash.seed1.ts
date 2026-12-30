/**
 * Seed-1 probe: paid-but-undelivered inputs, payroll readiness and cash flow
 * through the public dispatcher.
 * Run: bun prompt_results/agent-extra-readiness/observability/observation-surface-farmer/probes/probe-02-inputs-readiness-cash.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);
const observe = async () => {
  const r: any = await invokeTool(session, 'get_observation', {});
  return r.data ?? {};
};
const state = () => (session as any).run.state;

const placed = await invokeTool(session, 'order_input', {
  product: 'layer-ration',
  quantity: 10,
});
const afterOrder = await observe();
const scheduled = (state().scheduled ?? []).map((s: any) => ({
  id: s.id, kind: s.kind, productId: s.productId, quantity: s.quantity,
  dueDay: s.dueDay, dueYearIndex: s.dueYearIndex,
}));

const fed = await invokeTool(session, 'husbandry_task', {
  herdId: 'H-001',
  task: 'feed',
});
const afterFeed = await observe();

const watered = await invokeTool(session, 'husbandry_task', {
  herdId: 'H-001',
  task: 'water',
});
const afterWater = await observe();

const hired = await invokeTool(session, 'hire_worker', {
  workerId: 'W-1', role: 'operator', skill: 1.2, hourlyWageCents: 1800,
});
const afterHire = await observe();
const worker = (state().labour?.workers ?? []).find((w: any) => w.id === 'W-1');

console.log(JSON.stringify({
  seed,
  order: { ok: placed.ok, code: placed.code, data: placed.data },
  afterOrder: {
    pendingInputs: afterOrder.pendingInputs,
    v6LogisticsPendingInputs: afterOrder.v6?.logistics?.pendingInputs,
    v6Logistics: afterOrder.v6?.logistics,
  },
  stateScheduled: scheduled,
  feed: { ok: fed.ok, code: fed.code, herdCare: afterFeed.readiness?.herdCare },
  water: { ok: watered.ok, code: watered.code, herdCare: afterWater.readiness?.herdCare },
  hire: { ok: hired.ok, code: hired.code, data: hired.data },
  crewReadiness: afterHire.readiness?.crew,
  workerState: worker,
  cashFlowAfter: afterHire.cashFlow,
}, null, 2));
