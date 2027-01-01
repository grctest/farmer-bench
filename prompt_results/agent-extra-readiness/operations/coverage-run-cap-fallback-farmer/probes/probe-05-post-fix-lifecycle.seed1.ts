/**
 * Post-fix fixed-seed (seed 1) probe: drives a cell-capped zoned order through
 * the real scheduler tick and inspects the agent-facing coverage views, plus a
 * polygon-clipped order that reaches the run cap.
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../../../src/farmbench/engine/scenario.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';
import { createSchedulerSystem } from '../../../../../src/farmbench/engine/scheduler/index.ts';
import {
  activateWorkOrder,
  advanceWorkOrder,
  assertCoverageInvariants,
  coverageGeometryForOrder,
  coverageGridForOrder,
  createWorkOrder,
  reserveWorkOrder,
  WORK_ORDER_MASK_FALLBACK_NOTE,
} from '../../../../../src/farmbench/engine/scheduler/work-orders.ts';
import { createOperationWorkOrder } from '../../../../../src/farmbench/tools/registry-work-orders.ts';
import { observeToolEntries } from '../../../../../src/farmbench/tools/registry/observe.ts';
import { runTick } from '../../../../../src/farmbench/engine/tick.ts';

const catalog = await loadCatalogBundle();
const base = buildStartingState(catalog);
const field = base.fields[0]!;
const machine = base.machinery.machines.find(
  (candidate) => candidate.condition > 0 && candidate.outOfService !== true,
)!;

const created = createOperationWorkOrder(base, 'till', {
  fieldId: field.id,
  zones: [
    { id: 'Z-01', acres: 20 },
    { id: 'Z-02', acres: 20 },
  ],
  cellM: 1,
});
const proposed = created.state.workOrders.at(-1)!;
const active = activateWorkOrder(
  reserveWorkOrder(proposed, machine.machineId, 'W-owner'),
  0,
);
const scheduler = createSchedulerSystem({
  resources: { crew: 2, machines: 1, trucks: 0 },
});
let current: any = { ...created.state, workOrders: [active] };
for (let tick = 0; tick < 4; tick += 1) {
  const order = current.workOrders[0];
  if (order?.status === 'complete') break;
  current = runTick(current, [scheduler], undefined, undefined, {
    allowPartialSystems: true,
  });
}
const terminal = current.workOrders[0];
const notices = current.notices.filter(
  (notice: any) => notice.code === 'WORK_ORDER_MASK_FALLBACK',
);
const observation = buildObservation(current, { catalog });
const observationRow = observation.workOrders?.find(
  (row) => row.id === proposed.id,
);
const workOrdersTool = observeToolEntries.find(
  (entry) => entry.tool.name === 'get_work_orders',
)!;
const rawRows = workOrdersTool.tool.invoke(current, {}).data as any[];
const rawRow = rawRows.find((row) => row.id === proposed.id);

// Run-cap producer via a checkerboard coverage polygon at 5 m.
const plan = { distanceKm: 1, areaRateAcH: 12, timeHours: 1 } as const;
const grid = coverageGridForOrder(
  activateWorkOrder(
    reserveWorkOrder(
      createWorkOrder({
        id: 'WO-CHECK-GRID',
        operation: 'till',
        fieldId: field.id,
        acres: 40,
        plan,
        createdTick: 0,
        zones: [{ id: 'Z-1', acres: 40 }],
        cellM: 5,
      }),
      machine.machineId,
      'W-owner',
    ),
    0,
  ),
)!;
const points: { xM: number; yM: number }[] = [];
const pushRect = (x0: number, y0: number, x1: number, y1: number) => {
  points.push(
    { xM: x0, yM: y0 },
    { xM: x1, yM: y0 },
    { xM: x1, yM: y1 },
    { xM: x0, yM: y1 },
  );
};
for (let col = 0; col < grid.cols; col += 2) {
  pushRect(col * grid.cellM, 0, (col + 1) * grid.cellM, grid.heightM);
}
for (let row = 0; row < grid.rows; row += 2) {
  pushRect(0, row * grid.cellM, grid.widthM, (row + 1) * grid.cellM);
}
const polygonOrder = activateWorkOrder(
  reserveWorkOrder(
    createWorkOrder({
      id: 'WO-CHECK-RUN',
      operation: 'till',
      fieldId: field.id,
      acres: 40,
      plan,
      createdTick: 0,
      zones: [{ id: 'Z-1', acres: 40 }],
      cellM: 5,
      coveragePolygon: { points },
    }),
    machine.machineId,
    'W-owner',
  ),
  0,
);
const runNotes: string[] = [];
const runAdvanced = advanceWorkOrder(polygonOrder, 1_000, 1, (note) => {
  runNotes.push(note);
});

console.log(
  JSON.stringify(
    {
      seed: '1',
      realGeometry: coverageGeometryForOrder(
        { widthM: field.widthM, lengthM: field.lengthM, acres: field.acres },
        40,
      ),
      terminal: {
        status: terminal?.status,
        progressPct: terminal?.progressPct,
        maskDetail: terminal?.coverage?.maskDetail ?? null,
        dirtyChunks: terminal?.coverage?.dirtyChunks?.length ?? null,
        invariantError: (() => {
          try {
            assertCoverageInvariants(terminal);
            return null;
          } catch (error) {
            return (error as Error).message;
          }
        })(),
        fallbackNoticeCount: notices.length,
        fallbackNoticeMessage: notices[0]?.message ?? null,
      },
      observation: observationRow
        ? {
            coverageNote: observationRow.coverageNote ?? null,
            coverageRuns: observationRow.coverageRuns ?? null,
            coverageInvariants:
              observationRow.coverageInvariants ?? null,
          }
        : null,
      getWorkOrders: rawRow
        ? {
            coverageNote: rawRow.coverageNote ?? null,
            coverageRuns: rawRow.coverageRuns ?? null,
            coverageInvariants: rawRow.coverageInvariants ?? null,
          }
        : null,
      runCap: {
        maskDetail: runAdvanced.coverage?.maskDetail ?? null,
        doneRuns: runAdvanced.coverage?.doneRuns.length ?? null,
        noteHitFallback: runNotes.some((note) =>
          note.includes(WORK_ORDER_MASK_FALLBACK_NOTE),
        ),
        note: runNotes.find((note) =>
          note.includes(WORK_ORDER_MASK_FALLBACK_NOTE),
        ),
      },
    },
    null,
    2,
  ),
);
