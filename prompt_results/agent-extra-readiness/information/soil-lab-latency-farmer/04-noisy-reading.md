# Stage 4 — Noisy reading

Question: do `interpolateSoilTestIdw` and sampling conditions change the reported value?

## What works

- Condition warnings set `uncertaintyMultiplier = SOIL_TEST_CONDITION_UNCERTAINTY_MULTIPLIER` (doubling), applied inside `measureComposite`, and invalidated analytes omit values entirely (source-verified, `createSoilTestRecord`).
- `src/farmbench/engine/soil-test.ts#interpolateSoilTestIdw` builds a bounded IDW raster (rows × columns ≤ 10,000) over six analyte keys, excluding invalidated analytes, validating composite locations inside the field and finite analyte values (lines 588–665). `get_soil_report` publishes it only for precision-grid tests (observe.ts line 968).
- Composite analytes carry seeded noise per composite (`measureComposite` on the `agronomy.soil_test` stream with per-composite phase), so two tests on the same field differ deterministically by seed/day.

## What is broken or missing

- The standard-mode test has no per-composite location, so no IDW surface exists there (documented); only precision-grid tests show zones/prescriptions before/after result.

## Evidence

- Source-verified: `soil-test.ts` lines 255–310, 380–440, 588–665; `observe.ts` lines 940–980.
