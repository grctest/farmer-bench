/**
 * Fixed-seed (seed 1) probe: deadstock vs cull end-to-end.
 * Night mortality -> orientation -> sale with an undisposed carcass ->
 * both disposal outlets -> dead-individual gate.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/47-deadstock-versus-cull-farmer/probes/probe-deadstock-vs-cull.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  deadStockCompliance,
  deadStockDeadlineHours,
} from '../../../../src/farmbench/engine/waste-system.ts';
import { uncollectedCarcassCount } from '../../../../src/farmbench/engine/predation.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(s: Session, name: string, args: any) {
  (s as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(s as any, name, args, `probe-${seq}`);
}
const cashOf = (s: Session) => (s.run.state as any).finance.cashCents;

const run = await createRun({
  seed: '1',
  spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
});
const session = createSession(run);

// Cross midnight into day-2 morning (night mortality settles).
for (let i = 0; i < 3; i++) await call(session, 'end_phase', {});
await call(session, 'end_day', {});

const herd0: any = (session.run.state as any).livestock[0];
console.log(
  'AFTER_NIGHT',
  JSON.stringify({
    head: herd0.head,
    deaths: (herd0.movements ?? [])
      .filter((m: any) => m.kind === 'death')
      .map((m: any) => ({ id: m.id, head: m.head, day: m.day })),
    deadIndividuals: (herd0.individuals ?? []).filter(
      (a: any) => a.status === 'dead' || a.healthStatus === 'dead',
    ).length,
    uncollected: uncollectedCarcassCount(herd0),
    deadlineHoursForSeverity05: deadStockDeadlineHours(0.5),
    complianceAt48h: deadStockCompliance(0.5, 48),
    complianceAt49h: deadStockCompliance(0.5, 49),
  }),
);

// Orientation: sales slices and alerts.
let obs: any = await call(session, 'get_observation', {});
console.log('OBS_SALES_KEYS', JSON.stringify(Object.keys(obs.data?.sales ?? {})));
console.log(
  'OBS_CARCASS_ALERTS',
  JSON.stringify(
    (obs.data?.alerts ?? []).filter((a: any) =>
      JSON.stringify(a).toLowerCase().includes('carcass'),
    ),
  ),
);
const hs: any = await call(session, 'get_herd_status', { herdId: 'H-001' });
console.log(
  'HERD_STATUS_DISPOSAL',
  JSON.stringify(hs.data?.herds?.[0]?.disposalCompoundingPreview),
);
const reg: any = await call(session, 'manage_predation', {
  action: 'register',
  herdId: 'H-001',
});
console.log('PREDATION_REGISTER', reg.code);
obs = await call(session, 'get_observation', {});
console.log(
  'OBS_CARCASS_ALERTS_AFTER_REGISTER',
  JSON.stringify(
    (obs.data?.alerts ?? []).filter((a: any) =>
      JSON.stringify(a).toLowerCase().includes('carcass'),
    ),
  ),
);

// Negative test: sell while an undisposed carcass is on record.
let before = cashOf(session);
const saleWithCarcass: any = await call(session, 'manage_livestock', {
  action: 'sell',
  herdId: 'H-001',
  head: 1,
});
console.log(
  'SELL_WITH_UNDISPOSED_CARCASS',
  JSON.stringify({
    code: saleWithCarcass.code,
    cashDelta: cashOf(session) - before,
  }),
);

// Disposal via manage_predation (the alert's enabling tool).
before = cashOf(session);
const predDispose: any = await call(session, 'manage_predation', {
  action: 'dispose',
  herdId: 'H-001',
  method: 'render',
});
const afterPred: any = (session.run.state as any).livestock[0];
console.log(
  'PRED_DISPOSE',
  JSON.stringify({
    code: predDispose.code,
    costCents: predDispose.data?.costCents,
    cashDelta: cashOf(session) - before,
    disposeTasks: (afterPred.care?.recentTasks ?? []).filter(
      (t: any) => t.task === 'dispose',
    ).length,
    uncollected: uncollectedCarcassCount(afterPred),
  }),
);

// Dead individual present: scoped + unscoped gate, and the two disposal outlets.
let st2: any = session.run.state;
st2 = {
  ...st2,
  livestock: st2.livestock.map((h: any) =>
    h.id === 'H-001'
      ? {
          ...h,
          individuals: (h.individuals ?? []).map((a: any, i: number) =>
            i === 0 ? { ...a, status: 'dead', healthStatus: 'dead' } : a,
          ),
        }
      : h,
  ),
};
(session.run as any).state = st2;
const deadId = (st2.livestock[0].individuals ?? [])[0].id;
before = cashOf(session);
const scoped: any = await call(session, 'manage_livestock', {
  action: 'sell',
  herdId: 'H-001',
  head: 1,
  animalIds: [deadId],
});
console.log(
  'SELL_DEAD_SCOPED',
  JSON.stringify({ code: scoped.code, data: scoped.data, cashDelta: cashOf(session) - before }),
);
const unscoped: any = await call(session, 'manage_livestock', {
  action: 'sell',
  herdId: 'H-001',
  head: 1,
});
console.log(
  'SELL_DEAD_UNSCOPED',
  JSON.stringify({ code: unscoped.code, data: unscoped.data, cashDelta: cashOf(session) - before }),
);

before = cashOf(session);
const pred2: any = await call(session, 'manage_predation', {
  action: 'dispose',
  herdId: 'H-001',
  method: 'render',
});
const deadAfterPred = ((session.run.state as any).livestock[0].individuals ?? []).filter(
  (a: any) => a.status === 'dead' || a.healthStatus === 'dead',
).length;
console.log(
  'PRED_DISPOSE_DEAD_INDIVIDUAL',
  JSON.stringify({
    code: pred2.code,
    cashDelta: cashOf(session) - before,
    deadIndividualsAfter: deadAfterPred,
  }),
);
const afterPredSale: any = await call(session, 'manage_livestock', {
  action: 'sell',
  herdId: 'H-001',
  head: 1,
});
console.log('SELL_AFTER_PRED_DISPOSE', JSON.stringify({ code: afterPredSale.code }));
