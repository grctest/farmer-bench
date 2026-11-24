# Stage 2 — Testing

Composite sampling cost, conditions, turnaround and results.

## Intended behavior

`lat.md/precision-agronomy.md#Soil testing` describes composite cost and delayed results.

## What works now (source-verified)

- `SOIL_TEST_COST_CENTS_PER_COMPOSITE`, `createSoilTestRecord`, `soilTestResultAvailable`, turnaround helpers and IDW interpolation remain implemented (`src/farmbench/engine/soil-test.ts`), with the v2 nitrate-credit fix retained (re-derived in v3).
- `buildVariableRatePersistence` now derives per-zone lime prescriptions from a completed test (`src/farmbench/engine/soil-variable-rate.ts:556-574`).

## What is broken or missing now

- Buffer pH, the key input to `limeRecommendationTonsPerAcre`, is still not measured (`soil-variable-rate.ts:162` defaults 6.8).

## Exact fixes

1. Add a derived/measured buffer pH to `SoilTestAnalytes` and expose it in `get_soil_report`.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
