# Stage 1 — Sampling

Question: does `soil_test` charge the composite cost and record sampling conditions?

## What works

- `src/farmbench/engine/soil-test.ts#soilTestCompositeCount` returns `max(1, ceil(acres/20))` standard or `/2.5` for `precision_grid`, and `SOIL_TEST_COST_CENTS_PER_COMPOSITE` (1,500) prices each, so `costCents = composites * 1,500` is recorded on the `SoilTestRecord` (source-verified).
- `createSoilTestRecord` stores `samplingConditions`, `warnings`, `invalidatedAnalytes` and `uncertaintyMultiplier`.
- The live `soil_test` tool validates but ignores caller-supplied `samplingConditions`; `src/farmbench/tools/registry/field-work.ts` derives them with `src/farmbench/tools/registry/field-work-advisory.ts#soilTestSamplingConditions` (fertilizer/manure recency, WFPS fractions, seven-day rainfall), so a caller cannot attest good conditions.

## What is broken or missing

- In the opening week `firstHistoryDay` is clamped to 0, so `precipitationHistoryDays` is below 7 and the >50 mm heavy-rain invalidation is skipped (F3).

## Evidence

- Source-verified: `soil-test.ts` lines 220–440; `field-work-advisory.ts` lines 289–360.
