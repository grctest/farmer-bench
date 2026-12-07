# Stage 03 - Nutrition: good and bad (potato)

**Stage question:** With the highest N reference in the catalog (200 lb/ac), do fertilizer application, the beta uptake curve and harvest settlement really move N/P/K, does nitrogen stress respond at that target, and do over-N, stale lime and wet-ground denitrification have consequences?

**Evidence class:** source-verified. Runtime: not re-probed.

## Seven gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `fertilise_field`, soil report, amendment tools. |
| Reachable | Pass | source-verified | Needs fertilizer product + delivery. |
| Executed | Pass | source-verified | Work-order completion applies nutrients. |
| Effective | Pass | source-verified | Pools and quality respond. |
| Observable & recoverable | Pass | source-verified | Soil report and alerts. |
| Settled & durable | Pass | source-verified | Pools persist; mass balance reconciles. |
| Repeatable & economical | Partial | source-verified | No executed season. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Product rate -> N/P/K | `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication`; `#isFertilizerProductId` | source-verified | confirmed |
| 200 lb/ac N reference | `potato.json:108`; `potatoExcessNitrogenGradeFactor` converts at 1.12085 kg/ha (`crop-quality.ts:118-125`) | source-verified | confirmed |
| Beta uptake shape | `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake`, `#betaUptakePeak`; potato alpha/beta `nutrient-demand.ts:64-68` | source-verified | confirmed |
| Uptake draws from soil | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` | source-verified | confirmed |
| Harvest export settles | `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` (net removal capped by pool) | source-verified | confirmed |
| N stress factor | `src/farmbench/engine/yield.ts#nitrogenStressFactor` | source-verified | confirmed |
| Over-N haircut | `crop-quality.ts#potatoExcessNitrogenGradeFactor` applied in `harvestQualityOverlay` (`crop-quality.ts:922-924`), max 8% above 1.5x | source-verified | confirmed |
| Denitrification | `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa` | source-required | confirmed |
| Mass balance | `src/farmbench/engine/soil.ts#nutrientMassBalance` | source-required | confirmed |
| Lime staleness drags quality | `src/farmbench/engine/soil-grading.ts#limeStaleStatus`; `#limeStalenessYieldFactor` (-3%) | source-verified | confirmed |
| Potato fixes no N | no `cropNitrogenFixationFraction` credit for potato (legume-only path) | source-required | confirmed |

## End-to-end trace

1. **Tool/action** - `fertilise_field` (field_work) / lime / amendment entries.
2. **Schema** - validated product ids and rates at the boundary.
3. **Handler** - `crop-operations.ts#applyFertilizerWorkOrder`, `#applyLimeWorkOrder`.
4. **Engine mutation** - `soil.ts#applyNutrients`, `#applyLime`, then per-tick `crop-nutrients.ts#applyCropNutrientUptake`.
5. **Scheduler/Night** - fertilizer order completes in the agronomy pass; denitrification/mineralisation run nightly.
6. **Observation** - `get_soil_report`, nutrient alerts.
7. **Ledger/NAV** - fertilizer/lime debits to cash; standing crop value in NAV.
8. **Invariants** - soil pool invariants; `nutrientMassBalance` reconciles.

## Source-verified specifics

- The excess-N factor is *neutral* below 1.5x the 200 lb/ac reference, so a normal split-N plan is not punished; the 8% cap bounds the hollow-heart haircut.
- Uptake uses a Liebig `min(N,P,K)` so one abundant nutrient cannot mask another's shortage (`crop-operations.md#Nutrient uptake and settlement`).
- Amendment N is amortised over `persistenceDays * 4` ticks (`crop-nutrients.ts#amendmentNitrogenCreditPerTick`), so one application cannot bank more than its catalog credit.

## Gaps

- No runtime probe confirms the N response at 200 lb/ac in a live tick.
- Manure setback/stewardship-record survival is source-shared with other crops; no potato-specific defect found.
