/** Fixed-seed probe for the no-op control fixes (F-04, F-05, F-06, F-07). */
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../../src/farmbench/engine/scenario.ts';
import type { UpkeepItem } from '../../../../src/farmbench/engine/upkeep.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { runDispatcherNoopYears } from '../../../../src/farmbench/runner/dispatcher-scripted.ts';
import {
  DRIVER_BANDS,
  driverWithinBand,
} from '../../../../src/farmbench/runner/lifecycle-drivers.ts';

const catalog = await loadCatalogBundle();

function upkeepRow(
  id: string,
  status: UpkeepItem['status'],
  materialsCostCents: number,
  debtPoints: number,
): UpkeepItem {
  return {
    id,
    kind: 'grease',
    category: 'machinery',
    hours: 1,
    materialsCostCents,
    debtPoints,
    consequenceIfDeferred: 'breakdown',
    dueStartDay: 1,
    dueEndDay: 30,
    status,
    ...(status === 'deferred'
      ? { deferredFromDay: 1, deferredFromYearIndex: 0 }
      : {}),
  };
}

const base = buildStartingState(catalog);
const upkeepState = {
  ...base,
  upkeep: {
    items: [
      upkeepRow('UP-DUE', 'due', 500, 2),
      upkeepRow('UP-DEF', 'deferred', 1_000, 5),
      upkeepRow('UP-DONE', 'done', 700, 0),
    ],
  },
};
const upkeep = buildObservation(upkeepState).v6?.upkeep;
console.log(
  'F-04 v6.upkeep',
  JSON.stringify({
    itemCount: upkeep?.itemCount,
    dueCount: upkeep?.dueCount,
    deferredCount: upkeep?.deferredCount,
    debtProxyCents: upkeep?.debtProxyCents,
    debtPoints: upkeep?.debtPoints,
  }),
);

const runResult = await runDispatcherNoopYears('1', 1, { horizonDays: 1 });
console.log(
  'F-05 dispatcher metadata',
  JSON.stringify({
    steps: runResult.steps,
    requestedSteps: runResult.requestedSteps,
    outcome: runResult.outcome,
    navBasis: runResult.navBasis,
    bankruptcyReason: runResult.bankruptcyReason,
  }),
);

const reflectionRun = await createRun({ seed: '1' });
const reflectionSession = createSession(reflectionRun);
await invokeTool(reflectionSession, 'end_phase', {});
await invokeTool(reflectionSession, 'end_phase', {});
const evening = await invokeTool(reflectionSession, 'end_phase', {
  reflect: true,
});
const enteredReflection = reflectionSession.reflectionPhase;
const reflected = await invokeTool(reflectionSession, 'reflect', {});
const dayClosed = await invokeTool(reflectionSession, 'end_day', {});

const sleepRun = await createRun({ seed: '1' });
const sleepSession = createSession(sleepRun);
const slept = await invokeTool(sleepSession, 'end_phase', {
  wake_in_days: 2,
  interrupt: 'none',
});
console.log(
  'F-06 reflect and sleep',
  JSON.stringify({
    reflectionEntered: enteredReflection === true && evening.ok,
    reflectCode: reflected.code,
    dayCloseCode: dayClosed.code,
    sleepCode: slept.code,
    wakeDay: sleepSession.run.state.clock.day,
    wakePhase: sleepSession.run.state.clock.phase,
  }),
);

const noopBand = DRIVER_BANDS.find((entry) => entry.driverId === 'noop_loop');
console.log(
  'F-07 noop band',
  JSON.stringify({
    band: noopBand,
    acceptsLoss: driverWithinBand('noop_loop', 100, 20),
    rejectsProfit: driverWithinBand('noop_loop', 100, 120) === false,
  }),
);
