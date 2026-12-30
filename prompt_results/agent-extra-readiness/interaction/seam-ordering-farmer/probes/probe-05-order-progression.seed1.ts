/**
 * Fixed-seed (seed=1) probe 05: consequence of the inverted seam on a live
 * work order. A saturated field is freshly untrafficable; with the persisted
 * flag left true (the state the scheduler actually receives), the scheduler
 * progresses the order instead of pausing it.
 *
 * Uses the canonical test-fixture state builder (buildStartingState) so the
 * machine/operator binding is known-good; the scheduler path is the same
 * `runScheduler` the dispatcher drives.
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/seam-ordering-farmer/probes/probe-05-order-progression.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createAgronomySystem } from '../../../../../src/farmbench/engine/agronomy.ts';
import { planOperation } from '../../../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../../../src/farmbench/engine/scenario.ts';
import { runScheduler } from '../../../../../src/farmbench/engine/scheduler/index.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
} from '../../../../../src/farmbench/engine/scheduler/work-orders.ts';
import { isTrafficable, soilTrafficabilityReason } from '../../../../../src/farmbench/engine/soil.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const state = buildStartingState(catalog);
const field = state.fields[0]!;
const machine = state.machinery.machines[0]!;
const plan = planOperation(
  { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
  { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
);
const active = activateWorkOrder(
  reserveWorkOrder(
    createWorkOrder({
      id: 'WO-SEAM',
      operation: 'till',
      fieldId: field.id,
      acres: field.acres,
      plan,
      createdTick: 0,
    }),
    machine.machineId,
    'W-owner',
  ),
  0,
);

function saturatedState(trafficable: boolean) {
  return {
    ...state,
    fields: state.fields.map((candidate) =>
      candidate.id === field.id
        ? {
            ...candidate,
            trafficable,
            soil: { ...candidate.soil, waterMm: candidate.soil.fieldCapacityMm },
          }
        : candidate,
    ),
    workOrders: [active],
  };
}

const staleTrue = saturatedState(true);
const freshFalse = saturatedState(false);

const staleResult = runScheduler(staleTrue, 2, state.clock, {
  crew: 1,
  machines: 1,
  trucks: 0,
});
const freshResult = runScheduler(freshFalse, 2, state.clock, {
  crew: 1,
  machines: 1,
  trucks: 0,
});

const afterAgronomy = createAgronomySystem(10).run(staleResult.state, {
  completedClock: state.clock,
  seed,
});

const report = {
  seed,
  fieldId: field.id,
  freshSoilTruth: {
    isTrafficable: isTrafficable(staleTrue.fields[0]!.soil),
    reason: soilTrafficabilityReason(staleTrue.fields[0]!.soil),
    persistedFlag: staleTrue.fields[0]!.trafficable,
  },
  staleTrueTick: {
    orderStatus: staleResult.state.workOrders[0]?.status,
    progressPct: staleResult.state.workOrders[0]?.progressPct,
    progressedCount: staleResult.progressed.length,
    agronomyWroteTrafficableAfterScheduler:
      afterAgronomy.fields.find((entry) => entry.id === field.id)?.trafficable,
  },
  freshFalseTick: {
    orderStatus: freshResult.state.workOrders[0]?.status,
    progressPct: freshResult.state.workOrders[0]?.progressPct,
    progressedCount: freshResult.progressed.length,
    pausedReason: (freshResult.state.workOrders[0] as any)?.pausedReason,
  },
};

console.log(JSON.stringify(report, null, 2));
