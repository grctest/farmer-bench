# Stage 3 — Ground truth

Can the agent scout, soil-test, build management zones and prescriptions, and turn sampling into a real nutrient change?

Intended behavior: `lat.md/precision-agronomy.md#Scouting` prices visits and bounds noisy findings; `#Soil testing` defines sampling conditions, turnaround and nitrate credit; `#Variable rate` defines zones and prescriptions. `lat.md/spatial-realism.md#Field zones` explains that real `field.zones` exist only under `realism_v1`, while `standard` carries management zones.

## What works now

- `scout_field` is reachable and publishes noised pest/quality reads with a provisional economic threshold, not raw `pestPressureComponents` (PA-8 fixed). Noise is seeded ±12% and tightened by sensors/subscriptions (`src/farmbench/tools/registry/field-work.ts:530-570`); bare ground correctly returns `NO_CROP`.
- `soil_test {samplingMode:'precision_grid'}` is fully functional and **now writes real zones/prescriptions**: probe returned 16 composites, cost 2,400¢, turnaround 2 business days, `managementZones` Z-01..Z-03 and 6 prescriptions. `precisionGridPrescription` calls `persistVariableRateToField(...,'standard')` (`src/farmbench/tools/registry/field-work.ts:1305-1353`), so `lat.md/precision-agronomy.md#Variable rate` is now realized under `standard`.
- **Nitrate credit is live (PA-14 fixed):** the handler applies `creditedKgHa` to `field.soil` via `applyNutrientFlux`, idempotently keyed by test id (`field-work.ts:778-815`). Probe: soil nitrate 35 → 71.07 kg/ha with `appliedNitrateCreditKgHa 36.07`.
- `get_zone_detail` resolves management zones under `standard` (`src/farmbench/tools/registry/observability.ts:248-259`), and `get_field_status` reports them through the merged seam.
- `variable_rate_apply` now accepts Z-01..Z-03 under `standard` and persists audited per-zone plans (`fieldZoneIds` merges both seams at `observability.ts:70-75`; handler at `:466-597`). This closes v2's critical PA-2.
- Sampling-condition and turnaround machinery is present and used (`src/farmbench/engine/soil-test.ts#assessSoilTestSamplingConditions`, `#soilTestResultAvailable`, `#addSoilTestBusinessDays`).

## What is broken or missing now

- **`get_management_zones` still reports zero zones (PA-4, High).** Probe after the soil test: `zoneCount:0, zones:[]`, while `get_field_status` showed 3. Cause: `src/farmbench/tools/registry/advanced-systems.ts:1565` calls `describeFieldZones` from `src/farmbench/engine/field-zones.ts:450-469`, which reads only `field.zones`.
- **Zone-scoped `soil_test` rejects management zones (NEW-5, Medium).** Probe with `zoneId:'Z-01'` after zones existed → `ZONE_NOT_FOUND`. Validation checks `(field.zones ?? [])` only (`src/farmbench/tools/registry/field-work.ts:700-713`).
- **No standalone zone-building/prescription tool (NEW-4, Low).** `listTools()` has no `build_management_zones` or `variable_rate_prescription`; the engine helpers `buildManagementZones`/`variableRatePrescription` (`src/farmbench/engine/soil-variable-rate.ts:74,180`) are reachable only indirectly through `soil_test precision_grid`. An agent cannot author a custom zone map or re-run a prescription without paying for another soil test.
- **Lime recommendation and rate-into-work-order remain uncalled (PA-15 residual).** `limeRecommendationTonsPerAcre` (`soil-variable-rate.ts:153`) is still export-only; `prescriptionRatesByZone`/`fieldPrescriptionRatesByZone` (`:332,347`) have no tool consumers. The prescription's per-zone rates are stored, but fertiliser work orders still take a caller-supplied rate.
- **Climate is not threaded into scouting (PA-20, Medium).** `scoutingTruth`/`scoutingObservation`/`createScoutingRecord` now accept `climate` (`src/farmbench/engine/scouting.ts:57,175,238`), but the caller at `src/farmbench/tools/registry/info-economy.ts:591-598` passes no climate, so moisture scouting ignores the run regime.

## Exact fixes

1. **PA-4:** switch `src/farmbench/tools/registry/advanced-systems.ts#managementZonesTool:1565` to `describeManagementZoneSeam`, or merge `managementZones` in `describeFieldZones` (`field-zones.ts:450-469`).
2. **NEW-5:** in `src/farmbench/tools/registry/field-work.ts:701-713`, validate `zoneId` against `field.zones ?? field.managementZones` (the same merged set used by `fieldZoneIds`).
3. **NEW-4:** add read/write tools exposing `buildManagementZones`, `variableRatePrescription` and `prescriptionRatesByZone` with a typed `zones[]` schema, or document `soil_test precision_grid` as the single supported authoring path in `lat.md/precision-agronomy.md#Variable rate`.
4. **PA-15 residual:** use `limeRecommendationTonsPerAcre` as the default for `apply_lime`, and have `fertilise_field` read `fieldPrescriptionRatesByZone(field, productId)` when no explicit rate is supplied.
5. **PA-20:** pass `climate: state.climate` into `createScoutingRecord` at `src/farmbench/tools/registry/info-economy.ts:591` and confirm `scoutingTruth` consumes it.
