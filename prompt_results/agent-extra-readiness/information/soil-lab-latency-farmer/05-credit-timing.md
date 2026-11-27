# Stage 5 — Credit timing

## Question

Is `soilTestNitrateCredit` applied only after the result is available, and does its age math behave during the season?

## Intended contract (docs)

`lat.md/precision-agronomy.md#Soil testing:15-17` lists nitrate credit among the soil-test outputs and says results are gated before conversion to credit. `soil-test.ts#soilTestNitrateCredit:452-494` attenuates the credit by a 30-day half-life *only while a crop is actively growing*.

## What works

- The credit computation is bounded and defensive: it returns `null` when bulk density is missing, when nitrate/all analytes are invalidated, or when composites are empty (`:458-474`), and reports `measuredKgHa`, `freshnessFactor`, `creditedKgHa`, `ageDays`, `halfLifeDays` (`:487-493`).
- The advisory consumer is correctly gated: `get_corn_mrtn_n_rate_band` filters by `soilTestResultAvailable` before calling the credit helper (`observe.ts:628-644`) and subtracts `lbPerAcre` from the MRTN min/max (`:680-687`). `P1`: min 135 before availability → 107.900062875 after, with `adjustmentsApplied:['soil_test_nitrate']`.
- The report's credit is also gated (`observe.ts:805-811, 894-914`) and reports `activeGrowingConditions` from `field.cropStand !== undefined`.

## What is broken or missing for an AI agent

- **Real credit is applied at submission, not at availability.** `soil_test` computes `soilTestNitrateCredit(test, state.clock, field.cropStand !== undefined)` at `field-work.ts:793-799` and immediately mutates `candidate.soil` with `applyNutrientFlux` (`:817-822`). `P1`: at day 1 the report was `pending` with no composites, yet soil nitrate moved 35 → 65.375 and `appliedNitrateCreditKgHa:30.375` was returned. At day 3 (available) soil nitrate was unchanged — the credit is applied exactly once, too early.
- **Freshness is evaluated at age 0 on that early path.** Because `soilTestAgeDays(test, clock) === 0` at submission, `freshnessFactor` is 1 even under active growing conditions; the half-life attenuation exists only in the advisory read path. `P1`: at day 3 `freshnessFactor:1` and `ageDays:2` with no crop; the agent never sees a decaying credit in state.
- **Invalidated tests are handled inconsistently between paths.** The advisory/report paths surface `nitrateCredit.available:false` with a reason (`observe.ts:698-715, 894-906`), but the early state path silently skips the flux when `creditedKgHa === 0` (`field-work.ts:816-823`) and the tool result only echoes `invalidatedAnalytes` (`:851`). No explicit "credit withheld" signal is returned for the mutation that actually happened (or did not).

## Fix

1. Remove the submission-time flux (Stage 3 fix 1) and apply the stored credit at the availability boundary, recomputing `soilTestNitrateCredit` with the clock at that moment so `freshnessFactor` reflects the real age.
2. Return the same `{available, reason, creditedKgHa, ageDays, freshnessFactor}` shape from `soil_test` as `get_soil_report` does, so the early and late paths cannot disagree about invalidation.
3. Add a seed-1 regression test: submit a test under active crop growth, assert no soil change while pending, then assert a single attenuated application on `availableAt`.

## Evidence citations

`src/farmbench/engine/soil-test.ts#soilTestNitrateCredit:452-494`, `#soilTestAgeDays:432-441`, `#SOIL_TEST_NITRATE_HALF_LIFE_DAYS:23`; `src/farmbench/tools/registry/field-work.ts#soil_test:790-823, 850-855`; `src/farmbench/tools/registry/observe.ts:628-644, 680-715, 894-914`; `P1` fields `appliedNitrateCreditKgHa`, `nitrateAfter`, `freshnessFactor`, `ageDays`.
