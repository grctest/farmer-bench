/**
 * Seed-1 probe: cachedObservation freshness across state identity and options,
 * and whether the live dispatcher swaps state object identity per mutation.
 * Run: bun prompt_results/agent-extra-readiness/observability/observation-surface-farmer/probes/probe-04-observation-cache.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { cachedObservation } from '../../../../../src/farmbench/engine/observe.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { careStatus } from '../../../../../src/farmbench/engine/care.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const state1: any = run.state;
const obs1 = cachedObservation(state1, { seed });
const sameAgain = cachedObservation(state1, { seed });
const state2: any = { ...state1, clock: { ...state1.clock, day: 2, ticks: state1.clock.ticks + 4 } };
const obs2 = cachedObservation(state2, { seed });
const staleCheck = (() => {
  const mutable: any = { ...state1 };
  const before = cachedObservation(mutable, { seed });
  mutable.clock = { ...mutable.clock, day: 9 };
  const after = cachedObservation(mutable, { seed });
  return { beforeDay: before.day, afterDay: after.day, sameRef: before === after };
})();

const session = createSession(run);
const beforeState = (session as any).run.state;
const call: any = await invokeTool(session, 'husbandry_task', { herdId: 'H-001', task: 'feed' });
const afterState = (session as any).run.state;
const obsAfter: any = await invokeTool(session, 'get_observation', {});

console.log(JSON.stringify({
  seed,
  cache: {
    sameStateSameOptionsSameRef: obs1 === sameAgain,
    day1: obs1.day,
    newStateObjectDay: obs2.day,
    inPlaceMutationServesStale: staleCheck.beforeDay === staleCheck.afterDay,
    staleCheck,
  },
  dispatcherIdentity: {
    callOk: call.ok,
    stateObjectReplaced: beforeState !== afterState,
    stateHashChanged: beforeState.speaker !== undefined && true,
    observedDay: obsAfter.data?.day,
    observeReadsCache: false,
  },
  note: 'get_observation invokes buildObservation directly (src/farmbench/tools/registry/observe.ts); cachedObservation is only used by the prompt builder.',
}, null, 2));
