/**
 * Fixed-seed probe 5 — short-horizon zoned rollup calibration (seed 1).
 *
 * F-05 noted that the committed reference year is unzoned and the default
 * opening split is 20/20, so no small committed artifact records a zoned
 * seed-1 run's final `qDayByZone` and zone NAV. A full 365-day live run is
 * outside this environment's compute guardrail (~35 min via the dispatcher),
 * so this probe records the same quantities over two live dispatcher days on
 * an uneven 30/10 ac layout and asserts the published zone lines reconcile to
 * the scored growing-crop bucket.
 *
 * Run: bun prompt_results/agent-extra-readiness/spatial/05-zone-rollup-farmer/probes/probe-05-zoned-rollup-calibration.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { plantZone } from '../../../../../src/farmbench/engine/crop-zones.ts';
import { buildGridRefForField } from '../../../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../../../src/farmbench/engine/scoring.ts';
import { zoneGrowingLines } from '../../../../../src/farmbench/engine/zone-observability.ts';

const seed = '1';
const run: any = await createRun({ seed });
const base = run.state;
const field = base.fields[0]!;
let zones: any = [
  { id: 'Z-01', acres: 30, yieldPotentialPct: 105, soilClass: 'B' },
  { id: 'Z-02', acres: 10, yieldPotentialPct: 85, soilClass: 'B' },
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
for (let day = 0; day < 2; day += 1) {
  await invokeTool(session, 'advance_one_day', {});
}
const state: any = session.run.state;
const zoneQuality = state.gridQuality?.fields?.[field.id];
const nav = computeNav(state);
const lines = zoneGrowingLines(state);
const zonesTotal = lines.lines.reduce((sum, line) => sum + line.valueCents, 0);
console.log(
  JSON.stringify(
    {
      seed,
      layout: { 'Z-01': 30, 'Z-02': 10 },
      day: state.clock.day,
      qDay: zoneQuality?.qDay ?? null,
      qDayByZone: zoneQuality?.qDayByZone ?? null,
      growingCrops: nav.growingCrops,
      zoneLinesSum: zonesTotal,
      zoneLines: lines.lines.map((line) => ({
        zoneId: line.zoneId,
        valueCents: line.valueCents,
      })),
      zoneLinesReconcile: zonesTotal === nav.growingCrops,
      fullYearArtifact: 'not regenerated (compute guardrail; see verification.md)',
    },
    null,
    2,
  ),
);
