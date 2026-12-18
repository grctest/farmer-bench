# Stage 3 — Recommendation authority

**Stage verdict: Fail.** `authoritativeCreditedNRecommendation` is a shared *rate* helper, but it takes the soil-nitrate credit as a caller-supplied input, so it does not consume "the same credit" across paths. The advice path, the fertilizer-order path and the settlement path each compute a different credited amount for the same test, and no path checks whether the test has already been settled.

## Complete trace

| Element | Source-verified detail |
|---|---|
| Public tool (advice) | `get_corn_mrtn_n_rate_band` (`src/farmbench/tools/registry/observe.ts:690`, order 18, phase `'*'`, `schemaWithExtraArgs` with `previousCropId`/`fieldId` at `:696-701`). |
| Advice handler | `observe.ts:702-...`: picks the newest available test (`:759-767`), `nitrateCredit = soilTestNitrateCredit(test, clock, field.cropStand !== undefined)` (`:768-775`), `nitrateCreditLbAc = creditedKgHa × 0.892179` (`:776-777`, local `KG_HA_TO_LB_ACRE` at `:167`), then `authoritativeCreditedNRecommendation({...soilNitrateLbNPerAcre: nitrateCreditLbAc})` (`:789-798`). |
| Public tool (order) | `fertilise_field` (`field-work.ts:589`, order 16) and the scheduler `operation:'fertilize'` branch (`scheduler.ts:371-372`), both → `createFertilizerWorkOrder` (`registry-work-orders.ts:1358`). |
| Order handler credit | `registry-work-orders.ts:1608-1620`: newest available test, then `soilTestNitrateCredit(latest, clock, false)` — hardcoded non-growing. `:1621-1632`: `decayedNitrateCreditLbPerAcre = nitrateCreditDecay(kgHaToLbAc(measuredKgHa), ageDays, halfLifeDays)` with **`nitrateCreditDecay` default `halfLifeDays = 60`** (`nutrient-timing.ts:129-144`). `:1652-1660` calls `authoritativeCreditedNRecommendation` with `soilNitrateLbNPerAcre: decayedNitrateCreditLbPerAcre`. |
| Mutation | Advice is read-only (`state` returned unchanged). The order creates a work order; it warns when the requested rate is below the credited rate (`:1662-1666`) but does not override the caller rate. |
| Night caller | None on the advice path. The order is settled by the normal work-order completion path; settlement of the test is the Night chain of stage 2. |
| Observation | `adjustmentsApplied: ['soil_test_nitrate']` and `creditKinds` on the MRTN tool (`:812-829`); the order echoes `corn_underfed` warnings and engine credited rate. |
| Ledger effect | Advice: none. Order: inventory reservation + work-order postings on activation/settlement (out of scope for credit authority). |
| Exact symbols | `nutrient-recommendations.ts#authoritativeCreditedNRecommendation` (`:463-483`), `#cornNitrogenRecommendation` (`:579-731`, soil nitrate netted at `:627,:633,:647-664`), `soil-test.ts#soilTestNitrateCredit` (`:485-526`), `nutrient-timing.ts#nitrateCreditDecay` (`:129-144`). |
| Evidence class | **source-verified**. |

## Evidence matrix

| Claim | Evidence class | Source symbol | Finding | Gate |
|---|---|---|---|---|
| Both paths call the shared rate helper | source-verified | `observe.ts:789`, `registry-work-orders.ts:1652` → `authoritativeCreditedNRecommendation:463-483` | none | Effective |
| Rate helper consumes a caller-supplied credit | source-verified | input type `Parameters<typeof cornNitrogenRecommendation>[0]` includes `soilNitrateLbNPerAcre` (`:586`); netted at `:627-633` | F-03 | Recommendation authority |
| Advice uses weighted credit, growth-gated, 30-day | source-verified | `observe.ts:771-777` → `soilTestNitrateCredit:516-518` | F-03 | Recommendation authority |
| Order uses raw measured value, no growth gate, 60-day decay | source-verified | `registry-work-orders.ts:1620` (`false`), `:1621-1632` (`measuredKgHa`, 60-day default) | F-03 | Recommendation authority |
| Same test yields materially different credit | source-verified (arithmetic) | at age 30 d on a growing field: advice `0.5×measured`, order `0.5^(30/60)=0.707×measured` | F-03 | Recommendation authority |
| Neither path checks `nitrateCreditSettlement` | source-verified | no guard at `soilTestNitrateCredit:485-526` or in either consumer | F-02 | Effective |
| No-double-count rule protects only the *soybean embedded* credit | source-verified | `cornNitrogenRecommendation:643-650` (subtracts embedded 40 lb only); nothing analogous for a settled soil test | F-02 | Recommendation authority |

## Assessment

The shared helper correctly centralises the MRTN band, credit kinds and the "do not subtract the embedded soybean credit twice" rule (`:643-650`). It does **not** centralise the nitrate credit: that value is an input, and the two producers of the input disagree. On a growing field a 30-day-old test reduces the advised rate by roughly half the measured nitrate, but the fertilizer order is told the credit is ~70% of the measured value — a ~41% relative discrepancy that changes the authoritative rate the agent acts on. Because neither producer checks the settlement stamp, the credit survives into the recommendation after it has already been applied to the soil pool. This is the seam's central failure and is why the stage is scored Fail.
