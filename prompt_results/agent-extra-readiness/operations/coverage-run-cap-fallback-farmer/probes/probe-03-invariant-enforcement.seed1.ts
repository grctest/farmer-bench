/**
 * Fixed-seed (seed 1) probe for `assertCoverageInvariants` and the state
 * invariant domain that calls it: an overlapping run list and a >512-run list
 * are both rejected directly and through `assertStateInvariants`.
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  activateWorkOrder, createWorkOrder, reserveWorkOrder,
  assertCoverageInvariants, WORK_ORDER_MASK_RUN_CAP,
} from '../../../../../src/farmbench/engine/scheduler/work-orders.ts';
import { assertStateInvariants } from '../../../../../src/farmbench/engine/state/invariants.ts';

const run = await createRun({ seed: '1' });
const plan = { distanceKm: 1, areaRateAcH: 12, timeHours: 1 } as any;
const base = activateWorkOrder(reserveWorkOrder(createWorkOrder({
  id: 'WO-T', operation: 'till', fieldId: 'F-001', acres: 40, plan, createdTick: 0,
  zones: [{ id: 'Z-01', acres: 20 }, { id: 'Z-02', acres: 20 }], cellM: 10,
}), 'row_crop_tractor_150', 'W-owner'), 0);

const cases: Record<string, any> = {
  overlapping: { ...base, coverage: { cellM: 10, doneAcres: 0, doneRuns: [
    { r0: 0, r1: 5, c0: 0, c1: 10 }, { r0: 1, r1: 2, c0: 5, c1: 15 },
  ] } },
  tooMany: { ...base, coverage: { cellM: 10, doneAcres: 0, doneRuns:
    Array.from({ length: WORK_ORDER_MASK_RUN_CAP + 1 }, (_, i) => ({ r0: i, r1: i + 1, c0: 0, c1: 1 })),
  } },
};
const out: any = { runCap: WORK_ORDER_MASK_RUN_CAP, cases: {} };
for (const [name, order] of Object.entries(cases)) {
  let direct: string | null = null;
  let stateErr: string | null = null;
  try { assertCoverageInvariants(order as any); } catch (e) { direct = (e as Error).message; }
  try { assertStateInvariants({ ...run.state, workOrders: [...run.state.workOrders, order] } as any); }
  catch (e) { stateErr = (e as Error).message; }
  out.cases[name] = { directError: direct, stateError: stateErr };
}
console.log(JSON.stringify(out, null, 2));
