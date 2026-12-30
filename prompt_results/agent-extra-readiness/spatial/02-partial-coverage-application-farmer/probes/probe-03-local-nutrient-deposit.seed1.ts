/**
 * Fixed-seed probe 3 — local nutrient deposit on a partial pass.
 * Drives the exported zone kernel directly (real state mutation) using the
 * seed-1 field's real zone soils: two 20-acre zones, 2x rate on one zone, and
 * a half-zone pass.
 * Run: bun <this file>
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import {
  applyFertilizerToZones,
  coverageCappedRate,
} from '../../../../../src/farmbench/engine/spatial-nutrients-spray-health.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const field = run.state.fields[0];
const baseSoil = (field.zoneSoils as any)?.['Z-01'] ?? field.soil;
const zones: any[] = [
  { id: 'Z-01', acres: 20, soil: { ...baseSoil } },
  { id: 'Z-02', acres: 20, soil: { ...baseSoil } },
];

const read = (zs: any[]) =>
  Object.fromEntries(
    zs.map((z) => [z.id, Math.round(z.soil.nitrogenKgHa * 100) / 100]),
  );

const out: any = { seed: '1', baseNitrogenKgHa: baseSoil.nitrogenKgHa };

out.doubleRateWholeHalf = (() => {
  const r = applyFertilizerToZones(zones, {
    fieldId: 'F-001',
    workOrderId: 'WO-PROBE-A',
    productId: 'fertilizer-n' as any,
    rateLbPerAcre: 200,
    targetZoneIds: ['Z-01'],
    yearIndex: 0,
    day: 120,
    workedFraction: 1,
  });
  return { before: read(zones), after: read(r.zones), log: r.log };
})();

out.doubleRateHalfZone = (() => {
  const r = applyFertilizerToZones(zones, {
    fieldId: 'F-001',
    workOrderId: 'WO-PROBE-B',
    productId: 'fertilizer-n' as any,
    rateLbPerAcre: 200,
    targetZoneIds: ['Z-01'],
    yearIndex: 0,
    day: 120,
    workedFraction: 0.5,
  });
  return {
    effectiveCappedRate: coverageCappedRate(200, 0.5),
    after: read(r.zones),
    logRate: r.log[0]?.ratePerAcre,
    logWorkedFraction: r.log[0]?.workedFraction,
  };
})();

console.log(JSON.stringify(out, null, 2));
