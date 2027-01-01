/**
 * Fixed-seed probe 2 — coverage truth carried through a live zoned pass.
 * Seed 1, day 119 morning. Drives the public tools: buy seed, plant, buy a
 * spreader, fertilise Z-01 only, step through the phases.
 * Records the work-order coverage mask/zoneProgress and the settled
 * `workedFraction` in the zone application log.
 * Run: bun <this file>
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  rasterizePasses,
  workedFraction,
} from '../../../../../src/farmbench/engine/spatial/coverage.ts';
import { gridGeometryFor, DirtyChunks } from '../../../../../src/farmbench/engine/spatial/grid.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const day = 119;
const seeded = {
  ...run,
  state: {
    ...run.state,
    clock: { yearIndex: 0, day, phase: 'morning' as const, ticks: (day - 1) * 4 },
  },
};
const session = createSession(seeded);
const state = () => session.run.state;
const call = (n: string, a: any = {}) => invokeTool(session, n, a);
async function step() {
  const r = await invokeTool(session, 'end_phase', {});
  if (
    r.code === 'PHASE_NOT_ALLOWED' &&
    (r.data as any)?.phase === 'reflection'
  ) {
    return invokeTool(session, 'end_day', {});
  }
  return r;
}

const out: any = { seed: '1' };

// Pure mask truth: a half-field pass on the seed-1 40-acre field geometry.
const field = state().fields[0];
const geom = gridGeometryFor(field.widthM, field.lengthM, 1);
const grid = {
  fieldId: field.id,
  widthM: field.widthM,
  heightM: field.lengthM,
  cellM: 1 as const,
  ...geom,
};
const mask = new Float32Array(grid.cells);
const dirty = new DirtyChunks(grid.chunks);
const halfWorked = rasterizePasses(
  grid,
  [
    { startM: 0, widthM: grid.widthM, progressM: 0, lengthM: grid.heightM / 2 },
  ],
  mask,
  dirty,
);
out.maskTruth = {
  cells: grid.cells,
  cellsW: grid.cols,
  cellsH: grid.rows,
  halfWorkedCells: halfWorked,
  workedFraction: workedFraction(mask),
  dirtyChunks: dirty.count,
};
out.coverageFixed = {
  twoZoneHalfField: workedFraction(mask) === 0.5,
};

// Live zoned pass through the public tools.
out.orderSeed = (await call('order_input', { product: 'seed-corn', quantity: 1340000 })).code;
await call('advance_one_day', {});
await call('configure_machine', { machineId: 'row_crop_tractor_150', attachmentId: 'planter_8row', operation: 'plant' });
out.plant = (
  await call('plant_field', {
    fieldId: 'F-001',
    crop_id: 'corn',
    seed_units: 800000,
    machineId: 'row_crop_tractor_150',
    operator: 'W-owner',
  })
).code;
for (let i = 0; i < 6; i++) {
  await step();
  if (state().workOrders.every((w: any) => w.status === 'complete')) break;
}

const buy = await call('buy_machine', { equipmentId: 'lime_capable_spreader', used: true });
const spreaderId = (buy.data as any)?.machineId;
await call('configure_machine', { machineId: 'row_crop_tractor_150', attachmentId: spreaderId, operation: 'fertilize' });
out.orderFertilizer = (await call('order_input', { product: 'fertilizer-n', quantity: 30000 })).code;
await call('advance_one_day', {});

let fert = await call('fertilise_field', {
  fieldId: 'F-001',
  productId: 'fertilizer-n',
  rate_lb_ac: 250,
  zoneId: 'Z-01',
});
let retries = 0;
while (fert.code === 'SMOKE_RESTRICTED' && retries < 6) {
  await call('advance_one_day', {});
  retries += 1;
  fert = await call('fertilise_field', {
    fieldId: 'F-001',
    productId: 'fertilizer-n',
    rate_lb_ac: 250,
    zoneId: 'Z-01',
  });
}
out.smokeRetries = retries;
const woAfterBook = state().workOrders.find((w: any) => w.operation === 'fertilize');
out.booked = {
  code: fert.code,
  data: fert.code === 'OK' ? undefined : fert.data,
  workOrder: woAfterBook === undefined
    ? null
    : {
        id: woAfterBook.id,
        acres: woAfterBook.acres,
        zones: woAfterBook.zones,
        zoneId: woAfterBook.zoneId,
        zoneProgress: woAfterBook.zoneProgress,
        coverage: woAfterBook.coverage,
        coverage2: undefined,
      },
};

for (let i = 0; i < 4; i++) {
  await step();
  const w = state().workOrders.find((x: any) => x.operation === 'fertilize');
  if (w?.status === 'complete') break;
  out[`mid_${i}`] = {
    clock: state().clock,
    status: w?.status,
    zoneProgress: w?.zoneProgress,
    coverageAcres: w?.coverage?.doneAcres,
    maskDetail: w?.coverage?.maskDetail,
  };
}
const woDone = state().workOrders.find((w: any) => w.operation === 'fertilize');
out.settled = {
  clock: state().clock,
  status: woDone?.status,
  zoneProgress: woDone?.zoneProgress,
  doneAcres: woDone?.coverage?.doneAcres,
  orderAcres: woDone?.acres,
  committedZones: woDone?.committedZones,
  zoneApplicationLog: state().fields[0].zoneApplicationLogs ?? null,
  zoneN: Object.fromEntries(
    Object.entries(state().fields[0].zoneSoils ?? {}).map(([k, v]: any) => [
      k,
      Math.round(v.nitrogenKgHa * 10) / 10,
    ]),
  ),
};

// What the agent sees about the completed order's coverage.
const observed = await call('get_observation');
const ordersRead = await call('get_work_orders');
const obsJson = JSON.stringify(observed.data ?? {});
const ordersJson = JSON.stringify(ordersRead.data ?? {});
const orderRow = (Array.isArray(ordersRead.data)
  ? (ordersRead.data as any[])
  : []
).find((row) => row.operation === 'fertilize');
out.observation = {
  code: observed.code,
  hasDoneRuns: /doneRuns/.test(obsJson),
  hasCoverageNote: /coverageNote/.test(obsJson),
  hasWorkedFraction: /workedFraction/.test(obsJson),
};
out.workOrdersRead = {
  code: ordersRead.code,
  hasWorkedFraction: /workedFraction/.test(ordersJson),
  hasCoverageRuns: /coverageRuns/.test(ordersJson),
  row: orderRow === undefined
    ? null
    : {
        id: orderRow.id,
        workedFraction: orderRow.workedFraction,
        coverageRuns: orderRow.coverageRuns,
        coverageNote: orderRow.coverageNote,
        coverageInvariants: orderRow.coverageInvariants,
      },
};

console.log(JSON.stringify(out, null, 2));
