/**
 * Fixed-seed dispatcher probe 5 — post-fix verification of F1/F5/F6/F7/F9.
 * Drives the public tool surface on seed 1: plants corn, buys a used spreader,
 * fertilises Z-01 at the per-pass maximum, then advances to a Night close and
 * checks that the threshold table is on a tool, the settled q_day/burn receipt
 * and season mean are agent-visible, and the zone rows carry soil/q_day/burn.
 * Run: bun prompt_results/agent-extra-readiness/spatial/01-burn-threshold-farmer/probes/probe-05-fixes.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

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
const call = (n: string, a: any) => invokeTool(session, n, a);
async function step() {
  const r = await invokeTool(session, 'end_phase', {});
  if (r.code === 'PHASE_NOT_ALLOWED' && (r.data as any)?.phase === 'reflection') {
    return invokeTool(session, 'end_day', {});
  }
  return r;
}

const out: any = { seed: '1' };

// F1: threshold table on a tool.
const thresholds = await call('get_burn_thresholds', {});
const tData = (thresholds.data as any) ?? {};
out.thresholdTool = {
  code: thresholds.code,
  tableRows: Array.isArray(tData.table) ? tData.table.length : 0,
  cropCount: Array.isArray(tData.crops) ? tData.crops.length : 0,
  corn: (tData.crops ?? []).find((c: any) => c.cropId === 'corn') ?? null,
  fieldSpatial: (tData.fields ?? [])[0] ?? null,
};

// Plant + buy spreader + fertilise Z-01 at the pass maximum.
await call('order_input', { product: 'seed-corn', quantity: 2000000 });
await call('advance_one_day', {});
await call('configure_machine', {
  machineId: 'row_crop_tractor_150',
  attachmentId: 'planter_8row',
  operation: 'plant',
});
const plant = await call('plant_field', {
  fieldId: 'F-001',
  crop_id: 'corn',
  seed_units: 1206000,
  machineId: 'row_crop_tractor_150',
  operatorId: 'W-owner',
});
out.plant = plant.code;
await step();
await step();
await step();
await step();
const buy = await call('buy_machine', {
  equipmentId: 'lime_capable_spreader',
  used: true,
});
const spreaderId = (buy.data as any)?.machineId;
out.spreader = { code: buy.code, machineId: spreaderId };
out.configureSpreader = (
  await call('configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: spreaderId,
    operation: 'fertilize',
  })
).code;
await call('order_input', { product: 'fertilizer-n', quantity: 30000 });
await call('advance_one_day', {});
const fert = await call('fertilise_field', {
  fieldId: 'F-001',
  productId: 'fertilizer-n',
  rate_lb_ac: 250,
  zoneId: 'Z-01',
  machineId: 'row_crop_tractor_150',
  operatorId: 'W-owner',
});
out.fertilise = { code: fert.code, data: fert.data };
for (let i = 0; i < 4; i++) {
  await step();
  const w = state().workOrders.find((x: any) => x.operation === 'fertilize');
  if (w?.status === 'complete') break;
}
let gq: any = null;
for (let i = 0; i < 5; i++) {
  await step();
  gq = state().gridQuality?.fields?.['F-001'] ?? gq;
}
out.nightClose = {
  qDay: gq?.qDay,
  qDayByZone: gq?.qDayByZone,
  seasonQDay: gq?.seasonQDay,
  seasonQDayByZone: gq?.seasonQDayByZone,
  burnedZ01: gq?.burn?.byZone?.['Z-01']?.burnedCells ?? null,
  burnedZ02: gq?.burn?.byZone?.['Z-02']?.burnedCells ?? null,
};

// F5: settled q_day/burn receipt + F6 spatial gate.
const gridTool = await call('get_grid_status', { fieldId: 'F-001' });
const gridRow = ((gridTool.data as any)?.grids ?? [])[0] ?? {};
out.gridTool = {
  code: gridTool.code,
  quality: gridRow.quality ?? null,
  hasBurnReceipt: JSON.stringify(gridRow).includes('burn'),
};

// F5/F6/F9: field status spatial block + zone rows.
const fieldStatus = await call('get_field_status', {
  field_ids: ['F-001'],
  include_zones: true,
});
const fieldRow = ((fieldStatus.data as any)?.fields ?? [])[0] ?? {};
out.fieldStatus = {
  code: fieldStatus.code,
  spatial: fieldRow.spatial ?? null,
  zoneRows: (fieldRow.zones ?? []).map((z: any) => ({
    zoneId: z.zoneId,
    qDay: z.qDay ?? null,
    burn: z.burn ?? null,
    hasSoil: z.soil !== undefined,
    soilKeys: z.soil === undefined ? [] : Object.keys(z.soil).sort(),
  })),
};

console.log(JSON.stringify(out, null, 2));
