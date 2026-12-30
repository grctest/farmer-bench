/**
 * Seed-1 probe: drive two simulated days through the public `end_phase` and
 * `end_day` tools and confirm `get_observation` refreshes every phase.
 * Run: bun prompt_results/agent-extra-readiness/observability/observation-surface-farmer/probes/probe-05-phase-loop.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { canonicalHash } from '../../../../../src/farmbench/core/canonical.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);
const observe = async () => {
  const r: any = await invokeTool(session, 'get_observation', {});
  const d = r.data ?? {};
  return {
    ok: r.ok,
    phase: d.phase,
    day: d.day,
    tick: d.tick,
    hash: canonicalHash(JSON.parse(JSON.stringify({
      phase: d.phase, day: d.day, tick: d.tick,
      pendingInputs: d.pendingInputs, herdCare: d.readiness?.herdCare,
      cashFlow: d.cashFlow, domains: d.domains,
    }))),
    pendingInputs: d.pendingInputs?.length ?? null,
    herdCareDue: d.readiness?.herdCare?.map((h: any) => ({ id: h.herdId, due: h.due, dueDay: h.dueDay })),
    cashCents: d.cashCents,
  };
};

const trace: unknown[] = [];
trace.push({ step: 'start', obs: await observe() });

await invokeTool(session, 'order_input', { product: 'layer-ration', quantity: 10 });
trace.push({ step: 'after order_input', obs: await observe() });

await invokeTool(session, 'end_phase');
trace.push({ step: 'end_phase->afternoon', obs: await observe() });
await invokeTool(session, 'end_phase');
trace.push({ step: 'end_phase->evening', obs: await observe() });
await invokeTool(session, 'end_phase');
trace.push({ step: 'end_phase->night', obs: await observe() });
await invokeTool(session, 'end_phase');
trace.push({ step: 'end_phase->next morning', obs: await observe() });
await invokeTool(session, 'end_phase');
trace.push({ step: 'end_phase->afternoon day2', obs: await observe() });

console.log(JSON.stringify({ seed, trace }, null, 2));
