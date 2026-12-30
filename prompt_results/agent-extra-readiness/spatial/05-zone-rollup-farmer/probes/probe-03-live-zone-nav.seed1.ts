/**
 * Fixed-seed probe 3 — live dispatcher path for uneven zones, field quality
 * and NAV (seed 1, realism_v1).
 *
 * The opening field is an equal 20/20 ac split, so this probe replaces the
 * zone layout with 36/4 ac and plants a hardy stand in both zones, then
 * advances five days through the public `advance_one_day` tool. It records
 * the Night-close qDayByZone, then varies one zone's qDay and reads the NAV
 * breakdown and the per-zone NAV lines to check the weighting and whether
 * the published breakdown agrees with the scored total.
 *
 * Run: bun prompt_results/agent-extra-readiness/spatial/05-zone-rollup-farmer/probes/probe-03-live-zone-nav.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { plantZone } from '../../../../../src/farmbench/engine/crop-zones.ts';
import { computeNav } from '../../../../../src/farmbench/engine/scoring.ts';
import { zoneGrowingLines } from '../../../../../src/farmbench/engine/zone-observability.ts';
import { zoneCropValues } from '../../../../../src/farmbench/engine/realism/zone-nav.ts';
import { buildGridRefForField } from '../../../../../src/farmbench/engine/scenario.ts';
import { lastGridTickStats } from '../../../../../src/farmbench/engine/spatial/grid-tick.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run: any = await createRun({ seed, catalog });
const base = run.state;
const field = base.fields[0]!;

let zones: any = [
  { id: 'Z-01', acres: 36, yieldPotentialPct: 110, soilClass: 'B' },
  { id: 'Z-02', acres: 4, yieldPotentialPct: 90, soilClass: 'B' },
];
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

const perDay: Array<Record<string, unknown>> = [];
for (let day = 0; day < 5; day += 1) {
  await invokeTool(session, 'advance_one_day', {});
  const state: any = session.run.state;
  const fieldNow: any = state.fields[0];
  const quality = state.gridQuality?.fields?.[fieldNow.id];
  perDay.push({
    day: state.clock.day,
    ticks: state.clock.ticks,
    qDay: quality?.qDay ?? null,
    qDayByZone: quality?.qDayByZone ?? null,
    gdd: fieldNow.zones[0]?.cropStand?.gddAccrued ?? null,
    growingCrops: computeNav(state).growingCrops,
  });
}

const stateAfter: any = session.run.state;
const fieldAfter: any = stateAfter.fields[0];
const qualityAfter: any = stateAfter.gridQuality?.fields?.[fieldAfter.id];

// Public grid readout after ticks (uses process-local lastGridTickStats).
const grid: any = await invokeTool(session, 'get_grid_status', {
  fieldId: fieldAfter.id,
});
const gridRow = (grid.data as any)?.grids?.[0] ?? {};
const tickStat = lastGridTickStats().find(
  (stat: any) => stat.fieldId === fieldAfter.id,
);

// Vary one zone's closed quality in the same seeded run and read NAV.
function withZoneQ(state: any, q1: number, q2: number): any {
  const current = state.gridQuality.fields[fieldAfter.id];
  return {
    ...state,
    gridQuality: {
      fields: {
        ...state.gridQuality.fields,
        [fieldAfter.id]: {
          ...current,
          qDay: (q1 * 36 + q2 * 4) / 40,
          qDayByZone: { 'Z-01': q1, 'Z-02': q2 },
        },
      },
    },
  };
}

const variants: Record<string, any> = {};
for (const [label, q1, q2] of [
  ['flat', 1, 1],
  ['bigZoneLow', 0.2, 1],
  ['smallZoneLow', 1, 0.2],
] as const) {
  const variantState = withZoneQ(stateAfter, q1, q2);
  session.run.state = variantState;
  const nav: any = await invokeTool(session, 'get_nav_breakdown', {
    section: 'zones',
    limit: 10,
  });
  const lines = zoneGrowingLines(variantState);
  computeNav(variantState);
  variants[label] = {
    qDayByZone: { 'Z-01': q1, 'Z-02': q2 },
    zoneCropValues: zoneCropValues(variantState, variantState.fields[0]),
    growingCrops: nav.data?.components?.growingCrops ?? null,
    zonesTotal: nav.data?.zonesTotal ?? null,
    zonesLines: (nav.data?.zones ?? []).map((line: any) => ({
      zoneId: line.zoneId,
      valueCents: line.valueCents,
    })),
    zoneLinesSum: lines.lines.reduce(
      (sum: number, line: any) => sum + line.valueCents,
      0,
    ),
  };
}

const flat = variants['flat'].growingCrops;
console.log(
  JSON.stringify(
    {
      seed,
      unevenLayout: {
        zones: zones.map((zone: any) => ({
          id: zone.id,
          acres: zone.acres,
        })),
        burnCellsByZone: qualityAfter?.burn?.byZone ?? null,
      },
      perDay,
      afterTicks: {
        qDay: qualityAfter?.qDay ?? null,
        qDayByZone: qualityAfter?.qDayByZone ?? null,
        gridToolExposesQDayByZone:
          gridRow.liveGrid?.lod?.qDayByZone ?? null,
        lastGridTickStatsQDayByZone:
          tickStat?.qDayByZone ?? null,
      },
      navWeighting: {
        variants,
        navDeltaBigZoneLow: variants['bigZoneLow'].growingCrops - flat,
        navDeltaSmallZoneLow: variants['smallZoneLow'].growingCrops - flat,
        bigZoneLowPenaltyLarger:
          flat - variants['bigZoneLow'].growingCrops >
          flat - variants['smallZoneLow'].growingCrops,
        breakdownMatchesScoredTotal:
          variants['bigZoneLow'].zoneLinesSum ===
          variants['bigZoneLow'].growingCrops,      },
    },
    null,
    2,
  ),
);
