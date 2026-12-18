# Gate 3 - Progressive and bounded

**Verdict: PASS**

**Evidence class: source-verified.**

Cure, dry, repair, replant and removal are bounded with integer settlement, and no recovery was found that resets an arbitrary amount of damage instantly.

## Trace tuple

| Recovery | Cost / time authority | Bound | Residual after the bound | Source symbol | Evidence |
|---|---|---|---|---|---|
| Treatment withdrawal | `withdrawalTicksRemaining = max(0, startedTick + withdrawalTicks - currentTick)`; longest outstanding course sets the gate | Label withdrawal per product: mastitis-antibiotic 96, wormer 48, antibiotic-la 72, footbath-cu 0, antibiotic 48, controlled-sedative 120 ticks; overdose ×1.5; caller may raise but never lower it | Withdrawal history stays on the herd after it lapses | `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`, `#checkLivestockSaleAllowed`; `src/farmbench/engine/livestock-husbandry.ts#TREATMENT_PRODUCT_RULES`; `#assessTreatmentPrecision` | source-verified |
| Disease course | Night `daysRemaining - 1`, severity floor 0.1 | 14-day infection window | `clinicalSick` may stay sticky after natural recovery (M-02) | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` | source-verified |
| Drying | Dry-matter conservation `out = qty×(100−m)/(100−target)`; `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR` × shift | `MAX_DRYER_BUSHELS_PER_CALL` = 500 bu/h × 10 h; partial pass dries only accepted bushels and leaves overflow wet; fuel from `dryerBatchFuelGallons` | Shrink and heat-damage stamp survive; wet-hold clock deleted (L-03) | `src/farmbench/engine/drying.ts#estimateDrying`, `#planDryerBatch`, `#dryGrainLot` | source-verified |
| Repair gain | `conditionGain` clamped through `withRecomputedResale` | 0..100 condition; dealer/yard downtime `max(1, base 2/4 + parts − express − yard)`; parts delay 0/5/2 | Hours/age depreciation and 25% used haircut survive; quote/gain scale mismatch (M-03) | `src/farmbench/engine/machinery.ts#repairMachine`, `#repairDowntimeDays`, `#repairPartsDelayDays`, `#repairQuoteCents`, `#repairValueGainCents` | source-verified |
| Shop throughput | `DEFAULT_SHOP_BAY_HOURS` 16 and 4 h/job | At most four open jobs within the 12-job record cap | One gain per job; no second completion (`ALREADY_CONTAINED`) | `src/farmbench/engine/shop.ts#openRepairJob`, `#completeRepairJob` | source-verified |
| Contamination | `CONTAMINATION_EFFICACY_CAP` 0.2; event 0.06–0.14 | Per machine and per field | Debit persists until each machine is cleaned | `src/farmbench/engine/sprayer-hygiene.ts#recordContamination`, `#contaminationFactor` | source-verified |
| Storage efficacy | Half-life 180 days to a 0.5 floor | 0.5..1 | Expired stock keeps docking until rotated | `src/farmbench/engine/sprayer-hygiene.ts#storageEfficacyFactor` | source-verified |
| Replant | Planting fitness at the completion day (`calibratedPlantingYieldFactor`, herbicide carryover, unharvested carryover) | Bounded 0..1 factors; rotation penalty floor 0.7 | Lost window, soil history and pest history persist | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` | source-verified |
| Cull | Proportional removed value `round(start×headRemoved/head)`, capped at book, zero at zero head | `valueRemoved + remaining === starting` enforced; largest-remainder apportionment | Replacement inherits outstanding withdrawal/quarantine/disease stamps | `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#migrateRetiredHerdStamps` | source-verified |
| Block removal | Salvage = structure resale; same-year charge when established and harvested in the same year | Salvage ≤ carried NAV basis; re-establish blocked after removal/harvest in the same year | Disease history row and orchard-replant pressure persist | `src/farmbench/engine/perennial-blocks.ts#removeBlock` | source-verified |
| Block quality | `0.25 + age/(bearingAge×1.5)` × prune × load × frost × disease × biennial × noise | Clamped 0.6..1.2 | Bounded bonus/drag; no unbounded compounding | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` | source-verified |
| Residue NAV | +100 pass / −500 fail per persisted lot result | `RESIDUE_NAV_BUCKET_CAP_CENTS` ±10,000 applied once | Forced basis keeps only write-downs (environmental-quality haircut 0) | `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` | source-verified |

## Verdict detail

- Integer settlement: withdrawal ticks, bushels, cents and condition are all integers (safe-integer guards in `assertDryingBatchState`, `postLedgerEntry`, `removeHeadAndValue`).
- No instant arbitrary reset was found. The closest is a curing dose clearing mastitis cases while the withdrawal still blocks milk sale (`treatLivestock`, `clearsMastitis`); the hold is not cleared.
- The residue failure path is bounded but not recoverable: a persisted failure is permanent (H-01), which is a recovery gap rather than an unbounded gain.
