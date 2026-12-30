/**
 * Seed-1 probe (stage 6 / currency reconciliation): does `financeDelta` equal
 * the exact before/after `buildObservation` finance fields (cash, debt,
 * operating line, NAV)?
 * Run: bun prompt_results/agent-extra-readiness/observability/observation-delta-integrity/probes/probe-06-currency-reconciliation.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';
import {
  createSession,
  invokeTool,
  sessionState,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);

const engineBefore: any = buildObservation(sessionState(session));
const before: any = await invokeTool(session, 'get_observation', {});
await invokeTool(session, 'order_input', { product: 'seed-corn', quantity: 400 });
await invokeTool(session, 'start_work_order', { fieldId: 'F-001', operation: 'till' });
const delta: any = await invokeTool(session, 'get_observation', { mode: 'delta' });
const after: any = await invokeTool(session, 'get_observation', {});
const engineAfter: any = buildObservation(sessionState(session));

const d = delta.data ?? {};
const financialKeys = ['cashCents', 'debtCents', 'operatingLineCents', 'navCents'] as const;
const expected: Record<string, number | null> = {};
const matches: Record<string, boolean> = {};
for (const key of financialKeys) {
  const b = before.data?.finance?.[key];
  const a = after.data?.finance?.[key];
  const deltaValue = d.financeDelta?.[key];
  const expectedDelta = typeof b === 'number' && typeof a === 'number' ? a - b : null;
  expected[key] = expectedDelta;
  matches[key] = expectedDelta === null
    ? deltaValue === undefined
    : expectedDelta === 0
      ? deltaValue === undefined || deltaValue === 0
      : deltaValue === expectedDelta;
}

console.log(JSON.stringify({
  seed,
  beforeFinance: before.data?.finance,
  afterFinance: after.data?.finance,
  engineBeforeFinance: engineBefore.finance,
  engineAfterFinance: engineAfter.finance,
  dispatcherMatchesEngine: {
    before: JSON.stringify(before.data?.finance) === JSON.stringify(engineBefore.finance),
    after: JSON.stringify(after.data?.finance) === JSON.stringify(engineAfter.finance),
  },
  publishedFinanceDelta: d.financeDelta,
  expectedFinanceDeltaFromFullViews: expected,
  matches,
  allMatch: Object.values(matches).every(Boolean),
  topLevelCashCentsBefore: before.data?.cashCents,
  topLevelCashCentsAfter: after.data?.cashCents,
}, null, 2));
