# Stage 4 — Timing (fall-anhydrous blocks, wet-spring retention, nitrate decay)

The agent must respect fall anhydrous soil-temperature gates, price wet-spring N loss, and account for nitrate-credit decay over time.

## Intended behavior

`lat.md/nutrient-herd-detail.md#Timing and retention`: `fallAnhydrousAllowed` blocks warm-soil fall application, and `wetSpringRetention` / `nitrateCreditDecay` adjust retained nitrogen over time. `lat.md/precision-agronomy.md#Soil testing` pins soil-test turnaround and nitrate credit.

## What works now

- `fallAnhydrousAllowed` (`src/farmbench/engine/nutrient-timing.ts:19`) correctly returns false for anhydrous before day 274 or soil ≥ 10 °C; `wetSpringRetention` (`:32`) returns the retained fraction (fall base loss 0.25, spring 0.08, wetness-scaled, inhibitor credit). Both are called by `fallNitrogenAssessment` (`src/farmbench/engine/nutrient-recommendations.ts:274`), which `cornNitrogenRecommendation` surfaces as `fallAssessment` and a `fallAdjustedLbNPerAcre` gross-up (`:513-524`).
- **Nitrate-credit decay is live in the soil-test path.** `soilTestNitrateCredit` (`src/farmbench/engine/soil-test.ts:453`) attenuates the measured credit with `freshnessFactor = 0.5 ** (ageDays / SOIL_TEST_NITRATE_HALF_LIFE_DAYS)` when `activeGrowingConditions` is true, else 1 (`:484-486`). Probe: a soil-test credit of 30.375 kg/ha shifted the exposed corn-after-soybean band from 135–160 to 107.9–132.9 lb N/ac (`probe-nitro-flow.ts`); after a growing corn crop aged the test, the band reverted toward 135–160 as the credit decayed.
- Business-day turnaround is correctly gated: `soilTestTurnaroundDays` and `addSoilTestBusinessDays` (`src/farmbench/engine/soil-test.ts:300,308`) put a 2-business-day test sampled on day 1 at `availableAt.day:3`, and `soilTestResultAvailable` gates reads on it (probe: test result `pending` then `complete` after advancing). The `soil_test` tool applies the credit at sampling time (`src/farmbench/tools/registry/field-work.ts:785-815`).

## What is broken or missing now

- **Fall-anhydrous and wet-spring rules are advisory-only and unreachable** (NM-2, High). Neither `fallAnhydrousAllowed`, `wetSpringRetention`, nor `fallNitrogenAssessment` is called by any tool handler; their only non-test caller is `cornNitrogenRecommendation` (itself not a tool, stage 2). `fertilise_field` does not check `soilTempC`, `applicationDay`, nitrogen form, or inhibitor at all — its work-order handler (`src/farmbench/tools/registry-work-orders.ts:416-620`) only validates rate/product/acres and computes staging/spreader/spill warnings. A steward cannot query a fall block, and the engine will happily apply fall anhydrous to warm soil. Probed F-001 at day 280 had `soilTempC: -1.5` and `trafficable: false`, but those values never gate a fertilizer order.
- **`nitrateCreditDecay` is dead code** (NM-5, Medium). It has no callers outside its definition (`src/farmbench/engine/nutrient-timing.ts:53`); the live decay is the inline formula in `soilTestNitrateCredit`. The published helper and the live mechanic can drift, and an agent reasoning from the docs (`lat.md/nutrient-herd-detail.md#Timing and retention`) would look for a tool that does not exist.
- **Nitrate credit is banked before the lab result is available.** `soil_test` applies `creditedKgHa` to field soil N at the sampling call (`src/farmbench/tools/registry/field-work.ts:809-815`) even though `soilTestResultAvailable` is false until day 3. The agent gets the full N benefit on day 1 while the `get_soil_report`/band tools only report the credit as available later — a timing inconsistency that rewards sampling early.

## Exact fixes

1. Add a `get_fall_n_assessment` read-only tool that forwards `{form, rateLbNPerAcre, applicationDay, soilTempC, inhibitorUsed, springPrecipMm}` to `fallNitrogenAssessment` and publishes `allowed`, `retentionFactor`, `warnings`, plus `enablingTool: 'fertilise_field'` (NM-2).
2. Enforce the gate in the fertilizer work-order completion at `src/farmbench/tools/registry-work-orders.ts:404-620`: when `growthStageAtApplication` indicates a fall N form and `fallAnhydrousAllowed(...)` is false, reject with `FALL_N_BLOCKED` and report the soil temperature/day; when `wetSpringRetention` is below 0.9, attach the existing `wet_spring_loss` warning to the work-order result.
3. Either delete `nitrateCreditDecay` or make `soilTestNitrateCredit` call it with `SOIL_TEST_NITRATE_HALF_LIFE_DAYS` so the documented helper is the single implementation (NM-5).
4. Move the `applyNutrientFlux` credit in `src/farmbench/tools/registry/field-work.ts:809-815` behind `soilTestResultAvailable(test, state.clock)`, applying it on the first tick the result becomes available (idempotently by test id), so benefit and visibility coincide.
