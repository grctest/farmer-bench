# Stage 4 — Application

**Stage verdict: Partial.** A fertiliser order is a real, inventory-backed, priced work order and the credited pool is visible to `applyCropNutrientUptake`. Two defects remain: the order's nitrate credit is the divergent one from stage 3, and the `soil_test` handler contains a latent second credit-to-soil mutation that would double-apply the credit if a result were ever available at submission.

## Complete trace

| Element | Source-verified detail |
|---|---|
| Public tool | `fertilise_field` (`field-work.ts:589`, order 16, phase `'M/A/E'`) and scheduler `operation:'fertilize'` (`scheduler.ts:371-372`), plus `crop-animal-expansion.ts:390`. |
| Handler | `createFertilizerWorkOrder` (`registry-work-orders.ts:1358-...`): validates product category/nutrient basis (`:1401-1411`), max rate ceiling (`:1472`), lot expiry (`:1541-1562`), top-dress cutoff/split-N (`:1597-1601`, `:1736-...`), and creates a `fertilize` work order with `kind:'fertilize_soil'` (`:1816-1828`). |
| Mutation | Reserves delivered inventory lots and creates a propose-or-activate work order; cash/inventory post at activation/settlement, not at creation. Caller price keys are echoed in `ignoredCallerArgs` (`:1364-1382`). |
| Night caller | Work-order settlement via agronomy/completion path; test settlement via `finance-system.ts:189` → `settleStripTrialsNight` → `settleSoilTestNitrateCredits` (`strip-trials.ts:333`). |
| Observation | Credit warning `corn_underfed:rate_..._below_credited_rate_...` (`:1662-1666`), engine credited rate echoed; `applyNitrateCreditKgHa` on the `soil_test` result (`field-work.ts:1353`). |
| Ledger effect | Inventory reservation + price-derived postings at settlement; expense posts once via work-order idempotency (out of scope for the credit value). |
| Credited-pool consumer | `agronomy.ts:1431-1442` calls `applyCropNutrientUptake(amendedSoil, field.cropStand, cropGdd)`, where `amendedSoil` derives from `field.soil` (the pool settlement mutates); `:2017-2018` folds `nutrientQuality` into the stand's daily quality product. |
| Latent second writer | `field-work.ts:1268-1279` computes `creditedKgHa` from `soilTestNitrateCredit(test, clock, field.cropStand !== undefined)` and `:1305-1312` applies it to `candidate.soil` via `applyNutrientFlux` in the `soil_test` handler itself. |
| Exact symbols | `registry-work-orders.ts#createFertilizerWorkOrder` (`:1358`), `field-work.ts#soil_test` (`:1033`, handler `:1068-1376`), `soil.ts#applyNutrientFlux` (`:767-808`), `agronomy.ts:1431-1442`. |
| Evidence class | **source-verified**. |

## Evidence matrix

| Claim | Evidence class | Source symbol | Finding | Gate |
|---|---|---|---|---|
| Fertiliser action is a real priced, inventory-backed order | source-verified | `createFertilizerWorkOrder:1358-1828`; price keys ignored `:1364-1382` | none | Application |
| Rate ceiling and timing gates are enforced | source-verified | `fertilizerMaxRateLbPerAcre:1472`, top-dress/split gates `:1597-1601,:1736` | none | Application |
| Credit feeds the order only as a warning | source-verified | `authoritativeCreditedNRecommendation` at `:1652-1660`, warning `:1662-1666`; caller rate not overridden | F-03 | Recommendation authority |
| Credited pool reaches `applyCropNutrientUptake` | source-verified | `agronomy.ts:1431-1442` → `crop-nutrients.ts#applyCropNutrientUptake:189-319` | none | Application / Quality |
| Latent second credit-to-soil mutation | source-verified | `field-work.ts:1268-1279` + `:1305-1312` | **F-04** | Repeatable |
| That writer is unreachable in the normal flow | source-verified (arithmetic) | `resultsAvailable = soilTestResultAvailable(test, clock)` is false at submission because `availableAt = sampledAt + 1..3 business days`; `replay` also nulls the credit | F-04 (latent only) | Repeatable |
| Sampling labour is optional | source-verified | `field-work.ts:1167-1231`: hours charged only when `workerId` binds a worker; no owner-hour default | **F-05** | Executed |

## Assessment

The application leg is mechanically complete: a fertiliser order is engine-priced, inventory-backed, rate-capped and timing-gated, and the soil pool it draws on is the same pool `applyCropNutrientUptake` reads each tick. The defect is authority, not plumbing — the order receives the divergent 60-day/no-growth credit from stage 3, and a latent duplicate writer in the `soil_test` handler would apply the credit to soil a second time if a lab result were ever available at submission (today it never is, because turnaround is ≥1 business day). Sampling labour is charged only when the caller names a worker, so the labour cost of a test is skippable.
