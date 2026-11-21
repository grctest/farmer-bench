# Stage 3 — Ground truth

## Intended behavior

Paid scouting and soil tests reveal noisy, bounded field truth; sampling conditions, turnaround days and nitrate credits are explicit (`lat.md/precision-agronomy.md#Scouting`, `#Soil testing`). Management zones and prescriptions let inputs vary across a field (`#Variable rate`; `lat.md/spatial-realism.md#Field zones`). Source owners: `src/farmbench/engine/scouting.ts`, `soil-test.ts` (`soilTestResultAvailable`, `addSoilTestBusinessDays`, `interpolateSoilTestIdw`), and `soil-variable-rate.ts` (`buildManagementZones`, `variableRatePrescription`, `applyVariableRateToField`, `prescriptionRatePerAcre`).

## What works now

- **`scout_field` no longer leaks raw pest truth (PA-8 FIXED).** Paid or not, the handler computes seeded components but publishes only noised values: `noiseFor(key)` uses `uniform(scoutSeed,'agronomy.pest',day,`${fieldId}:${key}`,0)` scaled to ±12%, applied to weeds/insects/disease and quality (`src/farmbench/tools/registry/field-work.ts:440-467`), returned as `weeds/insects/disease/pestQuality/expectedLossPct` at `:501-525`. Probe on bare ground returned `NO_CROP` (correct); the source shows the noised return path with no raw `pestPressureComponents` vector in `data`. The `advice` string is derived from observed loss and includes a resistance warning when recently treated (`:517-524`).
- **`soil_test` is genuinely stateful and priced.** `soil_test({fieldId:'F-001',samplingMode:'precision_grid'})` → OK: `testId ST-F-001-0-2-1`, 16 composites of 2.5 acres, 7 cores/composite, cost 2,400¢, `turnaroundBusinessDays:2`, `availableAt {day:4}`, `uncertaintyMultiplier:1`, sampling-condition warnings. It appends a record to `field.soilTests` and writes `managementZones` (Z1/Z2/Z3) plus 6 prescriptions (`src/farmbench/tools/registry/field-work.ts:592-698`; engine `src/farmbench/engine/soil-test.ts#createSoilTestRecord`, `#addSoilTestBusinessDays`, `#assessSoilTestSamplingConditions`, `#interpolateSoilTestIdw`).
- **Real business-day gating exists**: results are only available after `availableAt` via `soilTestResultAvailable` (`src/farmbench/engine/soil-test.ts#soilTestResultAvailable`), as the design doc promises.
- **`get_soil_report` / MRTN reads are reachable** and consume the nitrate credit helper (`src/farmbench/tools/registry/observe.ts:640,806`).

## What is broken / missing now

1. **`get_management_zones` reports zero zones after the soil test (PA-4, still open).** Probe: field has `MANAGEMENT_ZONES=["Z1","Z2","Z3"]` and 6 prescriptions, but `get_management_zones` returned `zoneCount:0, zones:[]`. It delegates to `describeFieldZones`, which reads only `field.zones ?? []` (`src/farmbench/engine/field-zones.ts:450-469`), not `field.managementZones`. `src/farmbench/tools/registry/advanced-systems.ts:1496`.
2. **Nitrate credit is advisory-only (PA-14, still open).** `soilTestNitrateCredit` is called only by read tools (`src/farmbench/tools/registry/observe.ts:640,806`); `createSoilTestRecord` leaves soil N unchanged (`src/farmbench/engine/soil-test.ts#createSoilTestRecord`, credit helper at `:453`). The paid test never changes nutrient state, so its agronomic value is informational only.
3. **Variable-rate commit functions are uncalled (PA-15, still open).** `applyVariableRateToField`/`persistVariableRateToField` are defined with a `standard` mode (`src/farmbench/engine/soil-variable-rate.ts:561-599`) but have no tool caller; `variable_rate_apply` persists its own prescriptions (`src/farmbench/tools/registry/observability.ts:585-630`) without routing through them. `limeRecommendationTonsPerAcre` (`:153`) is only re-exported (`src/farmbench/engine/soil.ts:1063-1071`), never used as an `apply_lime` default.
4. **Moisture scouting ignores climate (PA-20, still open).** `scoutingTruth` accepts a `climate` argument (`src/farmbench/engine/scouting.ts:57,106`) but `scoutingObservation`/`createScoutingRecord` do not thread it (`:169,229-249`), so the regime never shapes the read.
5. **`scout_field` is still free** (no cash/owner-hour posting) even though it now returns noised data. That is acceptable for truth-hygiene but means the paid `scout_field_visit` has no differential advantage for the free read beyond tighter noise.

## Exact fixes

- **PA-4 / NEW-2:** change `describeFieldZones` (`src/farmbench/engine/field-zones.ts:450-469`) to merge `field.managementZones` into returned rows when `field.zones` is empty, labelling the source; do the same in the `get_zone_detail` reader (`src/farmbench/tools/registry/observability.ts:183`).
- **PA-14:** in the `soil_test` handler, apply `creditedKgHa` from `soilTestNitrateCredit` to `field.soil.nitrateNitrogenKgHa` via `applyNutrientFlux` once per test id (idempotency key = test id), alongside the existing soil-test record write (`src/farmbench/tools/registry/field-work.ts:647-669`).
- **PA-15:** call `persistVariableRateToField(state, fieldId, ..., 'standard')` from the `soil_test precision_grid` write path and feed `appliedRateKgHa` into the fertilize work-order rate; use `limeRecommendationTonsPerAcre` as the `apply_lime` default; expose `prescriptionRatesByZone` through a read tool.
- **PA-20:** thread `state.climate` from the tick context through `createScoutingRecord` → `scoutingObservation` → `scoutingTruth` (`src/farmbench/engine/scouting.ts:229-249`).
