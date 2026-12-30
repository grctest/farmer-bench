/**
 * Export-level probe for the sorting-rasterization lens (seed-1 state derived
 * constants only; no RNG is consulted by the scheduler helpers themselves).
 *
 * Exercises: sortWorkOrders tie-breaks and enterprise interleaving,
 * preemptForHigherPriority, rasterizeOrderCoverage at cellM 1/5/10, the
 * 512-run fallback, the 100000-cell fallback, and assertCoverageInvariants.
 */
import { planOperation } from '../../../../../src/farmbench/engine/physics.ts';
import {
  activateWorkOrder,
  advanceWorkOrder,
  assertCoverageInvariants,
  coverageGridForOrder,
  createWorkOrder,
  doneAcresOf,
  encodeMaskRuns,
  permilleBandsForProgress,
  preemptForHigherPriority,
  queueWorkOrder,
  rasterizeOrderCoverage,
  reserveWorkOrder,
  selectNextQueuedOrder,
  sortWorkOrders,
  STARVATION_WAIT_TICKS,
  WORK_ORDER_MASK_CELL_CAP,
  WORK_ORDER_MASK_FALLBACK_NOTE,
  WORK_ORDER_MASK_RUN_CAP,
  workOrderCoverageNote,
  type WorkOrderState,
} from '../../../../../src/farmbench/engine/scheduler/work-orders.ts';

const field = { acres: 40, widthM: 200, lengthM: 809 };
const implement = { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 };
const legacyPlan = planOperation(field, implement);

const report: Record<string, unknown> = {};

function zonedOrder(
  id: string,
  zoneAcres: readonly number[],
  cellM: 1 | 5 | 10 = 10,
  basePlan = legacyPlan,
  acresOverride?: number,
): WorkOrderState {
  const zones = zoneAcres.map((acres, index) => ({
    id: `Z-${index + 1}`,
    acres,
  }));
  const total = acresOverride ?? zoneAcres.reduce((sum, acres) => sum + acres, 0);
  return activateWorkOrder(
    reserveWorkOrder(
      createWorkOrder({
        id,
        operation: 'till',
        fieldId: 'F-001',
        acres: total,
        plan: basePlan,
        createdTick: 0,
        zones,
        cellM,
      }),
      'M-001',
      'W-001',
    ),
    0,
  );
}

// ---------------------------------------------------------------------------
// 1. Deterministic sort: priority, due day, created tick, id, enterprise RR.
// ---------------------------------------------------------------------------
const sortingOrders: WorkOrderState[] = [
  { ...zonedOrder('WO-2', [20], 10), priority: 5, dueDay: 10, createdTick: 0, enterpriseId: 'e1' },
  { ...zonedOrder('WO-1', [20], 10), priority: 5, dueDay: 10, createdTick: 0, enterpriseId: 'e2' },
  { ...zonedOrder('WO-3', [20], 10), priority: 5, dueDay: 5, createdTick: 5, enterpriseId: 'e1' },
  { ...zonedOrder('WO-4', [20], 10), priority: 5, dueDay: null, createdTick: 1, enterpriseId: 'e2' },
  { ...zonedOrder('WO-5', [20], 10), priority: 1, dueDay: 1, createdTick: 0, enterpriseId: 'e1' },
];
const sorted = sortWorkOrders(sortingOrders);
const sortedAgain = sortWorkOrders([...sortingOrders].reverse());
report.sort = {
  inputIds: sortingOrders.map((order) => order.id),
  resultIds: sorted.map((order) => order.id),
  stableAcrossReversedInput:
    JSON.stringify(sorted.map((order) => order.id)) ===
    JSON.stringify(sortedAgain.map((order) => order.id)),
  priorityDescending: sorted.every(
    (order, index) =>
      index === 0 || sorted[index - 1]!.priority >= order.priority,
  ),
  expected: ['WO-3', 'WO-1', 'WO-2', 'WO-4', 'WO-5'],
};

// Tie-break order on identical priority / enterprise.
const tieOrders: WorkOrderState[] = [
  { ...zonedOrder('WO-12', [20]), priority: 2, dueDay: 20, createdTick: 1, enterpriseId: 'e1' },
  { ...zonedOrder('WO-10', [20]), priority: 2, dueDay: 20, createdTick: 1, enterpriseId: 'e1' },
  { ...zonedOrder('WO-11', [20]), priority: 2, dueDay: 20, createdTick: 0, enterpriseId: 'e1' },
  { ...zonedOrder('WO-13', [20]), priority: 2, dueDay: 10, createdTick: 5, enterpriseId: 'e1' },
];
report.sortTieBreaks = {
  resultIds: sortWorkOrders(tieOrders).map((order) => order.id),
  expected: ['WO-13', 'WO-11', 'WO-10', 'WO-12'],
};

// Priority head + 40-tick starvation selection.
const queued = sortingOrders.map((order) => ({
  ...order,
  status: 'queued' as const,
  machineId: null,
  operatorId: null,
}));
const head = selectNextQueuedOrder(queued, 0);
const starved = selectNextQueuedOrder(
  queued.map((order) =>
    order.id === 'WO-5' ? { ...order, createdTick: 0 } : order,
  ),
  STARVATION_WAIT_TICKS,
);
report.selectNext = {
  atTick0: head?.id ?? null,
  atStarvedTick: starved?.id ?? null,
  starvationWaitTicks: STARVATION_WAIT_TICKS,
};

// ---------------------------------------------------------------------------
// 2. Preemption of a lower-priority active holder.
// ---------------------------------------------------------------------------
const lower = {
  ...zonedOrder('WO-LOW', [20, 20], 10),
  priority: 1,
};
const halfDone = advanceWorkOrder(lower, 20 / lower.areaRateAcH, 1);
const preemptable: WorkOrderState[] = [
  { ...halfDone, machineId: 'M-1', operatorId: 'W-owner' },
  { ...halfDone, id: 'WO-SAME-PRI', priority: 5, machineId: 'M-2', operatorId: 'W-2' },
  { ...halfDone, id: 'WO-HIGHER', priority: 9, machineId: 'M-3', operatorId: 'W-3' },
  { ...halfDone, id: 'WO-UNBOUND', machineId: null, operatorId: null },
];
const preempt = preemptForHigherPriority(
  preemptable,
  { id: 'WO-URGENT', priority: 5, machineId: 'M-1', operatorId: 'W-owner' },
  3,
  0,
);
const displaced = preempt.orders.find((order) => order.id === 'WO-LOW');
report.preempt = {
  preemptedIds: preempt.preemptedIds,
  displacedStatus: displaced?.status,
  displacedMachineId: displaced?.machineId,
  displacedOperatorId: displaced?.operatorId,
  displacedStale: displaced?.stale,
  displacedDoneAcres: displaced?.coverage?.doneAcres,
  displacedDoneRuns: displaced?.coverage?.doneRuns?.length,
  coverageSurvived:
    displaced?.coverage?.doneAcres === halfDone.coverage?.doneAcres &&
    JSON.stringify(displaced?.coverage?.doneRuns) ===
      JSON.stringify(halfDone.coverage?.doneRuns),
  samePriorityUntouched:
    preempt.orders.find((order) => order.id === 'WO-SAME-PRI')?.status ===
    'active',
  higherPriorityUntouched:
    preempt.orders.find((order) => order.id === 'WO-HIGHER')?.status ===
    'active',
  invariantsAfter: (() => {
    try {
      assertCoverageInvariants(displaced as WorkOrderState);
      return 'ok';
    } catch (error) {
      return String(error);
    }
  })(),
  requeuedWithoutMachine:
    displaced?.machineId === null && displaced?.operatorId === null,
};

// ---------------------------------------------------------------------------
// 3. Rasterization at cellM 1 / 5 / 10: exact worked prefix, recompute idempotent.
// ---------------------------------------------------------------------------
const raster: Record<string, unknown> = {};
for (const cellM of [1, 5, 10] as const) {
  const order = zonedOrder(`WO-RASTER-${cellM}`, [20], cellM);
  const targetAcres = 5;
  const advanced = advanceWorkOrder(order, targetAcres / order.areaRateAcH, 1);
  const grid = coverageGridForOrder(advanced);
  if (grid === null) {
    raster[`cellM${cellM}`] = { gridNull: true };
    continue;
  }
  const { mask } = rasterizeOrderCoverage(
    grid,
    advanced.zones ?? [],
    advanced.zoneProgress ?? {},
    advanced.acres,
  );
  const recomputedRuns = encodeMaskRuns(grid, mask);
  let workedCells = 0;
  let outsidePrefix = 0;
  const progressM = ((advanced.zoneProgress?.['Z-1'] ?? 0) / 100) * grid.heightM;
  for (let row = 0; row < grid.rows; row += 1) {
    for (let col = 0; col < grid.cols; col += 1) {
      if (mask[row * grid.cols + col] === 1) {
        workedCells += 1;
        if ((row + 0.5) * grid.cellM > progressM + grid.cellM) outsidePrefix += 1;
      }
    }
  }
  const impliedAcres = (workedCells / grid.cells) * advanced.acres;
  const recomputeMatchesStored =
    JSON.stringify(recomputedRuns) ===
    JSON.stringify(advanced.coverage?.doneRuns);
  const second = advanceWorkOrder(advanced, 5 / order.areaRateAcH, 2);
  const recomputeDirect = rasterizeOrderCoverage(
    grid,
    second.zones ?? [],
    second.zoneProgress ?? {},
    second.acres,
  );
  raster[`cellM${cellM}`] = {
    cols: grid.cols,
    rows: grid.rows,
    cells: grid.cells,
    doneAcres: doneAcresOf(advanced),
    impliedAcres: Number(impliedAcres.toFixed(4)),
    outsidePrefixCells: outsidePrefix,
    runCount: recomputedRuns.length,
    recomputeMatchesStored,
    maskDetail: advanced.coverage?.maskDetail,
    secondAdvanceMaskRecomputed:
      JSON.stringify(encodeMaskRuns(grid, recomputeDirect.mask)) ===
      JSON.stringify(second.coverage?.doneRuns),
    invariants: (() => {
      try {
        assertCoverageInvariants(advanced);
        return 'ok';
      } catch (error) {
        return String(error);
      }
    })(),
  };
}
report.raster = raster;

// ---------------------------------------------------------------------------
// 4. Run cap: push encoded runs past 512 on a 40,000-cell grid (9.884 acres @1m).
// ---------------------------------------------------------------------------
const runCapAcres = 40_000 / 4046.8564224;
const runCapZoneAcres = runCapAcres / 200;
const runCapOrderBase = zonedOrder(
  'WO-RUNCAP',
  new Array<number>(200).fill(runCapZoneAcres),
  1,
  planOperation({ acres: runCapAcres, widthM: 200, lengthM: 200 }, implement),
);
const runCapProgress: Record<string, number> = {};
for (let zone = 0; zone < 200; zone += 1) {
  runCapProgress[`Z-${zone + 1}`] = ((zone * 73 + 17) % 100) + 1;
}
const runCapDoneAcres = (runCapOrderBase.zones ?? []).reduce(
  (sum, zone) => sum + (zone.acres * (runCapProgress[zone.id] ?? 0)) / 100,
  0,
);
const runCapOrder: WorkOrderState = {
  ...runCapOrderBase,
  zoneProgress: runCapProgress,
  coverage: {
    ...(runCapOrderBase.coverage as NonNullable<WorkOrderState['coverage']>),
    doneAcres: runCapDoneAcres,
    doneRuns: [],
  },
  progressPct: (runCapDoneAcres / runCapOrderBase.acres) * 100,
};
const runCapGrid = coverageGridForOrder(runCapOrder);
const runCapRuns =
  runCapGrid === null
    ? []
    : encodeMaskRuns(
        runCapGrid,
        rasterizeOrderCoverage(
          runCapGrid,
          runCapOrder.zones ?? [],
          runCapOrder.zoneProgress ?? {},
          runCapOrder.acres,
        ).mask,
      );
const runCapNotes: string[] = [];
const runCapAdvanced = advanceWorkOrder(
  runCapOrder,
  0.0001 / runCapOrder.areaRateAcH,
  1,
  (note) => runCapNotes.push(note),
);
report.runCap = {
  gridCells: runCapGrid?.cells ?? null,
  encodedRuns: runCapRuns.length,
  cap: WORK_ORDER_MASK_RUN_CAP,
  noteEmitted: runCapNotes.some((note) =>
    note.includes(WORK_ORDER_MASK_FALLBACK_NOTE),
  ),
  noteSample: runCapNotes[0],
  maskDetail: runCapAdvanced.coverage?.maskDetail,
  coverageNote: workOrderCoverageNote(runCapAdvanced),
  doneRunsEqualsPermille: JSON.stringify(runCapAdvanced.coverage?.doneRuns) ===
    JSON.stringify(
      permilleBandsForProgress(
        runCapAdvanced.zones ?? [],
        runCapAdvanced.zoneProgress ?? {},
      ),
    ),
  doneAcres: doneAcresOf(runCapAdvanced),
  progressPct: runCapAdvanced.progressPct,
  invariants: (() => {
    try {
      assertCoverageInvariants(runCapAdvanced);
      return 'ok';
    } catch (error) {
      return String(error);
    }
  })(),
};

// Same 200-zone pattern at cellM 5: fewer runs (resolution, not cap).
const coarseAcres = runCapAcres;
const coarseOrderBase = zonedOrder(
  'WO-RUNCAP-C5',
  new Array<number>(200).fill(coarseAcres / 200),
  5,
  planOperation({ acres: coarseAcres, widthM: 200, lengthM: 200 }, implement),
);
const coarseOrder: WorkOrderState = {
  ...coarseOrderBase,
  zoneProgress: runCapProgress,
  coverage: {
    ...(coarseOrderBase.coverage as NonNullable<WorkOrderState['coverage']>),
    doneAcres: runCapDoneAcres,
    doneRuns: [],
  },
  progressPct: (runCapDoneAcres / coarseAcres) * 100,
};
const coarseGrid = coverageGridForOrder(coarseOrder);
const coarseRuns =
  coarseGrid === null
    ? []
    : encodeMaskRuns(
        coarseGrid,
        rasterizeOrderCoverage(
          coarseGrid,
          coarseOrder.zones ?? [],
          coarseOrder.zoneProgress ?? {},
          coarseOrder.acres,
        ).mask,
      );
const coarseNotes: string[] = [];
const coarseAdvanced = advanceWorkOrder(
  coarseOrder,
  0.0001 / coarseOrder.areaRateAcH,
  1,
  (note) => coarseNotes.push(note),
);
report.runCapResolutionControl = {
  gridCells: coarseGrid?.cells ?? null,
  encodedRuns: coarseRuns.length,
  cap: WORK_ORDER_MASK_RUN_CAP,
  noteEmitted: coarseNotes.some((note) =>
    note.includes(WORK_ORDER_MASK_FALLBACK_NOTE),
  ),
  noteSample: coarseNotes[0],
  maskDetail: coarseAdvanced.coverage?.maskDetail,
};

// ---------------------------------------------------------------------------
// 5. Cell cap boundary: 100000 cells at cellM 1 ≈ 24.67 acres.
// ---------------------------------------------------------------------------
const boundaryProbe: Record<string, unknown> = {};
for (const acres of [24.5, 24.6, 24.67, 24.68, 24.8, 40]) {
  const grid = coverageGridForOrder({
    fieldId: 'F-001',
    acres,
    coverage: { cellM: 1, doneRuns: [], doneAcres: 0 },
  });
  boundaryProbe[`acres_${acres}`] = grid === null ? null : grid.cells;
}
report.cellCapBoundary = {
  ...boundaryProbe,
  exactMaxCellsAcres: Number(
    (316 * 316 / 4046.8564224).toFixed(4),
  ),
  nextSquareCells: 317 * 317,
  cap: WORK_ORDER_MASK_CELL_CAP,
};

// Whole 40-acre field, cellM 1 -> grid null, advance note is cell-cap.
const wholeFieldOrder = zonedOrder('WO-CELLCAP', [20, 20], 1);
const cellCapGrid = coverageGridForOrder(wholeFieldOrder);
const cellCapNotes: string[] = [];
const cellCapAdvanced = advanceWorkOrder(
  wholeFieldOrder,
  20 / wholeFieldOrder.areaRateAcH,
  1,
  (note) => cellCapNotes.push(note),
);
report.cellCap = {
  gridNull: cellCapGrid === null,
  noteEmitted: cellCapNotes.some((note) =>
    note.includes(WORK_ORDER_MASK_FALLBACK_NOTE),
  ),
  noteSample: cellCapNotes[0],
  maskDetail: cellCapAdvanced.coverage?.maskDetail,
  coverageNote: workOrderCoverageNote(cellCapAdvanced),
  doneRunsCount: cellCapAdvanced.coverage?.doneRuns?.length,
  doneAcres: doneAcresOf(cellCapAdvanced),
  progressPct: cellCapAdvanced.progressPct,
  invariants: (() => {
    try {
      assertCoverageInvariants(cellCapAdvanced);
      return 'ok';
    } catch (error) {
      return String(error);
    }
  })(),
};

// Resolution control: 40 acres at cellM 5 is below the cell cap and full.
const cellM5Order = zonedOrder('WO-CELLCAP-C5', [20, 20], 5);
const cellM5Grid = coverageGridForOrder(cellM5Order);
const cellM5Advanced = advanceWorkOrder(
  cellM5Order,
  20 / cellM5Order.areaRateAcH,
  1,
);
report.cellCapResolutionControl = {
  gridCells: cellM5Grid?.cells ?? null,
  maskDetail: cellM5Advanced.coverage?.maskDetail,
};

// Unsupported resolution is a distinct reason, not a cap.
const unsupportedOrderBase = zonedOrder('WO-RES7', [20, 20], 10);
const unsupportedOrder = {
  ...unsupportedOrderBase,
  coverage: { ...unsupportedOrderBase.coverage!, cellM: 7 },
};
const unsupportedNotes: string[] = [];
const unsupportedAdvanced = advanceWorkOrder(
  unsupportedOrder,
  20 / unsupportedOrder.areaRateAcH,
  1,
  (note) => unsupportedNotes.push(note),
);
report.unsupportedResolution = {
  gridNull: coverageGridForOrder(unsupportedOrder) === null,
  noteSample: unsupportedNotes[0],
  maskDetail: unsupportedAdvanced.coverage?.maskDetail,
  coverageNote: workOrderCoverageNote(unsupportedAdvanced),
};

// ---------------------------------------------------------------------------
// 6. assertCoverageInvariants acceptance / rejection matrix.
// ---------------------------------------------------------------------------
function invariantsCase(
  label: string,
  runs: readonly { r0: number; r1: number; c0: number; c1: number }[],
  doneAcres = 10,
  progressPct?: number,
): string {
  const base = zonedOrder(`WO-INV-${label}`, [20, 20]);
  const candidate: WorkOrderState = {
    ...base,
    coverage: { cellM: 10, doneRuns: runs, doneAcres },
    progressPct: progressPct ?? (doneAcres / base.acres) * 100,
  };
  try {
    assertCoverageInvariants(candidate);
    return 'accepted';
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}
report.invariants = {
  sortedDisjoint: invariantsCase('ok', [
    { r0: 0, r1: 1, c0: 0, c1: 50 },
    { r0: 1, r1: 2, c0: 0, c1: 25 },
  ]),
  permilleBands: invariantsCase('bands', [
    { r0: 0, r1: 1, c0: 0, c1: 100 },
    { r0: 1, r1: 2, c0: 0, c1: 50 },
  ]),
  unsorted: invariantsCase('unsorted', [
    { r0: 1, r1: 2, c0: 0, c1: 50 },
    { r0: 0, r1: 1, c0: 0, c1: 50 },
  ]),
  overlapSameRow: invariantsCase('overlap', [
    { r0: 0, r1: 1, c0: 0, c1: 50 },
    { r0: 0, r1: 1, c0: 25, c1: 60 },
  ]),
  negativeRow: invariantsCase('negrow', [{ r0: -1, r1: 1, c0: 0, c1: 5 }]),
  emptyRun: invariantsCase('empty', [{ r0: 0, r1: 0, c0: 0, c1: 5 }]),
  overCellCap: invariantsCase('overcell', [
    { r0: 0, r1: WORK_ORDER_MASK_CELL_CAP + 1, c0: 0, c1: 1 },
  ]),
  overRunCap: invariantsCase(
    'overruns',
    Array.from({ length: WORK_ORDER_MASK_RUN_CAP + 1 }, (_, index) => ({
      r0: index,
      r1: index + 1,
      c0: 0,
      c1: 1,
    })),
  ),
  doneAcresOverAcres: invariantsCase(
    'overacres',
    [{ r0: 0, r1: 1, c0: 0, c1: 5 }],
    41,
  ),
  progressPctMismatch: invariantsCase(
    'pctmismatch',
    [{ r0: 0, r1: 1, c0: 0, c1: 5 }],
    10,
    99,
  ),
};

// ---------------------------------------------------------------------------
// 7. queueWorkOrder release transition used by preemption.
// ---------------------------------------------------------------------------
const queuedPreempted = queueWorkOrder(
  { ...halfDone, machineId: 'M-1', operatorId: 'W-owner' },
  'probe queue',
);
report.queueRelease = {
  status: queuedPreempted.status,
  machineId: queuedPreempted.machineId,
  operatorId: queuedPreempted.operatorId,
  doneAcresKept: queuedPreempted.coverage?.doneAcres === halfDone.coverage?.doneAcres,
};

console.log(JSON.stringify(report, null, 2));
