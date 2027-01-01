/**
 * Fixed-seed (seed=1) probe 01: what the agent can observe about trafficability,
 * whether the published canonical order puts the producer (fieldConditions)
 * before the consumer (scheduler), and whether the live tick driver allows the
 * reverse order at all.
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/seam-ordering-farmer/probes/probe-01-orientation-canonical-order.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import {
  createStandardSystems,
  catalogSystemOptions,
  standardSystemNames,
  type StandardSystemOptions,
} from '../../../../../src/farmbench/engine/systems.ts';
import { CANONICAL_SYSTEM_ORDER, runTick } from '../../../../../src/farmbench/engine/tick.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession({ ...run, state: structuredClone(run.state) });

const obs0 = await invokeTool(session, 'get_observation', {});
const data0 = obs0.data as any;
const field0 = data0.fields?.[0];
const fields0 = await invokeTool(session, 'get_fields', {});
const fieldRows = Array.isArray(fields0.data)
  ? (fields0.data as any[])
  : Object.values(fields0.data as Record<string, any>);
const fieldRow0 = fieldRows[0];

const options: StandardSystemOptions = {
  ...catalogSystemOptions(catalog, 'realism_v1', run.state.runConfig),
  animals: catalog.animals,
  apiary: catalog.apiary,
  crops: catalog.crops,
  events: catalog.events,
  grainHandling: catalog.grainHandling,
};
const assembledOrder = createStandardSystems(options).map((system) => system.name);
const expectedNames = standardSystemNames(options);

let reorderError: string | null = null;
try {
  const swapped = [...createStandardSystems(options)];
  const schedulerIdx = swapped.findIndex((s) => s.name === 'scheduler');
  const conditionsIdx = swapped.findIndex((s) => s.name === 'fieldConditions');
  [swapped[schedulerIdx], swapped[conditionsIdx]] = [swapped[conditionsIdx], swapped[schedulerIdx]];
  runTick(run.state, swapped, { seed }, expectedNames);
} catch (error) {
  reorderError = error instanceof Error ? error.message : String(error);
}

const phase0 = await invokeTool(session, 'end_phase', {});
const obs1 = await invokeTool(session, 'get_observation', {});
const data1 = obs1.data as any;
const field1 = data1.fields?.[0];

const report = {
  seed,
  observationAtTick0: {
    tick: data0.tick,
    phase: data0.phase,
    trafficable: field0?.trafficable,
    trafficabilityReason: field0?.trafficabilityReason,
    trafficableSourceTick: field0?.trafficableSourceTick,
    trafficableAsOf: field0?.trafficableAsOf,
    waterFilledPoreSpace: field0?.waterFilledPoreSpace,
  },
  getFieldsAtTick0: {
    rowKeysSample: Object.keys(fieldRow0 ?? {}).slice(0, 12),
    fieldId: fieldRow0?.fieldId ?? fieldRow0?.id,
    trafficable: fieldRow0?.trafficable,
    trafficabilityReason: fieldRow0?.trafficabilityReason,
  },
  canonicalOrder: {
    order: [...CANONICAL_SYSTEM_ORDER],
    fieldConditionsIndex: CANONICAL_SYSTEM_ORDER.indexOf('fieldConditions'),
    schedulerIndex: CANONICAL_SYSTEM_ORDER.indexOf('scheduler'),
    agronomyIndex: CANONICAL_SYSTEM_ORDER.indexOf('agronomy'),
    producerBeforeConsumer:
      CANONICAL_SYSTEM_ORDER.indexOf('fieldConditions') <
      CANONICAL_SYSTEM_ORDER.indexOf('scheduler'),
    assembledOrder,
    matchesCanonicalSubsequence: assembledOrder.every((name, i) =>
      i === 0 ? true : CANONICAL_SYSTEM_ORDER.indexOf(name) > CANONICAL_SYSTEM_ORDER.indexOf(assembledOrder[i - 1] as never),
    ),
  },
  producerFirstReorderAttempt: {
    attemptedOrder: ['scheduler', 'fieldConditions'],
    runTickError: reorderError,
  },
  afterOneDispatchedEndPhase: {
    code: phase0.code,
    tick: data1.tick,
    phase: data1.phase,
    trafficable: field1?.trafficable,
    trafficabilityReason: field1?.trafficabilityReason,
    trafficableSourceTick: field1?.trafficableSourceTick,
    trafficableAsOf: field1?.trafficableAsOf,
  },
};

console.log(JSON.stringify(report, null, 2));
