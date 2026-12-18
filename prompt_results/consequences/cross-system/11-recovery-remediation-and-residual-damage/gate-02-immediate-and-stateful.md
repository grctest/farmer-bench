# Gate 2 - Immediate and stateful

**Verdict: PASS**

**Evidence class: source-verified.**

Recovery's first effect is a persisted mutation, not a notice or an advisory projection. Each row names the writer and the reader that consumes the same field.

## Trace tuple

| Recovery | Public tool/action | Handler | First persisted mutation | Persisted state | Reader that consumes it | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|
| Treatment | `manage_livestock action:treat` | `treatLivestock` | new `TreatmentRecord` with `startedTick`, `withdrawalTicks`, product, optional `animalIds` | `herd.treatments[]`; `herd.treatmentPrecision[]`; individual `withdrawalUntilDay` | `checkLivestockSaleAllowed`; `saleGateForHerd`; `livestockSaleGate`; `herdWithdrawalClocks` | `src/farmbench/engine/livestock-health.ts#recordTreatment` | source-verified |
| Clinical hold | Night tick | `advanceHerdForTick` | `clinicalSick: true` patch only when the derived value changes | `herd.clinicalSick` | `isClinicallySick` in the sale gate | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/livestock-health.ts#deriveClinicalSick` | source-verified |
| Cleanup | `manage_sprayer action:clean` | `sprayerHygieneToolEntries` | machine residue cleared; `contaminationByMachine[machine] = {}`; field debit recomputed | `extendedSystems.sprayerHygiene` | `changeoverReason`; `contaminationFactor`; `sprayEfficacyMultiplier` | `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer` | source-verified |
| Repair | `repair_machine` | `repairToolEntries` | condition raised and resale recomputed in one write; `outOfService`/`readyTick` stamped | `machinery.machines[]` | `machineSaleQuoteCents`; NAV machinery bucket; scheduler capacity | `src/farmbench/engine/machinery.ts#withRecomputedResale` | source-verified |
| Shop | `manage_shop action:open` | `shopToolEntries` | job record + parts decrement + machine down | `extendedSystems.shop.jobs[]` | `completeRepairJob`; `shopAlerts` | `src/farmbench/engine/shop.ts#openRepairJob` | source-verified |
| Drying | `manage_storage action:dry_batch` | `dryBatch` | lot quantity/moisture/grade rewritten; batch recorded | `inventory[]`; `dryingBatches[]` | `effectiveGradeForLot`; `settledLotPriceCents`; `storagePestBuyerGate` | `src/farmbench/engine/drying.ts#dryGrainLot` | source-verified |
| Replant | `plant_field` | field-work handler → `applyPlantCompletion` | new `CropStand` at the completion day | `field.cropStand` | agronomy tick; harvest; history | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` | source-verified |
| Resume | `resume_work_order` / Night carry-over | scheduler + `autoResumeDecision` | order status rebind/resume or cancel | `workOrders[]` | `runScheduler` dispatch | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` | source-verified |
| Cull | `cull_livestock` / `sell_product` / `send_to_processing` | animal-care / sales handlers | head and value removed together; individuals retired | `herd.head`, `herd.valueCents`, `individuals[]` | NAV livestock bucket; sale gate; weaned premium | `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` | source-verified |
| Block removal | `remove_perennial_block` | `perennialBlockToolEntries` | block deleted; structure removed; salvage posted; history row appended | `field.perennialBlock` absent; `fieldHistory`; `lastPerennialRemovalYearIndex` | `perennialBlockFactor` (1 without block); NAV structures; rotation pressure | `src/farmbench/engine/perennial-blocks.ts#removeBlock` | source-verified |
| Disposal | `manage_predation action:dispose` | `predationToolEntries` | disposal care task + `disposalMethod` | `herd.care.recentTasks`; `herd.predation` | `uncollectedCarcassCount`; Night attractance/disease; dead-stock overdue | `src/farmbench/engine/predation.ts#chooseDisposalMethod` | source-verified |
| Honey residue | `clear_honey_residue` | `clearHoneyResidue` | `chemicalResidueViolation` set false | `apiary[].colony` | `apiarySaleBlocked`; `honeyResidueViolationActive` | `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation` | source-verified |

## Verdict detail

- No recovery in scope was found to be notice-only. The one notice-shaped action is `manage_sprayer action:residue_test`, which returns `advisoryOnly: true` and mutates nothing (`src/farmbench/engine/sprayer-hygiene.ts#residueTestFromLot`); it is correctly not counted as recovery.
- The drying writer rewrites the same `storageQuality` record every outlet prices, so the post-dry grade is persisted rather than recomputed per outlet (`src/farmbench/engine/storage-logistics.ts#transferGrainLot`, `src/farmbench/engine/drying.ts#effectiveGradeForLot`).
- `completeRepairJob` applies the real `repairMachine` gain, not a notice (`src/farmbench/engine/shop.ts#completeRepairJob`).
