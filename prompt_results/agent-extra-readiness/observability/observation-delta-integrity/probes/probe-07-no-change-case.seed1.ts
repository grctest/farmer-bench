/**
 * Seed-1 probe (stage 7 / no-change case and new-day fallback): an unchanged
 * observation yields no deltas, and a new day yields the full view.
 * Run: bun prompt_results/agent-extra-readiness/observability/observation-delta-integrity/probes/probe-07-no-change-case.seed1.ts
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

const full1: any = await invokeTool(session, 'get_observation', {});
const noChange1: any = await invokeTool(session, 'get_observation', { mode: 'delta' });

await invokeTool(session, 'order_input', { product: 'seed-corn', quantity: 400 });
const changeDelta: any = await invokeTool(session, 'get_observation', { mode: 'delta' });
const noChange2: any = await invokeTool(session, 'get_observation', { mode: 'delta' });

const dayBeforeAdvance = sessionState(session).clock.day;
await invokeTool(session, 'advance_one_day', {});
const newDayDelta: any = await invokeTool(session, 'get_observation', { mode: 'delta' });
const dayAfterAdvance = sessionState(session).clock.day;

console.log(JSON.stringify({
  seed,
  noChange: {
    firstDeltaKeys: Object.keys(noChange1.data ?? {}),
    secondDeltaKeys: Object.keys(noChange2.data ?? {}),
    firstHasChanges: 'changes' in (noChange1.data ?? {}),
    firstHasFinanceDelta: 'financeDelta' in (noChange1.data ?? {}),
    secondHasChanges: 'changes' in (noChange2.data ?? {}),
    secondHasFinanceDelta: 'financeDelta' in (noChange2.data ?? {}),
  },
  changeDelta: {
    keys: Object.keys(changeDelta.data ?? {}),
    noticeCountDelta: changeDelta.data?.noticeCountDelta,
    financeDelta: changeDelta.data?.financeDelta,
  },
  newDay: {
    dayBeforeAdvance,
    dayAfterAdvance,
    isFullView: Array.isArray(newDayDelta.data?.notices) && typeof newDayDelta.data?.noticeCount === 'number' && !('fromTick' in (newDayDelta.data ?? {})),
    topLevelKeys: Object.keys(newDayDelta.data ?? {}).slice(0, 15),
    noticeCount: newDayDelta.data?.noticeCount,
    workOrderCount: newDayDelta.data?.workOrderCount,
    finance: newDayDelta.data?.finance,
  },
}, null, 2));
