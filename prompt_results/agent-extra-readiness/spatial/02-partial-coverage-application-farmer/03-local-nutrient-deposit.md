# Stage 3 — Local nutrient deposit (fertilizer)

**Question:** driving `applyFertilizerToZones` on half the field at a doubled rate, does only
the worked zone gain N/P/K and burn locally instead of a whole-field mean?

**Docs read:** `lat.md/spatial-internals.md#Cell nutrient and spray health`,
`lat.md/engine-support.md#Zone commits and spatial health`,
`lat.md/crop-operations.md#Nutrient uptake and settlement`.

## Live caller chain (source-verified)

```
scheduler/index.ts#runScheduler (:1167 and :2661)
  -> crop-zone-commit.ts#applyZoneDECommit (:754; case 'fertilize' :1413)
    -> spatial-nutrients-spray-health.ts#applyFertilizerToZones (:519)
       -> coverageCappedRate (:488) -> fertilizerZoneApplication (:511) -> applyNutrientFlux
    -> crop-zone-commit.ts#writeZonePlots (:1608) writes field.zoneSoils[zoneId]
    -> crop-zone-commit.ts#queueZoneRasterDeltas (:1570) feeds grid-tick.ts#applyZoneCommitDeltas
```

## What works

- Only target zones mutate: `applyFertilizerToZones` maps over zones and returns untouched
  zones by reference (`spatial-nutrients-spray-health.ts:556–566`). Non-target half keeps its
  soil, so there is no whole-field mean dilution.
- `fertilizerZoneApplication` uses the full rate with a `treatedAreaFraction` of 1
  (`:511–516`) rather than the legacy `rate × fraction` dilution, and `nitrogenEfficacy`
  from `crop-operations.ts#nitrogenRetentionEfficacyForOrder` is applied per zone
  (`crop-zone-commit.ts:1397–1422`) so wet-spring/split-N credits are not over-credited.
- The deposit is persisted: `zoneApplicationLogs[workOrderId:zoneId]` carries product, rate,
  rate unit, `workedFraction`, year/day (`:1641–1660`), and `zoneSoils` are mirrored into the
  grid rasters by `queueZoneRasterDeltas` (`:1570–1594`).
- Live burn thresholds come from one authority: `engine/crop-nutrients.ts:284` and
  `engine/spatial/kernels.ts:160` both import `burnFactorsForSoil`
  (`spatial-nutrients-spray-health.ts#burnFactorsForSoil`, :250–297).

## What is broken or missing

- **The partial-rate cap never fires in production.** `coverageCappedRate` returns
  `rate * min(1, workedFraction)` (`:488–504`), but on the live path `workedFraction` is
  either `undefined` (`scheduler/index.ts:2661` unzoned fan-out; no tool sets
  `effectData.workedFraction`) or `1` (`crop-zone-commit.ts#zoneWorkedFraction`, :167–174,
  called only from `newlyCompletedZones` where `zoneProgress >= 100`). Therefore a doubled
  rate over one half-field zone deposits **2× the full-rate concentration on the worked half**,
  which is exactly the outcome the docs say the cap prevents
  (`lat.md/spatial-internals.md#Cell nutrient and spray health`: "a 2× rate over half a field
  cannot deposit double concentration on the covered half").
- **No agent input can set the worked fraction.** `workedFraction` is absent from
  `tools/input-schema-fallbacks.ts`, from `field-work.ts#ZONE_SCOPE_PROPERTIES`, and from
  `registry-work-orders.ts`; the persona can only target whole zones at a chosen rate.
- **Per-zone N/P/K is not agent-observable after the pass.**
  `tools/registry/observability.ts#getZoneDetail` returns no `zoneSoils` nutrient values
  (`:1336–1371`), `get_soil_report` is lab-test history, and `get_grid_status` exposes only
  moisture/qDay (`tools/registry/grid.ts:49–132`). The agent cannot directly confirm "only
  the worked half gained N/P/K".
- **`applyCropNutrientUptakeToCell` has no live caller** (grep: only its definition at
  `:310`). Its Liebig/burn math is duplicated in `engine/spatial/kernels.ts#nutrientCellTick`,
  so the published function is advisory. `nutrientQualityByZone` (`:429`) and
  `cellSoilAfterWeather` (`:443`) are likewise unpublished-in-practice helpers.
- `rollupZoneScalars` (`engine/field-zones.ts:289–295`) rolls up `weedSeedbank`, `sprayDamage`,
  `pestLevel`, `diseaseLevel` and `progress` but **not** soil N/P/K, so zone nutrient truth
  reaches settlement only through the grid kernel path, not the field-stand scalar path.

## Fix

- In `crop-zone-commit.ts#applyZoneDECommit`, derive `workedFraction` from the coverage mask
  (`workedCells / zoneCells` via `engine/spatial/coverage.ts#workedFraction`) rather than
  `zoneProgress/100`, and pass it for every D/E application including the unzoned fan-out at
  `scheduler/index.ts:2661`. Then `coverageCappedRate` will scale 2× over half to the
  full-rate equivalent as documented.
- Add `zoneSoils.{nitrogen,phosphorus,potassium}KgHa` to `getZoneDetail` and a rolled-up
  nutrient line to `get_field_status` so the local gain is observable.
- Either call `applyCropNutrientUptakeToCell` from `spatial/kernels.ts#nutrientCellTick` or
  delete the duplicate and mark the helper advisory in `lat.md/engine-support.md`.

**Evidence:** source-verified; no runtime probe (see README).
