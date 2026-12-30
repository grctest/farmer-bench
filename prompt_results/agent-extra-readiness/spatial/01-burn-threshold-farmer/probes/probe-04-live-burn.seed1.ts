/**
 * Fixed-seed dispatcher probe 4 — live burn at the zone boundary.
 * Sets the clock to day 119 morning (planting window; seed 1), then drives the
 * public tool surface only: order seed -> advance one day -> configure planter
 * -> plant_field -> buy a used lime_capable_spreader -> order fertilizer-n ->
 * fertilise_field zone Z-01 at the pass maximum (250 lb/ac) -> advance to the
 * Night close. Compares Z-01 vs Z-02 burn and qDay.
 * Run: bun prompt_results/agent-extra-readiness/spatial/01-burn-threshold-farmer/probes/probe-04-live-burn.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { burnFactorsForSoil } from '../../../../../src/farmbench/engine/spatial-nutrients-spray-health.ts';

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
const zoneN = () =>
  Object.fromEntries(
    Object.entries(state().fields[0].zoneSoils ?? {}).map(([k, v]: any) => [
      k,
      Math.round(v.nitrogenKgHa * 10) / 10,
    ]),
  );

const out: any = { seed: '1', setup: { clockStart: seeded.state.clock } };

// 1. Seed purchase + planting through the dispatcher.
out.orderSeed = (await call('order_input', { product: 'seed-corn', quantity: 1340000 })).code;
await call('advance_one_day', {});
await call('configure_machine', { machineId: 'row_crop_tractor_150', attachmentId: 'planter_8row', operation: 'plant' });
const plant = await call('plant_field', { fieldId: 'F-001', crop_id: 'corn', seed_units: 1206000, machineId: 'row_crop_tractor_150', operator: 'W-owner' });
out.plant = { code: plant.code, zones: (plant.data as any)?.zones, acres: (plant.data as any)?.acres };
await step();
out.plantPhase1 = { zoneProgress: (state().workOrders[0] as any)?.zoneProgress, zonesPlanted: (state().fields[0].zones ?? []).map((z: any) => ({ id: z.id, crop: z.cropStand?.cropId ?? null })) };
await step();
out.plantPhase2 = { zoneProgress: (state().workOrders[0] as any)?.zoneProgress, status: state().workOrders[0]?.status };
await step();
await step();

// 2. Seed-1 fleet has no `fertilize`-capable implement; buy a used spreader.
const buy = await call('buy_machine', { equipmentId: 'lime_capable_spreader', used: true });
out.spreader = { code: buy.code, machineId: (buy.data as any)?.machineId ?? null, delivered: (buy.data as any)?.delivered ?? null };
const spreaderId = (buy.data as any)?.machineId;
out.configureSpreader = (await call('configure_machine', { machineId: 'row_crop_tractor_150', attachmentId: spreaderId, operation: 'fertilize' })).code;

// 3. Fertilizer pass on Z-01 only at the per-pass maximum.
out.orderFertilizer = (await call('order_input', { product: 'fertilizer-n', quantity: 30000 })).code;
await call('advance_one_day', {});
out.beforePass = {
  clock: state().clock,
  zoneN: zoneN(),
  fieldSoilN: Math.round(state().fields[0].soil.nitrogenKgHa * 10) / 10,
};
const fert = await call('fertilise_field', {
  fieldId: 'F-001',
  productId: 'fertilizer-n',
  rate_lb_ac: 250,
  zoneId: 'Z-01',
  machineId: 'row_crop_tractor_150',
  operator: 'W-owner',
});
out.fertiliseCall = { code: fert.code, workOrderStatus: (fert.data as any)?.workOrderStatus ?? null };
for (let i = 0; i < 4; i++) {
  await step();
  const w = state().workOrders.find((x: any) => x.operation === 'fertilize');
  if (w?.status === 'complete') break;
}
out.afterPass = {
  clock: state().clock,
  zoneN: zoneN(),
  fieldSoilN: Math.round(state().fields[0].soil.nitrogenKgHa * 10) / 10,
  zoneApplicationLog: state().fields[0].zoneApplicationLogs ?? null,
  zoneStand: (state().fields[0].zones ?? []).map((z: any) => ({
    id: z.id,
    yieldPotentialPerAcre: z.cropStand?.yieldPotentialPerAcre ?? null,
    yieldUnit: z.cropStand?.yieldUnit ?? null,
  })),
};

// 4. Advance to a Night close that settles qDay and the burn receipt.
let gq: any = null;
for (let i = 0; i < 5; i++) {
  await step();
  gq = state().gridQuality?.fields?.['F-001'] ?? gq;
}
out.nightClose = {
  clock: state().clock,
  qDay: gq?.qDay,
  qDayByZone: gq?.qDayByZone,
  burn: gq?.burn,
};

// 5. Whole-field scalar comparison at the same soil pools.
const demandN = 283.8 * ((out.afterPass.zoneStand?.[0]?.yieldPotentialPerAcre ?? 100) / (catalog.crops.crops.find((c: any) => c.id === 'corn')?.yield_ceiling.quantity ?? 100));
out.scalarComparison = {
  derivedDemandN: Math.round(demandN * 10) / 10,
  fieldMeanBurn: burnFactorsForSoil({
    soilNitrogenKgHa: state().fields[0].soil.nitrogenKgHa,
    soilPhosphorusKgHa: state().fields[0].soil.phosphorusKgHa,
    soilPotassiumKgHa: state().fields[0].soil.potassiumKgHa,
    totalNitrogen: demandN,
    totalPhosphorus: 53.76448,
    totalPotassium: 204.56128,
  }),
  zoneZ01SoilBurn: burnFactorsForSoil({
    soilNitrogenKgHa: state().fields[0].zoneSoils?.['Z-01']?.nitrogenKgHa ?? 0,
    soilPhosphorusKgHa: state().fields[0].soil.phosphorusKgHa,
    soilPotassiumKgHa: state().fields[0].soil.potassiumKgHa,
    totalNitrogen: demandN,
    totalPhosphorus: 53.76448,
    totalPotassium: 204.56128,
  }),
};

// 6. What does the agent's grid tool show after the close?
const gridTool = await call('get_grid_status', { fieldId: 'F-001' });
const gridRow = ((gridTool.data as any)?.grids ?? [])[0] ?? {};
out.agentVisibleGrid = {
  code: gridTool.code,
  rowKeys: Object.keys(gridRow).sort(),
  liveGridKeys: Object.keys(gridRow.liveGrid ?? {}).sort(),
  lodKeys: Object.keys(gridRow.liveGrid?.lod ?? {}).sort(),
  hasBurnReceipt: JSON.stringify(gridRow).includes('burn'),
  hasNutrient: /nitrogenKgHa/.test(JSON.stringify(gridRow)),
  fieldQDay: gridRow.liveGrid?.lod?.fieldQDay ?? null,
  qDayByZone: gridRow.liveGrid?.lod?.qDayByZone ?? null,
  cellM: gridRow.liveGrid?.cellM ?? null,
};

console.log(JSON.stringify(out, null, 2));
