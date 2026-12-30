/**
 * Seed-1 probe: year-scale evidence for imagery freshness. Reads the committed
 * seed-1 reference artifact, checks whether any imagery/soil/sensor mechanic
 * scenario exists, checks determinism across two seed-1 runs, and checks
 * whether staleness is persisted or purely derived from the clock.
 * Run: bun prompt_results/agent-extra-readiness/observability/stale-observation-farmer/probes/probe-07-evidence-settlement.seed1.ts
 */
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const artifact = JSON.parse(readFileSync('docs/reference/scripted-year-baseline.json', 'utf8'));
const seedAttempt = (artifact.attempts ?? []).find((a: any) => a.seed === seed) ?? null;
const scenarioNames = [...new Set((artifact.mechanicScenarios ?? []).map((s: any) => s.scenario))];

const runOrder = async () => {
  const catalog = await loadCatalogBundle();
  const run = await createRun({ seed, catalog });
  const session = createSession(run);
  const order: any = await invokeTool(session, 'order_imagery', { fieldId: 'F-001', productId: 'satellite_ndvi' });
  const status: any = await invokeTool(session, 'get_imagery_status', {});
  const st: any = (session as any).run.state;
  const persisted = (st.extendedSystems?.imagery?.orders ?? [])[0];
  return { order, o: status.data?.orders?.[0], persisted, keys: Object.keys(persisted ?? {}) };
};
const runA = await runOrder();
const runB = await runOrder();

// Does a clock change alone change persisted state (no settlement event)?
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run) as any;
await invokeTool(session, 'order_imagery', { fieldId: 'F-001', productId: 'satellite_ndvi' });
const beforeState = session.run.state;
const injected = {
  ...beforeState,
  clock: { ...beforeState.clock, day: 20, ticks: 76 },
};
session.run = { ...session.run, state: injected };
const afterObs: any = await invokeTool(session, 'get_observation', {});
const afterState = session.run.state;

console.log(JSON.stringify({
  seed,
  committedReference: {
    path: 'docs/reference/scripted-year-baseline.json',
    seed1Attempt: seedAttempt,
    mechanicScenarioNames: scenarioNames,
    imageryOrSensorScenarios: scenarioNames.filter((n: string) => /imagery|sensor|scout|advice/.test(String(n))),
  },
  determinism: {
    orderA: runA.o ? { confidence: runA.o.confidence, values: runA.o.values, expiresAt: runA.o.expiresAt } : null,
    orderB: runB.o ? { confidence: runB.o.confidence, values: runB.o.values, expiresAt: runB.o.expiresAt } : null,
    identical: JSON.stringify(runA.o?.values) === JSON.stringify(runB.o?.values) &&
      runA.o?.confidence === runB.o?.confidence,
  },
  persistedReadingShape: {
    keys: runA.keys,
    hasStaleFlag: runA.keys.includes('stale'),
    hasValidUntilYearIndex: runA.keys.includes('validUntilYearIndex'),
  },
  clockDerivedOnly: {
    stateUnchangedByClockMove: JSON.stringify(beforeState.extendedSystems?.imagery?.orders) ===
      JSON.stringify(afterState.extendedSystems?.imagery?.orders),
    observationAfterDay20: (afterObs.data?.fields ?? []).find((f: any) => f.id === 'F-001')?.imagery ?? null,
    alertsAfterDay20: (afterObs.data?.alerts ?? []).filter((a: any) => String(a.id).startsWith('imagery:')),
  },
}, null, 2));
