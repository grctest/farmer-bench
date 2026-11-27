import { createRun } from './src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from './src/farmbench/runner/dispatcher.ts';
import { gridEntryFor, lastGridTickStats, resetGridTickStore } from './src/farmbench/engine/spatial/grid-tick.ts';
import { burnFactorsForSoil } from './src/farmbench/engine/spatial-nutrients-spray-health.ts';
import { fertilizerNutrientApplication } from './src/farmbench/engine/fertilizer.ts';
import { cropPotentialNutrientUptakeKgHa } from './src/farmbench/engine/nutrient-demand.ts';

const brief = (r: any) => ({ ok: r.ok, code: r.ok ? 'OK' : r.code });
const mean = (a: Float32Array) => a.reduce((x, y) => x + y, 0) / a.length;
const out: Record<string, unknown> = {};

function snap(s: any, seed: string, fieldId: string, zoneId: string, totalN: number) {
  const f = s.run.state.fields[0] as any;
  const e = gridEntryFor(seed, fieldId, s.gridWorld);
  const gN = e ? mean(e.field.layers.nitrogenKgHa) : NaN;
  const zN = f.zoneSoils?.[zoneId]?.nitrogenKgHa ?? f.soil.nitrogenKgHa;
  return {
    fieldSoilN: f.soil.nitrogenKgHa,
    zoneSoilN: zN,
    gridNLayerMean: gN,
    qDay: lastGridTickStats()[0]?.fieldQDay ?? null,
    burnIfGridN: burnFactorsForSoil({ soilNitrogenKgHa: gN, soilPhosphorusKgHa: 0, soilPotassiumKgHa: 0, totalNitrogen: totalN, totalPhosphorus: 0, totalPotassium: 0 }).burnFactor,
    burnIfZoneN: burnFactorsForSoil({ soilNitrogenKgHa: zN, soilPhosphorusKgHa: 0, soilPotassiumKgHa: 0, totalNitrogen: totalN, totalPhosphorus: 0, totalPotassium: 0 }).burnFactor,
  };
}

const totalN = cropPotentialNutrientUptakeKgHa('corn', 'nitrogen', 1) ?? 0;
const nPerLb = fertilizerNutrientApplication('fertilizer-n', 1, 1).nitrogenKgHa ?? 0;
const rate = Math.max(100, Math.ceil(((2.2 * totalN - 95) / nPerLb) * 10) / 10);

for (const mode of ['control', 'fertilize'] as const) {
  resetGridTickStore();
  const run = await createRun({ seed: '1', rulesetId: 'realism_v1', spatial: { cellM: 10 } });
  const s = createSession(run);
  const f = s.run.state.fields[0] as any;
  const zoneId = f.zones[0].id;
  await invokeTool(s, 'end_phase', {});
  const before = snap(s, run.seed, f.id, zoneId, totalN);

  let order: any = null;
  if (mode === 'fertilize') {
    const ord: any = await invokeTool(s, 'order_input', { product: 'fertilizer-n', quantity: 5000 });
    out.orderInput = brief(ord);
    for (let i = 0; i < 8; i += 1) await invokeTool(s, 'end_phase', {});
    const start: any = await invokeTool(s, 'fertilise_field', { operation: 'fertilize', fieldId: f.id, productId: 'fertilizer-n', rateLbPerAcre: rate, zoneId, acres: f.acres, machineId: 'utility_tractor_75', operator: 'W-owner' });
    const woId = (start.data as any)?.id;
    order = { start: brief(start), woId, effectData: (start.data as any)?.effectData };
    for (let i = 0; i < 40; i += 1) {
      await invokeTool(s, 'end_phase', {});
      const o = (s.run.state.workOrders as any[]).find((x) => x.id === woId);
      if (o?.status === 'complete' || o?.status === 'cancelled') { order.finalStatus = o.status; break; }
    }
  } else {
    for (let i = 0; i < 48; i += 1) await invokeTool(s, 'end_phase', {});
  }
  const after = snap(s, run.seed, f.id, zoneId, totalN);
  out[mode] = { rate, before, after, order, applicationLogs: (s.run.state.fields[0] as any).zoneApplicationLogs?.[zoneId]?.length ?? 0 };
}
console.log(JSON.stringify(out, null, 2));
