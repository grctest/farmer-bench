# Stage 7 — Decision

Question: does the credit change a real `fertilise_field` nitrogen rate?

## What works

- The settled credit is real soil N (`applyNutrientFlux`), so it changes the soil pool every downstream crop uptake and burn check reads.
- Advisory reads consume it: `get_corn_mrtn_n_rate_band` subtracts an available test's credit from the MRTN min/max with `adjustmentsApplied: ['soil_test_nitrate']`, and `fieldWorkToolEntries` reports `appliedNitrateCreditKgHa` (source-verified per `lat.md/precision-agronomy.md#Soil testing`).
- `src/farmbench/tools/registry-work-orders.ts` reads the latest available test for its corn-on-corn recommendation and warns when a requested N rate is below it (lines ~1441–1455).

## What is broken or missing

- The fertilizer work order does not set the rate from the credit; it warns only. An agent may ignore the warning and over-apply, so the credit's decision effect depends on the agent (F4). The rate ceiling (`FERTILIZER_MAX_RATE_LB_PER_ACRE`) is enforced, but not the credit.

## Evidence

- Source-verified: `registry-work-orders.ts` lines 1440–1460; `settleSoilTestNitrateCredits`.
