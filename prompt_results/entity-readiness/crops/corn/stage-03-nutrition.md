# Stage 3 - Nutrition: good and bad

## Stage question

Do N/P/K applications, uptake, stress and harvest export actually move corn's soil pools and yield, and are bad practices (over-application, stale lime, fall N on wet ground, expecting corn to fix N) priced?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `fertilise_field` (`field-work.ts:571`), `soil_test`, lime and manure tools are registered; product ids are validated in `fertilizerNutrientApplication`. |
| Reachable | Pass | source-verified | Fertilizer products exist in the catalog (`products/fertilizer.json`) and the input market; opening soil carries N 95, P 38, K 200, pH 6.5 (`scenario.ts:104-112`). |
| Executed | Pass | source-verified | `applyFertilizerWorkOrder` (`crop-operations.ts:448`) consumes inventory and calls the nutrient engine; daily uptake runs from `applyCropNutrientUptake` (`agronomy.ts:1377`). |
| Effective | Pass | source-verified | Uptake debits soil pools; harvest settlement exports removal above in-season uptake, capped by the pool (`crop-nutrients.ts:331-411`). |
| Observable & recoverable | Pass | source-verified | `get_field_status` publishes N/P/K and the nutrient stress/quality fields; a missing demand profile throws rather than silently exporting zero. |
| Settled & durable | Pass | source-verified | Pools persist and reconcile through `nutrientMassBalance` (`soil.ts:1001-1015`); the ledger posts fertilizer expense at consumption. |
| Repeatable & economical | Pass (technical) | source-verified | Split-N staging is read from completed same-year orders, so a second application changes efficacy deterministically; magnitudes are provisional. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Reference N is 148 lb/ac with no automatic credit | `src/farmbench/catalog/data/crops/corn.json:63,103` | committed-artifact | Confirmed |
| Uptake baseline 258 kg N/ha at 200 bu/ac | `src/farmbench/engine/nutrient-demand.ts:153-158` (`UPTAKE_BASELINES.corn`) | source-verified | Confirmed |
| Grain removal 0.90 N / 0.40 P2O5 / 0.30 K2O per bushel | `src/farmbench/engine/nutrient-demand.ts:297-308` (`NUTRIENT_REMOVALS.corn`) | source-verified | Matches the prompt |
| Harvest settlement exports net removal, capped by pool, returns residue | `src/farmbench/engine/crop-nutrients.ts:331-411` (`settleCropNutrientsAtHarvest`); committed at `crop-completion-harvest.ts:609-615` | source-verified | Wired |
| Beta uptake shape and peak | `src/farmbench/engine/nutrient-demand.ts:46-47` (`SHARED_CORN_SHAPES`), `:617` (`cumulativeBetaUptake`), `:683` (`betaUptakePeak`) | source-verified | Wired through `applyCropNutrientUptake` |
| Daily uptake draws pools and computes sufficiency | `src/farmbench/engine/crop-nutrients.ts:192-310` (`applyCropNutrientUptake`); caller `agronomy.ts:1377` | source-verified | Wired |
| N sufficiency uses `nitrogenStressFactor` | `src/farmbench/engine/yield.ts:101-109`; used `crop-nutrients.ts:270-276` | source-verified | Wired |
| N fruit-set penalty at corn tasselling (VT) | `src/farmbench/engine/crop-nutrients.ts:92-127` (`nitrogenFruitSetFactor`) | source-verified | Wired at the VT_R1 stage key |
| Product rate converts to N/P/K with product validation | `src/farmbench/engine/fertilizer.ts:50` (`fertilizerNutrientApplication`) | source-verified | Wired in `crop-operations.ts:448+` |
| MRTN corn N band (after soybean 135-160, after corn 185-218 lb/ac) | `src/farmbench/engine/nutrient-recommendations.ts:144` (`cornMRTNNitrogenBand`) | source-verified | Tool-visible; provisional |
| Split-N efficacy: one pass 0.67, same-stage split 0.75, two stages 1.0 | `src/farmbench/engine/nutrient-timing.ts:244` (`splitNitrogenEfficacy`); used `crop-operations.ts:504-507` | source-verified | Wired |
| Fall anhydrous blocked before day 274 unless soil < 10 C | `src/farmbench/engine/nutrient-timing.ts:22` (`fallAnhydrousAllowed`) | source-verified | Wired through `fallNitrogenOrderCheck` |
| Denitrification and mass balance exist in the soil model | `src/farmbench/engine/soil.ts:891` (`dailyDenitrificationLossKgHa`), `:1001-1015` (`nutrientMassBalance`) | source-verified | Wired into the soil pass |
| Manure setbacks are checked | `src/farmbench/engine/manure-application.ts:646` (`manureSetbackCheck`) | source-verified | Wired in the manure tool |
| Corn cannot fix its own N | `src/farmbench/engine/nutrient-demand.ts` baseline has no `includesBiologicalNitrogenFixation` for corn (compare soybean `:172-180`) | source-verified | No fixation for corn |
| IP stewardship evidence survives settlement | `src/farmbench/engine/specialty-contracts.ts:401` (`stewardshipAudit`), `:1256` (`stewardshipAuditPassed` gate) | source-verified | Wired into the specialty gate |

## Full trace

- Public tool: `fertilise_field` (`src/farmbench/tools/registry/field-work.ts:571`) and the read-only MRTN tool `get_corn_mrtn_n_rate_band` (fallback keys at `input-schema-fallbacks.ts:110+`).
- Schema/registration/availability: closed schema via `schemaWithExtraArgs`, one registration, exported by `exportToolSchemas` (`registry.ts:844`), filtered by `availableToolsForState` (`registry.ts:747`).
- Handler: field-work entry -> `createFertilizerWorkOrder`; at completion `applyFertilizerWorkOrder` (`crop-operations.ts:448-...)` consumes fertilizer inventory, computes split-N, incorporation and retention factors, then calls `fertilizerNutrientApplication` (`fertilizer.ts:50`) and `applyNutrients` (`soil.ts:682`).
- Engine mutation: soil N/P/K pools; during growth `applyCropNutrientUptake` (`agronomy.ts:1377`) debits pools and feeds `nutrientQuality`; at harvest `settleCropNutrientsAtHarvest` (`crop-completion-harvest.ts:609-615`).
- Scheduler/Night: fertilizer work orders are capacity-bounded by the scheduler; denitrification and mineralization settle in the agronomy tick (`agronomy.ts` soil pass).
- Observation: `get_field_status` N/P/K and soil fields (`observability.ts:553-560`); nutrient-quality channels enter the stand's daily quality.
- Ledger/NAV: fertilizer expense posts when the order consumes inventory; growing crop value reads the stand (`crop-valuation.ts:47`).
- Invariants: `validateNutrientPools` and `applyNutrientFlux` reject negative/non-finite pools (`soil.ts:750-850`); `nutrientMassBalance` reconciles pools (`soil.ts:1001-1015`).

## Source-verified specifics

- The 148 lb/ac reference and the 0.90/0.40/0.30 removal numbers agree with the prompt exactly. At the 220 bu/ac ceiling, removal is 198 lb N, 88 lb P2O5 and 66 lb K2O per acre, so a harvest materially draws the pool down.
- Harvest export is only the net removal above what the crop already drew in season (`crop-nutrients.ts:358-385`), and the export is capped by available soil nutrient, so a high yield cannot overdraw the pool.
- Split/timed N is a real decision: untagged passes count as pre-plant, one pass scores 0.67, same-stage split 0.75 and two distinct stages 1.0 (`nutrient-timing.ts:244+`).

## Gaps

- None blocking. P/K sufficiency, the corn MRTN band and Liebig combination are explicitly labelled provisional with external review pending (`crop-nutrients.ts` calibration hooks; `nutrient-recommendations.ts`).
- Manure-backed corn is reachable through the manure tools, but no fixed-seed run was executed to show a full manure-to-corn cycle end to end.
