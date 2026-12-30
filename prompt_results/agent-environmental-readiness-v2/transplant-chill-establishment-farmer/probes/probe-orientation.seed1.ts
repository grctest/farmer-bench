/**
 * Fixed-seed dispatcher probe (seed 1) for stage 1: nursery orientation.
 * Raised in a nursery/greenhouse on the opening field and reads the
 * observation before and after the batch becomes ready.
 * Run: bun prompt_results/agent-environmental-readiness-v2/transplant-chill-establishment-farmer/probes/probe-orientation.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { TRANSPLANT_CROPS } from '../../../../src/farmbench/engine/transplants.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

const run = await createRun({ seed });
const session = createSession(run);
const fieldId = session.run.state.fields[0]?.id ?? 'F-001';

const before = await invokeTool(session, 'get_observation', {});
const beforeData = (before.data ?? {}) as Record<string, unknown>;
out.beforeRaise = {
  observationHasTransplants: beforeData['transplants'] !== undefined,
  cashCents: session.run.state.finance.cashCents,
};

const build = await invokeTool(session, 'build_protected_structure', {
  fieldId,
  structureKind: 'greenhouse',
});
out.build = { code: build.code, data: build.data };

const raise = await invokeTool(session, 'raise_transplants', {
  fieldId,
  cropId: 'dry_bean',
  cells: 20000,
});
out.raise = { code: raise.code, data: raise.data };

const afterRaise = await invokeTool(session, 'get_observation', {});
const card = (afterRaise.data as Record<string, unknown>)['transplants'] as
  | Record<string, unknown>
  | undefined;
const firstBatch = (card?.['batches'] as Record<string, unknown>[] | undefined)?.[0];
out.afterRaise = {
  cardPresent: card !== undefined,
  batchCount: card?.['batchCount'],
  readyBatches: card?.['readyBatches'],
  nightMinC: card?.['nightMinC'],
  weatherFactor: card?.['weatherFactor'],
  establishmentBasis: card?.['establishmentBasis'],
  batch: firstBatch,
  alertCount: (card?.['alerts'] as unknown[] | undefined)?.length ?? 0,
};

// Make the batch inspectable as ready without spending 21 simulated days: clone
// the persisted batch dates to the current day. The observation is a pure read.
const state = session.run.state;
const store = state.extendedSystems?.transplants;
const batch = store?.batches[0];
if (store !== undefined && batch !== undefined) {
  const windowDays = TRANSPLANT_CROPS.dry_bean.windowDays;
  const ready = {
    ...batch,
    readyYearIndex: 0,
    readyDay: state.clock.day,
    readyThroughYearIndex: 0,
    readyThroughDay: state.clock.day + windowDays,
  };
  session.run = {
    ...session.run,
    state: {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        transplants: { ...store, batches: [ready] },
      },
    },
  };
}

const readyObs = await invokeTool(session, 'get_observation', {});
const readyCard = (readyObs.data as Record<string, unknown>)['transplants'] as
  | Record<string, unknown>
  | undefined;
const readyBatch = (
  readyCard?.['batches'] as Record<string, unknown>[] | undefined
)?.[0];
out.whenReady = {
  batchCount: readyCard?.['batchCount'],
  readyBatches: readyCard?.['readyBatches'],
  nightMinC: readyCard?.['nightMinC'],
  weatherFactor: readyCard?.['weatherFactor'],
  readyNow: readyBatch?.['readyNow'],
  daysToReady: readyBatch?.['daysToReady'],
  windowDaysRemaining: readyBatch?.['windowDaysRemaining'],
  nightMinC_Batch: readyBatch?.['nightMinC'],
  nightWeatherFactor: readyBatch?.['nightWeatherFactor'],
  expectedEstablishmentPct: readyBatch?.['expectedEstablishmentPct'],
  frostGated: readyBatch?.['frostGated'],
  frostRequiresOverride: readyBatch?.['frostRequiresOverride'],
  windowForecastLength: (
    readyBatch?.['windowForecast'] as unknown[] | undefined
  )?.length,
  windowForecastDays: (
    readyBatch?.['windowForecast'] as
      | { dayOffset: number; nightMinC: number; weatherFactor: number }[]
      | undefined
  )?.map((night) => ({
    dayOffset: night.dayOffset,
    nightMinC: night.nightMinC,
    weatherFactor: night.weatherFactor,
  })),
};

console.log(JSON.stringify(out, null, 2));