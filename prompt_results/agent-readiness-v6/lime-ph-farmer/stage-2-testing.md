# Stage 2 - Testing

Goal: `soil_test` with field id, `sampling_mode` (standard or precision_grid) and optional zone id; composite cost, sampling conditions, seeded results, 1-3 business-day turnaround, result availability, nitrate credit and zone/prescription creation.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Tool entry | `soil_test` in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, phase `*` (mutation blocked at Night) | source-verified |
| Composite cost | `src/farmbench/engine/soil-test.ts#SOIL_TEST_COST_CENTS_PER_COMPOSITE` 1,500c; composites `max(1, ceil(acres/20))` standard or `/2.5` precision grid (`#soilTestCompositeCount`) | source-verified |
| Sampling conditions | `#assessSoilTestSamplingConditions`: fertilizer/manure within 28 days voids all analytes, WFPS > 0.9, > 50 mm rain in 7 days voids nitrate; uncertainty doubled (`SOIL_TEST_CONDITION_UNCERTAINTY_MULTIPLIER`); derived from state, caller-supplied conditions ignored (`src/farmbench/tools/registry/field-work-advisory.ts#soilTestSamplingConditions`) | source-verified |
| Seeded results | `#createSoilTestRecord` writes composites with seeded analytes | source-verified |
| Turnaround | `#soilTestTurnaroundDays` 1/2/3 business days on a 25/60/15 split, `#addSoilTestBusinessDays` skips weekends; `#soilTestResultAvailable` is the gate | source-verified |
| Nitrate credit | `#soilTestNitrateCredit` with 30-day half-life after `#soilTestAgeDays`; `#settleSoilTestNitrateCredits` applies once on the Night path and stamps the record | source-verified |
| Precision grid | zone/prescription records persist with the pending test; `prescriptionsPending` returned until the lab result is ready (`lat.md/precision-agronomy.md#Soil testing`) | source-verified |
| Caller sampling conditions ignored | `soil_test` validates but ignores caller `samplingConditions` | source-verified |
| Idempotence | a test record is appended once per call; settlement is stamped so the credit cannot apply twice | source-verified |

## Trace

`soil_test` -> cost posting -> `createSoilTestRecord` (composites, pending) -> business-day clock -> `soilTestResultAvailable` -> `recommend_lime`/VRA reads -> `settleSoilTestNitrateCredits` at Night -> soil N pool. The result is never available before its seeded turnaround.

## Verdict

Functional (source-verified).
