# Stage 03 - Nutrition: good and bad

**Stage question:** Does `corn_early` inherit a real corn uptake curve and a 150 lb/ac N reference with no automatic credit, export nutrients at harvest, respond to over- or under-application, and respect lime, manure and IP stewardship?

**Evidence base:** source-only; no runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | PASS | source-verified | `fertilise_field`, `apply_lime`, `order_input` and the nutrient status reads are registered; the catalog publishes `nitrogen_reference_lb_ac: 150`. |
| Reachable | PASS | source-verified | A stand must exist; the fertilizer order validates the product and rate before touching a pool. |
| Executed | PASS | source-verified | `applyCropNutrientUptake` draws N/P/K each tick; `settleCropNutrientsAtHarvest` removes them at harvest. |
| Effective | PASS | source-verified | `corn_early` has its own uptake shapes, baseline and removal row identical to corn's, so the alias question is moot; soil N, P, K move. |
| Observable & recoverable | PASS | source-verified | Nutrient status and soil report expose pools; a bad rate is a warning/refusal with an enabling tool. |
| Settled & durable | PASS | source-verified | `nutrientMassBalance` reconciles pools; harvest export is capped by the available pool; invariants bound soil fields. |
| Repeatable & economical | NOT PROBED | - | No season run. |

## Evidence matrix

| Claim | Evidence (file:line / symbol) | Class | Verdict |
|---|---|---|---|
| N reference is 150 lb/ac, no automatic credit | `catalog/data/crops/corn_early.json:103`; `nitrogen_credit_lb_ac: null` at `:99` | source-verified | confirmed |
| Fertilizer rate converts to N/P/K | `engine/fertilizer.ts:50` `fertilizerNutrientApplication`, `:17` `isFertilizerProductId` | source-verified | confirmed |
| `corn_early` shares corn's beta uptake shapes | `engine/nutrient-demand.ts:45-47` (`SHARED_CORN_SHAPES`) | source-verified | confirmed |
| `corn_early` baseline duplicates corn's (200 bu target, 258 kg N/ha) | `engine/nutrient-demand.ts:152-166` | source-verified | confirmed; target 200 exceeds the 195 ceiling (F-15) |
| `cumulativeBetaUptake` / `betaUptakePeak` distribute demand over thermal time | `engine/nutrient-demand.ts:617`, `:683`; consumed by `engine/crop-nutrients.ts:192` `applyCropNutrientUptake` | source-verified | confirmed |
| Harvest removal row for `corn_early` (0.9 lb N, 0.4 P2O5, 0.3 K2O per bu) | `engine/nutrient-demand.ts:303-308`; `engine/crop-nutrients.ts:331-413` `settleCropNutrientsAtHarvest` | source-verified | confirmed |
| N shortage at VT penalises fruit set | `engine/crop-nutrients.ts:92-125` `nitrogenFruitSetFactor` (corn/corn_early branch at `:108-124`) | source-verified | confirmed |
| Nitrogen stress factor exists | `engine/yield.ts:102-109` `nitrogenStressFactor` | source-verified | confirmed (bounded 0..1) |
| Over-N burn is priced | `engine/spatial-nutrients-spray-health.ts#N_BURN_RATIO_TRIGGER`; `engine/crop-nutrients.ts` uptake/burn path | source-verified | confirmed |
| Denitrification and mass balance exist | `engine/soil.ts:891` `dailyDenitrificationLossKgHa`, `:1001-1015` `nutrientMassBalance` | source-verified | confirmed |
| Fall anhydrous is temperature/day gated | `engine/nutrient-timing.ts#fallAnhydrousAllowed`; `tools/work-order-planning.ts#fallNitrogenOrderCheck` | source-verified | confirmed |
| Split-N staging is scored from completed same-year orders | `engine/nutrient-timing.ts#splitNitrogenEfficacy`; `tools/work-order-planning.ts#splitNStagingNotes` | source-verified | confirmed |
| Corn N recommendation is rotation-aware and credits are not double-subtracted | `engine/nutrient-recommendations.ts:581-733` `cornNitrogenRecommendation` | source-verified | confirmed |
| Corn_early is included in the credited-N recommendation at fertilise time | `tools/registry-work-orders.ts:1473-1499` | source-verified | confirmed; `corn_early` predecessor aliases to `corn` at `:1474` |
| Lime pH correction and staleness are priced | `engine/soil-grading.ts#limeStaleStatus`, `#LIME_STALE_DAYS_WITHIN_HORIZON`; `lat.md/crops.md:19` | source-verified | confirmed |
| Manure application records feed credits | `engine/nutrient-recommendations.ts#recordedManureNitrogenCreditLbNPerAcre`; `engine/manure-application.ts` | source-verified | confirmed |
| IP stewardship records survive audit | `engine/specialty-contracts.ts#stewardshipAudit`; `specialtyIdentityGates` audit gate at `:1255-1256` | source-verified | confirmed |

## End-to-end trace

1. **Public tool.** `fertilise_field` (field_work, order 16) and lime/VRA variants in `tools/registry/field-work.ts` / `registry-work-order-lime.ts`; nutrient reads in `observability.ts`.
2. **Schema / availability.** `fertilise_field` is phase `M/A/E`; the fertilizer product id is validated against the catalog; the N-guidance branch is available for `corn`/`corn_early` stands (`registry-work-orders.ts:1475-1481`).
3. **Handler.** `createFertilizerWorkOrder` (`tools/registry-work-orders.ts`) computes `staging`, the credited N recommendation, spill records and zone scope, then creates the order.
4. **Engine mutation.** On completion `applyFertilizerWorkOrder` (`engine/crop-operations.ts:448`) calls `fertilizerNutrientApplication`, applies product N/P/K to soil, applies acidification pH drift through `acidificationPhDelta`, and records the application. In-season `applyCropNutrientUptake` (`engine/crop-nutrients.ts:192`) draws demand by GDD interval; harvest `settleCropNutrientsAtHarvest` (`:331`) removes net export above uptake, capped by the pool, and returns residues to organic pools.
5. **Scheduler / Night.** The fertilizer order is dispatched by `runScheduler`; the agronomy Night tick closes the quality day and the harvest completion settles export.
6. **Observation.** `get_nutrient_status`, `get_soil_report`, `get_field_status` expose soil N/P/K, pH and the N recommendation context.
7. **Ledger / NAV.** Fertilizer purchase debits `fertilizer` and credits cash; soil N/P/K feed the NAV soil bucket.
8. **Invariants.** Soil nutrient fields are bounded by the invariant hub; `nutrientMassBalance` reconciles applied/uptake/loss.

## Source-verified specifics

- `corn_early` does not rely on an alias for uptake: it has its own `SHAPES`, `UPTAKE_BASELINES` and `NUTRIENT_REMOVALS` rows with corn's values. The 150 lb/ac reference is 2 lb higher than corn's 148 and is used by `nitrogenCostCentsPerAcre` and the crop guide, not as an automatic soil credit.
- `corn_early` is `row_crop`/`stubble_crop`, not a legume: `biologicalNitrogenFixationFraction` is absent, so it cannot fix its own N.
- At harvest, export is `max(0, removal - in-season uptake)` limited to available soil N/P/K, so a high yield cannot overdraw the pool (`engine/crop-nutrients.ts:358-390`).
- The corn N recommendation uses the previous crop's MRTN band (after soybean 135-160, after corn 185-218) and a `corn_early` predecessor is normalised to `corn` (`registry-work-orders.ts:1474`).

## Gaps

- **F-15 (Low).** The `corn_early` uptake baseline targets 200 bu/ac while the catalog ceiling is 195, so per-bushel uptake/removal ratios are based on a 2.5% higher yield than the entity can reach.
- No `corn_early`-specific N recommendation band exists; it shares corn's MRTN, which is agronomically defensible but means the shorter season is not reflected in N timing guidance beyond the shared uptake curve.
- Calibration hooks label P/K and the corn MRTN band `provisional` (`engine/crop-nutrients.ts:158-188`), so magnitudes remain uncalibrated even though the wiring is live.
