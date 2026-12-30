/**
 * Fixed-seed (seed 1) orientation probe:
 * - the 4-lot sales slice drops young-stock lots,
 * - a forced-to-front young-stock lot quotes 0/1¢,
 * - get_observation / get_herd_status omit per-herd weaned state,
 * - opportunities have no young-stock sale lever.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/46-calf-piglet-product-farmer/probes/probe-observation.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const s = createSession(run);
const st: any = s.run.state;
s.run = { ...s.run, state: { ...st, inventory: [
  { id: 'L-000A', productId: 'beef-calf', quantity: 2, unit: 'head', valueCents: 300000, grade: 'A', origin: { herdId: 'H-X', day: 0, yearIndex: 0 } },
  { id: 'L-000P', productId: 'piglet', quantity: 5, unit: 'head', valueCents: 25000, grade: 'A', origin: { herdId: 'H-Y', day: 0, yearIndex: 0 } },
  ...st.inventory,
] } } as any;

let r: any = await invokeTool(s, 'get_observation', {}, 'obs-1');
console.log('saleableLots:', JSON.stringify((r.data?.sales?.saleableLots ?? []).map((l: any) => ({ cropId: l.cropId, base: l.basePriceCentsPerUnit, net: l.netQuoteCentsPerUnit, spot: l.spotQuoteCentsPerUnit }))));
console.log('opportunities:', JSON.stringify((r.data?.opportunities ?? []).map((o: any) => ({ id: o.id, tool: o.tool }))));

// Per-herd weaned state
const s2run = await createRun({ seed: '1' });
const s2 = createSession(s2run);
const st2: any = s2.run.state;
s2.run = { ...s2.run, state: { ...st2, livestock: [...st2.livestock, { id: 'H-W', speciesId: 'beef_cow_calf', head: 6, valueCents: 900000, feedReserveKg: 0, feedReserveValueCents: 0, waterReserveL: 0, healthPct: 100, productUnits: 0, manureKg: 0, daysSinceBirth: 200, avgWeightKg: 150, weanedHead: 6 }] } } as any;
r = await invokeTool(s2, 'get_observation', {}, 'obs-2');
const body = JSON.stringify(r.data);
const idx = body.indexOf('weaned');
console.log('observation weaned context:', idx < 0 ? 'none' : body.slice(Math.max(0, idx - 60), idx + 90));
r = await invokeTool(s2, 'get_herd_status', { herdId: 'H-W' }, 'obs-3');
console.log('get_herd_status has weanedHead:', JSON.stringify(r.data?.herds?.[0] ?? {}).includes('weaned'));
console.log('get_herd_status keys:', Object.keys(r.data?.herds?.[0] ?? {}).join(','));
