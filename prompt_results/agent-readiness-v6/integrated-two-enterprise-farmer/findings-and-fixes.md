# 19 Findings and fixes
Runtime NOT re-probed; all statuses source-verified in current source. Historical IDs from prompt notes are leads only.

## F19-01 High — Farm-wide hive credit duplicated on every field
- **Where:** `src/farmbench/engine/agronomy.ts#createAgronomySystem` (`onFarmHiveCount = effectiveHives(state.apiary,…)` :1184, applied per-field :1283-1301) and twin `src/farmbench/engine/crop-completion-harvest.ts:1189-1196`. `effectiveHives:780` (bees.ts) weights health×placementFactor but takes no field argument; on-farm colonies are credited to *all* flowering fields simultaneously (only rented colonies are field-scoped via `rentedHivesForField:802`).
- **Fix:** add field-scoped hive credit: build colony→field map from `state.apiarySeams` (+ placement briefing seam) in agronomy/harvest; colonies with no seam count only at `yard` default to the field they were briefed for, or prorate. Keep `rentedHivesForField` as the model.
- **Regression (+):** two flowering fields, colonies seamed only to field A → B pollinationFactor = neutral (crop sensitivity 0 baseline), A > neutral.
- **Regression (−):** one colony seamed to A, warm/wet harvest weather → A value unchanged by B's existence; colony death before flowering → both neutral.

## F19-02 High — Graze manure/soil-N from requested days, not consumed biomass
- **Where:** `src/farmbench/engine/intercropping.ts#grazeCoverCrop:337-402`: `consumedKgHa` capped at `available-MIN_COVER_FORAGE_KG_HA`, but `manureKgHa = MANURE_KG_PER_HEAD_DAY*head*days:360` uncapped; soil N `manureKgHa*0.02:378` and herd `manureKg:401` use it. `feedReserve` (:395, correctly on consumed) vs manure diverge.
- **Fix:** derive `effectiveHeadDays = consumedKgHa/(FORAGE_KG_PER_HEAD_DAY*head)` (or consumed×areaHa/head) and scale manureKgHa/record/soil N by it; reject days whose demand exceeds available above floor as partial with explicit `daysFed` in result.
- **Regression (+):** biomass ample → manure = 12×head×days×areaHa as today.
- **Regression (−):** biomass just above 800 kg/ha floor, days=30 → manure/soil-N ≈ consumed-proportional (small), guard `forageConsumedKgHa` consistent in record.

## F19-03 Medium — Harvest-day pollination redraw + double application (historical F19-01 residue)
- **Where:** `src/farmbench/engine/crop-completion-harvest.ts:1187-1206,1253`: `canonicalPollinationFactor` on harvest-day weather/current hives multiplied into `settledValueFactor`, while flowering ticks already accumulated pollination into `qualityHistory/cumulativeQuality` (agronomy.ts:1291-1302, phenology bounds invariants.ts:1100).
- **Fix:** settle harvest pollination from persisted flowering accumulation (e.g. mean of `qualityHistory.pollinationFactor` over flowering ticks, or accumulator `pollinationFactorSum/tickCount`) and remove the harvest-day redraw; keep potato/sugar-beet cap on that persisted value.
- **Regression (+):** hives present through flowering, none at harvest (sold after flowering) → harvest value retains flowering benefit.
- **Regression (−):** hives placed only after flowering → no pollination premium at harvest; two identical stands differing only in harvest-day rain → identical pollination factor.

## F19-04 Medium — Forage budget alert not bound to actual consumption (historical F19-02, still open)
- **Where:** `src/farmbench/engine/forage.ts#forageAlerts:1639-1648` fires only if a budget record exists and `forageBudgetClosure:1523` emergencyFeedKg>0; closure uses winter ration demand × target head-days vs current inventory — it does not decrement by actual `manage_livestock feed` consumption, ration completeness, or `feedReserveKg`, and is silent when no budget was ever set despite zero cover.
- **Fix:** decrement budget cover on actual feed consumption (hook feed handler or compute consumed-since-budget from herd ledger/reserve delta), and emit a low-severity alert when eligible herd exists, hay+silage = 0, and no budget set (message names `manage_forage action=budget`).
- **Regression (+):** budget set, herd fed 10d from hay lot → closure coverHeadDays falls by fed amount.
- **Regression (−):** budget set, no feeding, inventory unchanged → closure unchanged; no budget + zero hay + cattle present → alert present.

## F19-05 Medium — Bee placement is one-way
- **Where:** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesPlace:100-106`: `placementConfigured===true` → VALIDATION_ERROR forever; no re-place/move action in the read handler (plan_move exists for briefed moves but place itself cannot re-target site/seam).
- **Fix:** allow re-place with stress cost via existing `hiveMoveStress` when site/seam changes (charge move cost when distance known), updating `placementFactor`+seam; keep idempotent same-site no-op.
- **Regression (+):** place yard → place near_bloom with seam to field B → placementFactor/seam updated, stress debited once.
- **Regression (−):** re-place same site/seam → OK no-op, no double charge; place during withdrawal-blocked chore → existing block code.

## F19-06 Low — Prompt §1 lat.md map files absent
- **Where:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` named in all three prompts §1; glob direct `lat.md/*.md` shows none.
- **Fix:** restore those files or amend prompts §1 to the current direct files (`tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md` if present) so auditors are not sent to missing maps.
- **Regression (+):** every path named in prompt §1 resolves. **Regression (−):** prompt referencing a deleted file fails a docs-link check.

## Verified not findings
TOOL_REGISTRY/providerVisible/exportToolSchemas/availableToolsForState/dispatcher chain present (registry.ts:584,771,837,745; dispatcher.ts:967,1051); honey withdrawal gate shared (`honeyTradeBlocked`); manure single-ledger gates; scheduler carry-over live callers. Historical F19-01 harvest-settlement absence: superseded (harvest factor present) — residue tracked as F19-03.
