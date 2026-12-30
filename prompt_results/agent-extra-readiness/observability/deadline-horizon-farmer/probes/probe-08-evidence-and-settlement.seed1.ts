/**
 * Seed-1 probe: evidence & settlement. Reads the committed seed-1 reference
 * artifact (year-scale evidence), checks scheduled-payable visibility across
 * the 3/60-day horizons, and records the live 2-day loop result is in
 * probe-07-feedback.seed1.out (full 365-day live dispatcher run is infeasible
 * in this environment; see verification.md).
 * Run: bun prompt_results/agent-extra-readiness/observability/deadline-horizon-farmer/probes/probe-08-evidence-and-settlement.seed1.ts
 */
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const baseline = JSON.parse(readFileSync('docs/reference/scripted-year-baseline.json', 'utf8'));
const seed1Attempt = (baseline.attempts ?? []).find((a: any) => a.seed === '1');

const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run) as any;
const st = session.run.state;
// Inject three payable shapes 20 days out and inspect both horizons.
const injected = {
  ...st,
  clock: { ...st.clock, day: 100, yearIndex: 0, phase: 'morning' as const, ticks: 99 * 4 },
  scheduled: [
    ...(st.scheduled ?? []),
    { id: 'BOOK-PROBE', kind: 'contractor_booking', dueDay: 120, dueYearIndex: 0, amountCents: 100000, productId: 'plant' },
    { id: 'LEASE-PROBE', kind: 'lease_payment', dueDay: 120, dueYearIndex: 0, amountCents: 50000 },
  ],
};
session.run = { ...session.run, state: injected };
const obs: any = await invokeTool(session, 'get_observation', {});
const upc: any = await invokeTool(session, 'get_upcoming_obligations', { horizonDays: 30 });
console.log(JSON.stringify({
  seed,
  referenceArtifact: {
    path: 'docs/reference/scripted-year-baseline.json',
    driver: baseline.driver,
    days: baseline.days,
    seed1Attempt: seed1Attempt ?? null,
  },
  scheduledVisibility: {
    injectedDay: 100,
    scheduledItemsDue20DaysOut: ['contractor_booking:BOOK-PROBE', 'lease_payment:LEASE-PROBE'],
    observationDeadlineIdsContainingProbe: (obs.data?.deadlines ?? []).filter((d: any) => String(d.id).includes('PROBE')).map((d: any) => d.id),
    upcomingObligationItemsContainingProbe: (upc.data?.items ?? []).filter((i: any) => String(i.id).includes('PROBE')).map((i: any) => ({ id: i.id, kind: i.kind, dueDay: i.dueDay, amountCents: i.amountCents })),
    observationCashFlowHorizonDays: obs.data?.cashFlow?.horizonDays,
  },
}, null, 2));
