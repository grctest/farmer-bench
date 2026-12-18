# Stage 4 — Nutrient hand-off

**Claim under test:** `settleCropNutrientsAtHarvest` debits corn N/P/K and
`cropNitrogenFixationFraction` credits soybean nitrogen so the pool reconciles across
seasons without a minted credit.

**Result: Partially functional.** The corn removal debit and the soybean fixation
demand reduction are real and reach persisted soil and NAV on both harvest paths.
The banked soybean legume credit is a flat 40 lb/ac catalog constant, decoupled from
the settled N balance and from the fixation fraction that is suppressed by soil N —
RS-B (Medium).

Evidence class: **source-verified** (no runtime probe).

## End-to-end trace

| Gate | What was checked | Source symbol | Evidence |
|---|---|---|---|
| Exposed | No dedicated nutrient-settlement tool; reached through registered `harvest_field` and `plant_field` work-order tools plus read tools `get_field_status` / `get_nutrient_status` / `get_soil_report`. | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `src/farmbench/tools/registry/observability.ts`; `lat.md/tool-catalog.md` | source-verified |
| Reachable | Fertilizer/soil-N state, cash and carrier inventory gates apply at planting/fertilizing; harvest completion requires a mature stand and a bound work order. No hidden caller-forged N value enters settlement: removal comes from `NUTRIENT_REMOVALS` and the pool from `field.soil`. | `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder`; `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` | source-verified |
| Executed — corn debit | `settleCropNutrientsAtHarvest` computes `cropNutrientRemovalKgHa({cropId:'corn', harvestedYieldPerAcre, yieldUnit})` (0.9 lb N/bu, 0.4 lb P2O5/bu, 0.3 lb K2O/bu), subtracts in-season `soilUptakeKgHa`, caps the extra export at the live pool (`applyNutrientFlux` losses) and returns the debited soil. Called from `applyHarvestCompletion` (~line 830) and from the zoned `crop-zone-commit.ts#zoneSettlement` (~line 633). | `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest`; `src/farmbench/engine/nutrient-demand.ts#NUTRIENT_REMOVALS`, `#cropNutrientRemovalKgHa` | source-verified |
| Executed — soybean credit | `cropNitrogenFixationFraction('soybean', soilN)` reduces in-season soil demand by up to 0.6, suppressed by soil N above 60 kg/ha (`(soilN-60)/120`). Separately, at harvest a flat `crop.nitrogen_credit_lb_ac` (40 for soybean, catalog-authoritative over `legumeNCreditForCrop`) is banked once when the prior crop was not soybean, split half nitrate/half ammonium to satisfy the N-pool invariant. | `src/farmbench/engine/nutrient-demand.ts#cropNitrogenFixationFraction` (~line 521–549); `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` (~line 241–246); `src/farmbench/engine/crop-completion-harvest.ts` (~line 840–860); `src/farmbench/engine/crop-zone-commit.ts` (~line 640–646); `src/farmbench/engine/crop-zones.ts#LEGUME_N_CREDIT_LB_AC` | source-verified |
| Effective | The debited/credited soil becomes `field.soil` at harvest completion (`creditedSoil` in `applyHarvestFieldChanges`; zoned equivalent in `applyZoneDECommit`). Subsequent crops read that pool for sufficiency and uptake, so the hand-off is persisted rather than advisory. `settleCropNutrientsAtHarvest` applies fixation only to alfalfa, so soybean's 0.6 fixation fraction never reduces its own harvest N export. | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestFieldChanges`; `src/farmbench/engine/crop-zone-commit.ts` harvest case; `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` | source-verified |
| Observable / recoverable | `get_field_status` publishes soil state, `fieldHistory`, and `nutrientAdvice` including `cornMRTNNitrogenBand(lastCropId)` and `legumeNitrogenCreditLbAc(lastCropId)`; the agent can see the predecessor and the rotation credit before planting corn after soybean. | `src/farmbench/engine/observe-alerts.ts#nutrientAdvice`; `src/farmbench/tools/registry/observability.ts` field view; `src/farmbench/engine/nutrient-recommendations.ts#authoritativeCreditedNRecommendation` | source-verified |
| Settled / durable | `scoring.ts#soilQualityCents` converts soil N/P/K sufficiency into a bounded NAV adjustment, so the debit and the credit both survive into the score. Ledger cash is unaffected by the nutrient transfer itself (no minted cash); lot value changes through yield. | `src/farmbench/engine/scoring.ts#soilQualityCents` (~line 579–599); `src/farmbench/engine/harvest.ts#harvestToInventory` | source-verified |
| Repeatable / economical | The once-per-crop-year guard prevents stacking a second soybean credit in the same year; consecutive soybean years bank no credit (`priorCropId !== 'soybean'` check). No runtime proof of economic value. | `src/farmbench/engine/crop-completion-harvest.ts` (~line 840–843); `src/farmbench/engine/crop-zone-commit.ts` (~line 642–645) | source-verified |

## Evidence matrix

| Claim | Symbol | Evidence class |
|---|---|---|
| Corn N/P/K removal debited, capped by live pool | `crop-nutrients.ts#settleCropNutrientsAtHarvest`, `nutrient-demand.ts#NUTRIENT_REMOVALS.corn` | source-verified |
| Soybean fixation reduces in-season N demand, state-suppressed | `nutrient-demand.ts#cropNitrogenFixationFraction`; `crop-nutrients.ts#applyCropNutrientUptake` | source-verified |
| Flat 40 lb/ac soybean credit banked once on both paths | `crop-zones.ts#LEGUME_N_CREDIT_LB_AC`; `crop-completion-harvest.ts`; `crop-zone-commit.ts` | source-verified |
| Fixation not applied to soybean harvest export | `crop-nutrients.ts#settleCropNutrientsAtHarvest` (alfalfa-only) | source-verified |
| Soil N/P/K enters NAV | `scoring.ts#soilQualityCents` | source-verified |
| Credit decoupled from settled N balance | source arithmetic across the three symbols above — RS-B, Medium | source-verified |

## Finding

**RS-B (Medium).** The flat credit can be banked in full even when soil N was high
enough to suppress fixation almost entirely, and is identical for a failed and a
strong soybean year. Exact file/symbol fix and regressions:
[findings-and-fixes.md](findings-and-fixes.md).
