/**
 * Seed-1 probe (stage 8 / evidence and settlement): does a cash movement in
 * the delta carry posting evidence that reconciles, and what happens to
 * noticeCountDelta / changes.notices when the 100-notice cap binds?
 *
 * Part A uses the live public tool calls. Part B uses a seeded state fixture
 * (state.notices extended with synthetic passive notices) to exercise the
 * capped slice, not a tool-produced mutation.
 * Run: bun prompt_results/agent-extra-readiness/observability/observation-delta-integrity/probes/probe-08-evidence-and-settlement.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
  sessionState,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();

// Part A: live public tools — posting evidence vs financeDelta.cashCents.
const runA = await createRun({ seed, catalog });
const sessionA = createSession(runA);
await invokeTool(sessionA, 'get_observation', {});
await invokeTool(sessionA, 'order_input', { product: 'seed-corn', quantity: 400 });
const deltaA: any = await invokeTool(sessionA, 'get_observation', { mode: 'delta' });
const cashPostings = (deltaA.data?.changes?.postings?.added ?? []).flatMap((p: any) =>
  (p.entries ?? [])
    .filter((e: any) => e.accountId === 'cash')
    .map((e: any) => (e.direction === 'credit' ? -e.amountCents : e.amountCents)),
);
const postingCashSum = cashPostings.reduce((a: number, b: number) => a + b, 0);

// Part B: capped notice slice fixture.
const runB = await createRun({ seed, catalog });
const sessionB = createSession(runB);
const stB: any = sessionState(sessionB);
const previousNotices = Array.from({ length: 105 }, (_, i) => ({
  id: `N-${String(i + 1).padStart(3, '0')}`,
  day: 1,
  yearIndex: 0,
  phase: 'morning',
  code: 'CAP_PROBE',
  message: `synthetic passive notice ${i + 1}`,
}));
sessionB.run.state = { ...sessionB.run.state, notices: previousNotices } as any;
const capBaseline: any = await invokeTool(sessionB, 'get_observation', {});
// Case 1: append a notice (enters the tail slice, evicts the first).
sessionB.run.state = {
  ...sessionB.run.state,
  notices: [...sessionB.run.state.notices, { id: 'N-106', day: 1, yearIndex: 0, phase: 'morning', code: 'CAP_PROBE', message: 'appended notice' }],
} as any;
const capDeltaAppend: any = await invokeTool(sessionB, 'get_observation', { mode: 'delta' });
// Reset fixture for case 2: prepend a notice (does not enter the tail slice).
const runC = await createRun({ seed, catalog });
const sessionC = createSession(runC);
const stC: any = sessionState(sessionC);
sessionC.run.state = { ...sessionC.run.state, notices: previousNotices } as any;
await invokeTool(sessionC, 'get_observation', {});
sessionC.run.state = {
  ...sessionC.run.state,
  notices: [{ id: 'A-000', day: 1, yearIndex: 0, phase: 'morning', code: 'CAP_PROBE', message: 'prepended notice' }, ...sessionC.run.state.notices],
} as any;
const capDeltaPrepend: any = await invokeTool(sessionC, 'get_observation', { mode: 'delta' });

const summarizeDelta = (d: any) => ({
  noticeCountDelta: d?.noticeCountDelta ?? null,
  noticesDroppedDelta: d?.noticesDroppedDelta ?? null,
  hasChangesNotices: 'notices' in (d?.changes ?? {}),
  added: (d?.changes?.notices?.added ?? []).map((n: any) => n.id),
  removed: d?.changes?.notices?.removedIds ?? [],
});

console.log(JSON.stringify({
  seed,
  partA: {
    financeDelta: deltaA.data?.financeDelta,
    cashPostings,
    postingCashSum,
    reconciles: postingCashSum === deltaA.data?.financeDelta?.cashCents,
    postingMemo: (deltaA.data?.changes?.postings?.added ?? []).map((p: any) => p.memo),
  },
  partB: {
    baseline: {
      noticeCount: capBaseline.data?.noticeCount,
      visible: (capBaseline.data?.notices ?? []).length,
      noticesDropped: capBaseline.data?.noticesDropped,
    },
    appendVisibleNotice: summarizeDelta(capDeltaAppend.data),
    prependInvisibleNotice: summarizeDelta(capDeltaPrepend.data),
  },
}, null, 2));
