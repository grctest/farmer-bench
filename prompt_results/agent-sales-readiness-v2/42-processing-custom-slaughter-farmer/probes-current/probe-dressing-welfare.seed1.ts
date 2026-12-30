import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
await invokeTool(session, 'buy_livestock', { species: 'feedlot', head: 4 });
const base: any = (session.run.state as any).livestock.find((h:any)=>h.speciesId==='feedlot');
const { purchaseOnFile: _p, ...clean } = base;
const stage = (patch: any) => ({ ...clean, movements: [], ...patch });

const scenarios: any = {
  healthy: stage({ avgWeightKg: 600, healthPct: 95, conditionScore: 4 }),
  poor: stage({ avgWeightKg: 600, healthPct: 75, conditionScore: 2.5 }),
  badWeight: stage({ avgWeightKg: 10, healthPct: 95, conditionScore: 4 }),
};
const results: any = {};
for (const [name, herd] of Object.entries(scenarios)) {
  const stagedRun = { ...run, state: { ...session.run.state, livestock: [herd as any] } };
  const s = createSession(stagedRun);
  const r: any = await invokeTool(s, 'send_to_processing', { herdId: (herd as any).id, species: 'feedlot', headCount: 4 });
  results[name] = { code: r.code, data: r.data && {
    payoutCents: r.data.payoutCents, basePayoutCents: r.data.basePayoutCents,
    payoutBasis: r.data.payoutBasis, carcassGrade: r.data.carcassGrade, gradeMultiplier: r.data.gradeMultiplier,
    welfareScore: r.data.welfareScore, welfareMultiplier: r.data.welfareMultiplier,
    welfareBasePayoutCents: r.data.welfareBasePayoutCents,
    transportPayoutMultiplier: r.data.transportPayoutMultiplier,
    effectiveHead: r.data.effectiveHead, removedValueCents: r.data.removedValueCents,
    deliveryAcceptance: r.data.deliveryAcceptance, reasons: r.data.reasons, avgWeightKg: r.data.avgWeightKg,
  } };
}
console.log(JSON.stringify(results, null, 2));
