/** Coverage cap regression tests: run-cap reachability, quantization note, cellM validation. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  activateWorkOrder,
  advanceWorkOrder,
  assertCoverageInvariants,
  coverageGridForOrder,
  createWorkOrder,
  type FieldPolygon,
  permilleBandsForProgress,
  reserveWorkOrder,
  WORK_ORDER_MASK_FALLBACK_NOTE,
  WORK_ORDER_MASK_QUANTIZATION_NOTE,
  workOrderCoverageNote,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

const catalog = await loadCatalogBundle();
const plan = { distanceKm: 1, areaRateAcH: 12, timeHours: 1 } as const;

function zoned(id: string, cellM: 1 | 5 | 10, polygon?: FieldPolygon) {
  return activateWorkOrder(
    reserveWorkOrder(
      createWorkOrder({
        id,
        operation: 'till',
        fieldId: 'F-001',
        acres: 40,
        plan,
        createdTick: 0,
        zones: [{ id: 'Z-1', acres: 40 }],
        cellM,
        ...(polygon === undefined ? {} : { coveragePolygon: polygon }),
      }),
      'row_crop_tractor_150',
      'W-owner',
    ),
    0,
  );
}

/** Even-odd XOR of even-column vertical stripes and even-row horizontal stripes. */
function checkerboard(
  grid: NonNullable<ReturnType<typeof coverageGridForOrder>>,
): FieldPolygon {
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
  return { points };
}

/** Even-column vertical stripes: 20 runs per row across a 40-column 5 m grid. */
function verticalStripes(
  grid: NonNullable<ReturnType<typeof coverageGridForOrder>>,
): FieldPolygon {
  const points: { xM: number; yM: number }[] = [];
  for (let col = 0; col < grid.cols; col += 2) {
    points.push(
      { xM: col * grid.cellM, yM: 0 },
      { xM: (col + 1) * grid.cellM, yM: 0 },
      { xM: (col + 1) * grid.cellM, yM: grid.heightM },
      { xM: col * grid.cellM, yM: grid.heightM },
    );
  }
  return { points };
}

describe('coverage run-cap reachability', () => {
  test('a complex coverage polygon exceeds the run cap and falls back to permille bands', () => {
    const grid = coverageGridForOrder(zoned('WO-CAP-GRID', 5));
    if (grid === null) throw new Error('expected a 5 m grid');
    const polygon = checkerboard(grid);
    const order = zoned('WO-CAP-RUN', 5, polygon);
    const notes: string[] = [];
    const advanced = advanceWorkOrder(order, 1_000, 1, (note) => {
      notes.push(note);
    });
    expect(advanced.status).toBe('complete');
    expect(advanced.coverage?.maskDetail).toBe('run-cap');
    expect(advanced.coverage?.doneRuns).toEqual(
      permilleBandsForProgress(
        advanced.zones ?? [],
        advanced.zoneProgress ?? {},
      ),
    );
    expect(
      notes.some(
        (note) =>
          note.includes(WORK_ORDER_MASK_FALLBACK_NOTE) &&
          note.includes('run-cap 512'),
      ),
    ).toBe(true);
    expect(workOrderCoverageNote(advanced)).toEqual({
      mapState: 'simplified',
      reason: 'run-cap',
      capValue: 512,
    });
    expect(() => assertCoverageInvariants(advanced)).not.toThrow();
  });

  test('the public start_work_order path can reach the run cap with a coveragePolygon', async () => {
    const { createRun } = await import(
      '../../../src/farmbench/engine/facade.ts'
    );
    const { createSession, invokeTool } = await import(
      '../../../src/farmbench/runner/dispatcher.ts'
    );
    const grid = coverageGridForOrder(
      {
        fieldId: 'F-001',
        acres: 40,
        coverage: { cellM: 5, doneRuns: [], doneAcres: 0 },
      },
      { widthM: 200, lengthM: 809 },
    );
    if (grid === null) throw new Error('expected a 5 m field grid');
    const polygon = verticalStripes(grid);
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const created = await invokeTool(session, 'start_work_order', {
      operation: 'till',
      fieldId: 'F-001',
      zones: ['Z-01', 'Z-02'],
      cellM: 5,
      coveragePolygon: polygon.points,
    });
    expect(created.code).toBe('OK');
    const orderId = (created.data as { id: string }).id;
    const activated = await invokeTool(session, 'activate_work_order', {
      workOrderId: orderId,
      machineId: 'row_crop_tractor_150',
      operatorId: 'W-owner',
      attachmentId: 'chisel_plow_12ft',
    });
    expect(activated.code).toBe('OK');
    await invokeTool(session, 'end_phase');
    const notices = session.run.state.notices;
    expect(
      notices.some(
        (notice) =>
          notice.code === 'WORK_ORDER_MASK_FALLBACK' &&
          String(notice.message).includes(WORK_ORDER_MASK_FALLBACK_NOTE) &&
          String(notice.message).includes('run-cap 512'),
      ),
    ).toBe(true);
  });
});

describe('coverage quantization note', () => {
  test('a resolution-driven mask drift is not reported as a cap fallback', () => {
    expect(WORK_ORDER_MASK_QUANTIZATION_NOTE).not.toBe(
      WORK_ORDER_MASK_FALLBACK_NOTE,
    );
    const order = zoned('WO-CAP-QUANT', 10);
    const notes: string[] = [];
    const advanced = advanceWorkOrder(order, 2, 1, (note) => {
      notes.push(note);
    });
    expect(advanced.coverage?.maskDetail).toBe('full');
    expect(
      notes.some((note) => note.includes(WORK_ORDER_MASK_FALLBACK_NOTE)),
    ).toBe(false);
    expect(() => assertCoverageInvariants(advanced)).not.toThrow();
  });

  test('a fresh order has no coverage note until the first advance', () => {
    const order = zoned('WO-CAP-FRESH', 10);
    expect(workOrderCoverageNote(order)).toBeUndefined();
  });
});

describe('coverage input validation', () => {
  test('invalid cellM is rejected instead of coerced to 10', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const result = createOperationWorkOrder(state, 'till', {
      fieldId: field.id,
      zones: [{ id: field.zones?.[0]?.id ?? 'Z-1', acres: field.acres }],
      cellM: 3,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect((result.data as { field?: string }).field).toBe('cellM');
  });

  test('cellM without zone scoping is rejected', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const result = createOperationWorkOrder(state, 'till', {
      fieldId: field.id,
      cellM: 1,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect((result.data as { field?: string }).field).toBe('cellM');
  });

  test('an explicit cellM is honored on the tool create path', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const result = createOperationWorkOrder(state, 'till', {
      fieldId: field.id,
      zones: [
        { id: 'Z-01', acres: 20 },
        { id: 'Z-02', acres: 20 },
      ],
      cellM: 1,
    });
    expect(result.code).toBe('OK');
    expect(result.state.workOrders.at(-1)?.coverage?.cellM).toBe(1);
  });

  test('coveragePolygon without zone scoping is rejected', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const result = createOperationWorkOrder(state, 'till', {
      fieldId: field.id,
      coveragePolygon: [
        { xM: 0, yM: 0 },
        { xM: 10, yM: 0 },
        { xM: 10, yM: 10 },
      ],
    });
    expect(result.code).toBe('VALIDATION_ERROR');
  });
});

describe('agent-facing coverage observability', () => {
  test('observation and get_work_orders publish bounded coverage summary', async () => {
    const { buildObservation } = await import(
      '../../../src/farmbench/engine/observe.ts'
    );
    const { observeToolEntries } = await import(
      '../../../src/farmbench/tools/registry/observe.ts'
    );
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const proposed = zoned('WO-OBS-ACTIVE', 1);
    const terminal = {
      ...zoned('WO-OBS-TERM', 1),
      status: 'complete' as const,
      progressPct: 100,
      coverage: {
        cellM: 1,
        doneAcres: 40,
        doneRuns: [{ r0: 0, r1: 1, c0: 0, c1: 100 }],
        maskDetail: 'cell-cap' as const,
      },
    };
    const withOrders = {
      ...state,
      workOrders: [proposed, terminal],
    };
    const observation = buildObservation(withOrders, { catalog });
    const activeView = observation.workOrders?.find(
      (order) => order.id === 'WO-OBS-ACTIVE',
    );
    expect(activeView?.coverageRuns).toBe(0);
    expect(activeView?.coverageInvariants).toBe('pass');
    expect(activeView?.cellM).toBe(1);
    const entry = observeToolEntries.find(
      (candidate) => candidate.tool.name === 'get_work_orders',
    );
    if (entry === undefined) throw new Error('missing get_work_orders');
    const result = entry.tool.invoke(withOrders, {});
    const rows = result.data as {
      id: string;
      coverageNote?: unknown;
      coverageRuns?: number;
      coverageInvariants?: string;
    }[];
    const terminalRow = rows.find((row) => row.id === 'WO-OBS-TERM');
    expect(terminalRow?.coverageNote).toEqual({
      mapState: 'simplified',
      reason: 'cell-cap',
      capValue: 100_000,
    });
    expect(terminalRow?.coverageRuns).toBe(1);
    expect(terminalRow?.coverageInvariants).toBe('pass');
  });
});
