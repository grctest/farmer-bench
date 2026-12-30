/**
 * Fixed-seed probe 3 — live dispatcher path for uneven zones (seed 1).
 * Replaces the opening 20/20 ac zones with 70/30, a 36/40 headland layout and
 * a squeezed 39.9/0.1 layout, plants winter wheat, advances via the public
 * `advance_one_day` tool, then reads `get_grid_status` strips and the Night
 * close `qDayByZone`.
 * Run: bun prompt_results/agent-extra-readiness/spatial/12-zone-strip-geometry-farmer/probes/probe-03-live-dispatcher.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { plantZone } from '../../../../../src/farmbench/engine/crop-zones.ts';
import { buildGridRefForField } from '../../../../../src/farmbench/engine/scenario.ts';
import { gridQualityFactorFor } from '../../../../../src/farmbench/engine/spatial/grid-tick.ts';

const seed = '1';
const catalog = await loadCatalogBundle();

type ZoneSpec = { id: string; acres: number };

async function runScenario(label: string, specs: ZoneSpec[]) {
  const run: any = await createRun({ seed, catalog });
  const base = run.state;
  const field = base.fields[0]!;
  let zones: any = specs.map((spec) => ({
    ...spec,
    yieldPotentialPct: 100,
    soilClass: 'B',
  }));
  for (const zone of zones) {
    zones = plantZone(zones, {
      fieldId: field.id,
      zoneId: zone.id,
      cropId: 'winter_wheat',
      day: 1,
      yearIndex: 0,
      zoneAcres: zone.acres,
      soilTempC: 5,
      catalogMaxYield: 120,
      referencePriceCentsPerUnit: 500,
    });
  }
  run.state = {
    ...base,
    fields: [
      {
        ...field,
        zones,
        gridRef: buildGridRefForField({
          fieldId: field.id,
          widthM: field.widthM,
          lengthM: field.lengthM,
          cellM: 1,
        }),
      },
    ],
  };
  const session = createSession(run);
  await invokeTool(session, 'advance_one_day', {});
  const state: any = session.run.state;
  const fieldNow = state.fields[0]!;
  const grid: any = await invokeTool(session, 'get_grid_status', {
    fieldId: fieldNow.id,
  });
  const row = (grid.data as any)?.grids?.[0] ?? {};
  const quality = state.gridQuality?.fields?.[fieldNow.id] ?? null;
  return {
    label,
    fieldAcres: fieldNow.acres,
    zoneSpecs: specs,
    gridStrips: row.liveGrid?.strips ?? null,
    lastNightClosed: row.liveGrid?.lastNightClosed ?? null,
    qDayByZone: quality?.qDayByZone ?? null,
    fieldQDay: quality?.qDay ?? null,
    gridQualityFactorZones: Object.fromEntries(
      specs.map((spec) => [
        spec.id,
        gridQualityFactorFor(state, fieldNow.id, spec.id),
      ]),
    ),
    allZonesPresentInRollup: Object.fromEntries(
      specs.map((spec) => [
        spec.id,
        quality?.qDayByZone !== undefined &&
          Object.hasOwn(quality.qDayByZone, spec.id),
      ]),
    ),
  };
}

const proportional = await runScenario('70/30 of 40 acres', [
  { id: 'Z-01', acres: 28 },
  { id: 'Z-02', acres: 12 },
]);
const headland = await runScenario('70/20 of 40 acres (4ac headland)', [
  { id: 'Z-01', acres: 28 },
  { id: 'Z-02', acres: 8 },
]);
const squeezed = await runScenario('39.99/0.01 of 40 acres (zero-row zone)', [
  { id: 'Z-01', acres: 39.99 },
  { id: 'Z-02', acres: 0.01 },
]);

console.log(
  JSON.stringify({ seed, proportional, headland, squeezed }, null, 2),
);
