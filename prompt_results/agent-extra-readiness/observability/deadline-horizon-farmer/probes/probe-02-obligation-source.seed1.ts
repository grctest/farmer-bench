/**
 * Seed-1 probe: trace upcomingObligationItems inside its window and compare
 * the obligation sources present in a fresh seed-1 run.
 * Run: bun prompt_results/agent-extra-readiness/observability/deadline-horizon-farmer/probes/probe-02-obligation-source.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);
const st: any = (session as any).run.state;

const d30: any = await invokeTool(session, 'get_upcoming_obligations', {});
const d365: any = await invokeTool(session, 'get_upcoming_obligations', { horizonDays: 365 });
const d1: any = await invokeTool(session, 'get_upcoming_obligations', { horizonDays: 1 });

console.log(JSON.stringify({
  seed,
  stateSources: {
    obligations: (st.obligations ?? []).length,
    scheduledCount: (st.scheduled ?? []).length,
    scheduledKinds: [...new Set((st.scheduled ?? []).map((s: any) => s.kind))],
    leases: (st.leases?.agreements ?? []).map((l: any) => ({ id: l.leaseId, installments: l.installments, noticeDay: l.noticeDay, renewalDay: l.renewalDay, terminated: l.terminated })),
    termLoans: (st.finance?.termLoans ?? []).length,
    policies: (st.insurance?.policies ?? []).length,
    wagesPayableCents: st.labour?.wagesPayableCents ?? 0,
  },
  tool: {
    horizon1: { horizonDays: d1.data?.horizonDays, itemCount: d1.data?.items?.length, items: d1.data?.items },
    horizon30: { horizonDays: d30.data?.horizonDays, itemCount: d30.data?.items?.length, totalCents: d30.data?.totalCents, kinds: [...new Set((d30.data?.items ?? []).map((i: any) => i.kind))], items: d30.data?.items },
    horizon365: { horizonDays: d365.data?.horizonDays, itemCount: d365.data?.items?.length, totalCents: d365.data?.totalCents, kinds: [...new Set((d365.data?.items ?? []).map((i: any) => i.kind))] },
  },
}, null, 2));
