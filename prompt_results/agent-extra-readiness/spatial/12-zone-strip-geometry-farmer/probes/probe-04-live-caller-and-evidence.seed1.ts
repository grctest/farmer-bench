/**
 * Fixed-seed probe 4 — live caller chain and year-scale evidence (seed 1).
 * Confirms the Night close writes zone rollups, grid quality reaches scoring,
 * the observation surface does not carry strip geometry, and records the
 * committed seed-1 year artifacts that exist instead of a live 365-day run.
 * Run: bun prompt_results/agent-extra-readiness/spatial/12-zone-strip-geometry-farmer/probes/probe-04-live-caller-and-evidence.seed1.ts
 */
import { readFileSync } from 'node:fs';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { plantZone } from '../../../../../src/farmbench/engine/crop-zones.ts';
import { buildGridRefForField } from '../../../../../src/farmbench/engine/scenario.ts';
import { gridQualityFactorFor } from '../../../../../src/farmbench/engine/spatial/grid-tick.ts';
import {
  computeNav,
  navAssetTotalCents,
  navLiabilityTotalCents,
} from '../../../../../src/farmbench/engine/scoring.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run: any = await createRun({ seed, catalog });
const base = run.state;
const field = base.fields[0]!;
const specs = [
  { id: 'Z-01', acres: 28 },
  { id: 'Z-02', acres: 12 },
];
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
for (let dayIndex = 0; dayIndex < 2; dayIndex += 1) { await invokeTool(session, 'advance_one_day', {}); }
const state: any = session.run.state;
const fieldNow = state.fields[0]!;
const quality = state.gridQuality?.fields?.[fieldNow.id] ?? null;

const grid: any = await invokeTool(session, 'get_grid_status', {
  fieldId: fieldNow.id,
});
const gridRow = (grid.data as any)?.grids?.[0] ?? {};
const observation = buildObservation(state, { catalog });
const obsJson = JSON.stringify(observation);

const navWithQuality = computeNav(state);
const flatState = {
  ...state,
  gridQuality: {
    fields: {
      ...state.gridQuality.fields,
      [fieldNow.id]: {
        ...quality,
        qDay: 1,
        qDayByZone: { 'Z-01': 1, 'Z-02': 1 },
      },
    },
  },
};
const navFlat = computeNav(flatState);

const referenceYear = JSON.parse(
  readFileSync(
    new URL('../../../../../docs/reference/scripted-year-baseline.json', import.meta.url),
    'utf8',
  ),
);
const bench = JSON.parse(
  readFileSync(
    new URL('../../../../../realism/bench/bench.json', import.meta.url),
    'utf8',
  ),
);

console.log(
  JSON.stringify(
    {
      seed,
      liveCaller: {
        stateGridQualityPresent: quality !== null,
        qDayByZone: quality?.qDayByZone ?? null,
        fieldQDay: quality?.qDay ?? null,
        gridQualityFactorZones: Object.fromEntries(
          specs.map((spec) => [
            spec.id,
            gridQualityFactorFor(state, fieldNow.id, spec.id),
          ]),
        ),
        stripsFromTool: gridRow.liveGrid?.strips ?? null,
      },
      scoring: {
        navWithQuality:
          navAssetTotalCents(navWithQuality) -
          navLiabilityTotalCents(navWithQuality),
        navWithFlatQuality:
          navAssetTotalCents(navFlat) - navLiabilityTotalCents(navFlat),
        growingCropsWithQuality: navWithQuality.growingCrops,
        growingCropsFlat: navFlat.growingCrops,
        growingCropsMoves:
          navWithQuality.growingCrops !== navFlat.growingCrops,
      },
      observation: {
        mentionsStrips: /strips/.test(obsJson),
        mentionsHeadland: /headland/i.test(obsJson),
        mentionsGridRef: /gridRef/.test(obsJson),
      },
      committedYearArtifacts: {
        referenceYear: {
          kind: referenceYear.kind,
          ruleset: referenceYear.ruleset,
          days: referenceYear.days,
          seeds: referenceYear.seeds,
          hasQDayField: /qDay/.test(JSON.stringify(referenceYear)),
        },
        bench: {
          kind: bench.kind,
          mode: bench.mode,
          seed: bench.seed,
          ticks: bench.ticks,
          gridEnabled: bench.fullYear?.gridEnabled ?? null,
          cells: bench.fullYear?.cells ?? null,
          finalStateHash: bench.fullYear?.finalStateHash ?? null,
          hasQDayField: /qDay/.test(JSON.stringify(bench)),
        },
      },
      limitation:
        'No live 365-day dispatcher year was run; see verification.md. Year-scale evidence is the committed seed-1 tick bench and unit tests, neither of which records qDayByZone.',
    },
    null,
    2,
  ),
);
