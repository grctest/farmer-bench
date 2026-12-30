/**
 * Fixed-seed (seed 1) engine probe for the coverage mask caps:
 *  - cell-cap boundary at ~24.7 acres (1 m grid)
 *  - resolution-independent permille fallback text vs resolution-driven note
 *  - run-cap reachability through the live strip rasterizer (600 zones)
 *  - assertCoverageInvariants after each advance
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  activateWorkOrder,
  advanceWorkOrder,
  assertCoverageInvariants,
  coverageGridForOrder,
  createWorkOrder,
  reserveWorkOrder,
  workOrderCoverageNote,
  WORK_ORDER_MASK_CELL_CAP,
  WORK_ORDER_MASK_FALLBACK_NOTE,
  WORK_ORDER_MASK_RUN_CAP,
} from '../../../../../src/farmbench/engine/scheduler/work-orders.ts';

const run = await createRun({ seed: '1' });
const plan = { distanceKm: 1, areaRateAcH: 12, timeHours: 1 } as any;
const mk = (id: string, acres: number, zones: any[], cellM: 1 | 5 | 10) =>
  activateWorkOrder(reserveWorkOrder(createWorkOrder({
    id, operation: 'till', fieldId: 'F-001', acres, plan, createdTick: 0, zones, cellM,
  }), 'row_crop_tractor_150', 'W-owner'), 0);

const out: any = { seed: '1', caps: { cell: WORK_ORDER_MASK_CELL_CAP, run: WORK_ORDER_MASK_RUN_CAP, fallbackNote: WORK_ORDER_MASK_FALLBACK_NOTE } };

// Cell-cap threshold: square-synthesised grid from acres at cellM=1.
out.cellBoundary = {};
for (const acres of [24, 24.7, 25, 40]) {
  const order = mk(`WO-B-${acres}`, acres, [{ id: 'A', acres: acres / 2 }, { id: 'B', acres: acres / 2 }], 1);
  const grid = coverageGridForOrder(order);
  out.cellBoundary[String(acres)] = { gridCells: grid?.cells ?? null, gridNull: grid === null };
}

// Resolution comparison on the 40-acre F-001 at identical hours (2 h).
out.resolution = {};
for (const cellM of [1, 5, 10] as const) {
  const o = mk(`WO-R${cellM}`, 40, [{ id: 'Z-01', acres: 20 }, { id: 'Z-02', acres: 20 }], cellM);
  const notes: string[] = [];
  const adv = advanceWorkOrder(o, 2, 1, (m) => notes.push(m));
  let invariantError: string | null = null;
  try { assertCoverageInvariants(adv); } catch (e) { invariantError = (e as Error).message; }
  out.resolution[String(cellM)] = {
    doneAcres: Number(adv.coverage?.doneAcres.toFixed(4)),
    progressPct: Number(adv.progressPct.toFixed(4)),
    doneRuns: adv.coverage?.doneRuns.length ?? null,
    maskDetail: adv.coverage?.maskDetail ?? null,
    coverageNote: workOrderCoverageNote(adv) ?? null,
    notes,
    invariantError,
  };
}

// Run-cap reachability: 600 explicit zones (agent may pass arbitrary ids) at cellM=5.
const zones = Array.from({ length: 600 }, (_, i) => ({ id: `Z${i}`, acres: 40 / 600 }));
let order = mk('WO-MANY', 40, zones, 5);
let maxRuns = 0;
let steps = 0;
for (let i = 0; i < 4000; i += 1) {
  order = advanceWorkOrder(order, 0.02, i + 1);
  maxRuns = Math.max(maxRuns, order.coverage?.doneRuns.length ?? 0);
  steps = i;
  if (order.status === 'complete') break;
}
out.runCap = {
  zones: 600,
  steps,
  maxRunsObserved: maxRuns,
  cap: WORK_ORDER_MASK_RUN_CAP,
  reachableFromLiveStripRasterizer: maxRuns > WORK_ORDER_MASK_RUN_CAP,
  finalMaskDetail: order.coverage?.maskDetail ?? null,
};
console.log(JSON.stringify(out, null, 2));
