/**
 * Seed-1 probe (stage 2 / baseline view): capture the before observation on
 * day 1 and confirm notice/work-order counts + cash, debt, operating line and
 * NAV are present in the published observation.
 * Run: bun prompt_results/agent-extra-readiness/observability/observation-delta-integrity/probes/probe-02-baseline-view.seed1.ts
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
const run = await createRun({ seed, catalog });
const session = createSession(run);

const baseline: any = await invokeTool(session, 'get_observation', {});
const data = baseline.data;
const state = sessionState(session);

console.log(JSON.stringify({
  seed,
  ok: baseline.ok,
  code: baseline.code,
  clock: state.clock,
  baseline: {
    noticeCount: data?.noticeCount,
    noticesLen: (data?.notices ?? []).length,
    noticesDropped: data?.noticesDropped ?? null,
    workOrderCount: data?.workOrderCount,
    workOrdersLen: (data?.workOrders ?? []).length,
    finance: data?.finance,
    cashCentsTopLevel: data?.cashCents,
    hasNavBasis: data?.navBasis ?? null,
    // Cross-check the published finance fields against persisted state.
    stateFinance: {
      cashCents: state.finance.cashCents,
      debtCents: state.finance.debtCents,
      operatingLineCents: state.finance.operatingLineCents,
    },
    reconciles: data?.finance?.cashCents === state.finance.cashCents &&
      data?.finance?.debtCents === state.finance.debtCents &&
      data?.finance?.operatingLineCents === state.finance.operatingLineCents,
  },
}, null, 2));
