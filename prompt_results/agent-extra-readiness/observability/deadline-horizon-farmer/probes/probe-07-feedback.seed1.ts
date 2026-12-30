/**
 * Seed-1 probe: once an obligation is discharged, does the deadline slice
 * update? Runs one real simulated day (day 1 -> day 2, with the Night pass) and
 * checks the lease-rent payable row clears.
 * Run: bun prompt_results/agent-extra-readiness/observability/deadline-horizon-farmer/probes/probe-07-feedback.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run) as any;
const idsAnd = async () => {
  const o: any = await invokeTool(session, 'get_observation', {});
  const d = o.data ?? {};
  return {
    day: d.day,
    phase: d.phase,
    deadlineIds: (d.deadlines ?? []).map((x: any) => x.id),
    leaseRentRows: (d.deadlines ?? []).filter((x: any) => x.kind === 'lease_rent').map((x: any) => ({ id: x.id, daysUntil: x.daysUntil, amountCents: x.amountCents })),
    cashCents: d.cashCents,
  };
};

const trace: any[] = [];
trace.push({ step: 'day1 morning', ...(await idsAnd()) });
for (let i = 0; i < 3; i++) {
  const r: any = await invokeTool(session, 'end_phase');
  trace.push({ step: `end_phase#${i + 1} ok=${r.ok} code=${r.code}`, ...(await idsAnd()) });
}
const st = session.run.state;
console.log(JSON.stringify({
  seed,
  trace,
  ledgerLeaseKeys: (st.ledger?.postings ?? []).flatMap((p: any) => (p.onceKey ?? '').includes('lease-rent') ? [p.onceKey] : []),
  cashAfter: st.finance?.cashCents,
}, null, 2));
