import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';
const run = await createRun({ seed: '1' });
const session = createSession(run);
await invokeTool(session, 'buy_livestock', { species: 'broiler', head: 300 });
const base: any = (session.run.state as any).livestock.find((h:any)=>h.speciesId==='broiler');
const { purchaseOnFile: _p, ...clean } = base;
const results: any = {};
for (const [name, w] of Object.entries({ normal: 2.5, heavy: 5 })) {
  const herd = { ...clean, movements: [], avgWeightKg: w, healthPct: 95, conditionScore: 4, daysSinceBirth: 70 };
  const stagedRun = { ...run, state: { ...session.run.state, livestock: [herd] } };
  const s = createSession(stagedRun);
  const r: any = await invokeTool(s, 'send_to_processing', { herdId: herd.id, species: 'broiler', headCount: 10 });
  results[name] = { code: r.code, keys: Object.keys(r.data ?? {}), data: r.data && {
    reasons: r.data.reasons, deliveryAcceptance: r.data.deliveryAcceptance,
    payoutCents: r.data.payoutCents, welfareScore: r.data.welfareScore,
    payoutBasis: r.data.payoutBasis, avgWeightKg: r.data.avgWeightKg,
    enablingTool: r.data.enablingTool,
  }};
}
console.log(JSON.stringify(results, null, 2));
