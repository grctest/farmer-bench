/**
 * Fixed-seed (seed 1) probe of cull discoverability:
 * the bounded sales slice prunes `culls`, the opportunity points at
 * send_to_processing, get_herd_status omits cull class/age, and
 * get_cull_quote ignores state class/condition.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/45-cull-cow-sale-farmer/probes/probe-observation.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { buildSalesObservationSlices } from '../../../../src/farmbench/engine/observe-views.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(s: Session, name: string, args: any) {
  (s as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(s, name, args, `cull-obs-${seq}`);
}

const run = await createRun({ seed: '1' });
const session = createSession(run);
const herd = {
  id: 'H-D9', speciesId: 'dairy_cow', head: 5, valueCents: 350000,
  feedReserveKg: 0, feedReserveValueCents: 0, waterReserveL: 0,
  healthPct: 100, productUnits: 0, manureKg: 0, daysSinceBirth: 400,
  avgWeightKg: 650, conditionScore: 2, scc: 900, lactationDay: 120,
};
session.run = {
  ...session.run,
  state: { ...session.run.state, livestock: [...session.run.state.livestock, herd] },
} as any;
const state = session.run.state as any;

const bounded: any = buildSalesObservationSlices(state);
const unbounded: any = buildSalesObservationSlices(state, false);
console.log('bounded sales keys:', Object.keys(bounded ?? {}).join(','));
console.log('bounded has culls:', bounded?.culls !== undefined);
console.log('unbounded length:', JSON.stringify(unbounded).length, 'unbounded has culls:', unbounded?.culls !== undefined);
console.log('unbounded culls:', JSON.stringify(unbounded?.culls));

const obs: any = await call(session, 'get_observation', {});
console.log('get_observation sales.culls:', JSON.stringify(obs.data?.sales?.culls));
console.log('opportunities:', JSON.stringify(obs.data?.opportunities?.map((o: any) => ({ id: o.id, tool: o.tool, requires: o.requires }))));

const hs: any = await call(session, 'get_herd_status', { herdId: 'H-D9' });
const h = hs.data?.herds?.find((x: any) => x.herdId === 'H-D9') ?? {};
console.log('herd keys:', Object.keys(h).join(','));
console.log('herd has cullClass:', h.cullClass !== undefined, 'has daysSinceBirth:', h.daysSinceBirth !== undefined);

const q: any = await call(session, 'get_cull_quote', { herdId: 'H-D9' });
console.log('get_cull_quote:', JSON.stringify(q.data));
const q2: any = await call(session, 'get_cull_quote', { herdId: 'H-D9', cullClass: 'dairy_cow' });
console.log('get_cull_quote explicit class:', JSON.stringify(q2.data));
