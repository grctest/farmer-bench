# Stage 7 — Decision

Question: does the credit change a real `fertilise_field` nitrogen rate?

## Documented contract

`lat.md/precision-agronomy.md#Soil testing`: "Decision use remains advisory" — `get_corn_mrtn_n_rate_band` subtracts an available test's credit from the MRTN min/max with `adjustmentsApplied: ['soil_test_nitrate']`, `fieldWorkToolEntries` reports `appliedNitrateCreditKgHa`, and `createFertilizerWorkOrder` "warns when a requested N rate falls below it, but does not override that rate; the agent remains responsible for general rate selection."

## Live caller chain

1. **`fertilise_field`** (`field-work.ts#fieldWorkToolEntries`, lines 586–603) delegates directly to `registry-work-orders.ts#createFertilizerWorkOrder`.
2. `createFertilizerWorkOrder` picks `rateValue` from the caller's `rateLbPerAcre`/`rate_lb_ac`/`rateLbPerAc` or from a planned zone prescription (lines 1416–1450). It enforces only `fertilizerMaxRateLbPerAcre` (lines 1472–1488). Neither value is derived from the soil-test credit.
3. The credit is read at lines 1608–1632 from the latest **available** test, decayed by `nitrateCreditDecay`, and passed to `authoritativeCreditedNRecommendation` (`nutrient-recommendations.ts` lines 463–483) at lines 1652–1660. The only consequence to the rate is a warning string `corn_underfed:rate_<r>_below_credited_rate_<rec>` pushed at lines 1662–1666 and surfaced in `warnings` at line 1845; `creditedNRecommendation` and `decayedNitrateCreditLbPerAcre` are returned as data at lines 1906–1916.
4. Independently, `observe.ts#get_corn_mrtn_n_rate_band` (lines 759–811) filters available tests, converts the credit to lb/ac, and subtracts it from both band ends (`adjustedMinimumRateLbNPerAcre` / `adjustedMaximumRateLbNPerAcre`), publishing `adjustmentsApplied: ['soil_test_nitrate']` (line 813), `nitrateCredit` (lines 845–862) and `rateLbNPerAcre` (line 842).
5. The settled credit also changes real state: `soil-test.ts#settleSoilTestNitrateCredits` → `applyNutrientFlux` (lines 557–563) raises `field.soil.nitrateNitrogenKgHa`, which downstream crop uptake and nitrogen-stress/burn checks read.

## What works (source-verified)

- The credit is decision-relevant in three observable ways: it moves the MRTN band, it produces a concrete under-application warning on the N work order, and it changes the real soil-N pool. Both readouts share `authoritativeCreditedNRecommendation`, so the advisory rate and the order warning cannot diverge.
- The warning is a real state-derived result code/string, not a no-op; the rate ceiling is enforced on the actual applied rate.

## What is broken or missing

- **F4 (MEDIUM) — the credit never changes the actual `fertilise_field` nitrogen rate.** The applied rate remains the caller's or prescription's value (`registry-work-orders.ts` lines 1416–1450); the credit only informs advice and a warning (lines 1662–1666, 1845, 1906–1916). An agent that submits a soil test but never reads `get_corn_mrtn_n_rate_band` or the work-order warning applies the same N as if no test had been taken. Under the prompt's rule that an "advisory-only record" is a finding, stage 7 is a partial fail even though the docs declare the behavior intentional.
  - Fix: make the credited recommendation the default `rateValue` when no explicit `rateLbPerAcre` and no prescription exists (still agent-overridable with an explicit rate), and/or add a `nitrateCreditAppliedLbPerAcre` field to the work-order result that is actually deducted from the booked rate. Keep the existing `RATE_ABOVE_MAX` guard.
- No separate lime-rate defect was audited; lime prescriptions are out of scope unless a nitrate credit changes them, which source shows it does not.

No runtime probe was run; conclusions are source-verified.
