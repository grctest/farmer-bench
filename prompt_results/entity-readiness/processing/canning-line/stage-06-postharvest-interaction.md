# Stage 6 — Postharvest interaction

## Verdict

Partially functional (source-verified). Postharvest grading does feed the batch: a graded raw lot's persisted value and grade are consumed by `processValueAddedBatch`, its grade multiplier affects the finished book value and grade, and an expired graded lot is refused at intake. However, the seven-day postharvest window is only a capacity-ledger retention window, not an intake freshness gate, and the crop-to-batch withdrawal inheritance over-reaches to unrelated herds (F-06).

## Evidence scenario

Seed `1`, ruleset `realism_v1`, default opening, 365-day horizon. Not runtime-executed.

## Evidence matrix

| Gate | Public tool / action and schema | Registration and availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Postharvest surface | `build_postharvest_line`, `process_harvest_lot`; `POSTHARVEST_LINES` includes wash/pack, hydro-cooler, forced-air cooler, grader/sizer, flower grading | `cropAnimalExpansionToolEntries`; `field_work` domain; `processHarvestLot` | postharvest handlers | `buildPostharvestLine`, `processHarvestLot` | `advancePostharvestNight` | `extendedSystems.postharvest` lines and processed-kg map; `assertPostharvestState` bounds 8 lines and retained day keys | `postharvest` observation view and `postharvestAlerts` | Capital posted to `equipment`; premium posted to inventory/other income | `src/farmbench/engine/postharvest.ts:47-105, 368-470, 508-740`; `crop-operations.md:110-115` | source-verified | Pass |
| Grade feed | `postharvestProduceGrade` -> raw lot `grade`; `processValueAddedBatch` reads `source.grade` | `processHarvestLot` stamps grade from persisted loss/bruise/chill; canning does not accept a caller grade | `processValueAddedBatch` | `sourceGradeFactor = gradeMultiplier(source.grade)` reduces consumed value; finished grade carries the source grade when discounted; `batch.sourceGrade` persists | n/a | `batch.sourceGrade` and lot `preProcessingGrade` persist | `valueAddedObservation` publishes `sourceGrade`, `outputGrade` | Grade affects book value, not the flat canning register price | `postharvest.ts:108-130, 655-680`; `value-added-processing.ts:1106-1150` | source-verified | Partial |
| Expired graded lot intake | `gradedLotSaleGate` / `gradedLotSettlementBlock` | `isGradedLotId` matches `-GRADED` ids | `processValueAddedBatch` | Refuses `EXPIRED_PRODUCT` before any mutation | `advancePostharvestNight` marks graded lots spoiled at 7 days | Graded lot retains `gradedAt*`, `gradedShelfLifeDays`, `gradedSpoiled` | `postharvestAlerts` names `dispose_expired_finished_good` or `sell_direct` | No posting on refusal | `postharvest.ts:155-200`; `value-added-processing.ts:960-970, 449-520` | source-verified | Pass |
| Seven-day window | `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` | Used by `pruneProcessedDays` | `pruneProcessedDays` | Retains per-day capacity counters only within the 7-day age window (max 3 days) | Called from `processHarvestLot` and Night | `processedKg` map capped at `POSTHARVEST_MAX_RETAINED_DAY_KEYS = 3` | `postharvestAlerts` reports current-day capacity only | n/a | `postharvest.ts:178-205, 305-335` | source-verified | Pass as capacity window; not an intake age gate |
| Quality-to-batch relationship | `postharvestProduceGrade` uses `storageLossPct`, `bruisePct`, `chillingPct` | n/a | `postharvestProduceGrade` | Caps a graded lot's grade to C/B/chilled from persisted storage loss/bruise/chill | `advancePostharvestNight` ages graded lots | Lot grade is state-derived; no caller argument | Observation reads persisted grade | A lower grade lowers the raw lot's value basis at canning; finished sale price remains register-flat unless F-02 is fixed | `postharvest.ts:108-130` | source-verified | Pass |
| Lineage / withdrawal | `matchingWithdrawalActive` vs `sourceWithdrawalUntilTick` | Both used by `processValueAddedBatch` | `processValueAddedBatch` | Direct probe respects source herd; helper for inherited tick scans all herds when a crop has no source herd | `finishedGoodSaleGate` reads the inherited tick | Batch `sourceWithdrawalUntilTick` persists | Sale block `WITHDRAWAL_ACTIVE` | No sale when blocked | `value-added-processing.ts:640-668, 1005-1025, 711-719`; `food-safety.ts:74-88` | source-verified | **F-06 Medium** |

## Trace narrative

1. **Postharvest creates graded lots.** `processHarvestLot` consumes a raw lot, applies trim and a 7-day dated stamp, and emits a `-GRADED` lot with a value premium. The grade is capped by persisted storage loss, bruise and chilling — never a caller label.
2. **Canning consumes the graded lot.** `processValueAddedBatch` accepts the graded lot if it is not expired, not under a hold/lien/residue hold, and has an accepted product alias. The graded lot's `valueCents` (which includes the packhouse premium) and `grade` are read. `gradeMultiplier(source.grade)` discounts the consumed value when the grade is below par, and the finished lot inherits the discounted grade.
3. **The seven-day window.** `POSTHARVEST_PROCESSING_WINDOW_DAYS` is used only by `pruneProcessedDays` to bound the per-day capacity counter map; it does not reject an old raw lot. The enforced postharvest freshness gate is the graded lot's own 7-day `gradedShelfLifeDays`, which `processValueAddedBatch` checks via `gradedLotSettlementBlock`.
4. **Withdrawal lineage.** The direct `matchingWithdrawalActive` probe uses the consumed lot's source herd and returns no herd for a crop lot with empty lineage. The inherited-tick helper `sourceWithdrawalUntilTick`, however, treats `rawInputProductId(productId) !== undefined` as "check every herd" when `sourceHerdIds` is empty, so a potato or pumpkin lot on a mixed farm can inherit an unrelated cow's withdrawal. This is F-06.

## Findings and caveats

- F-06 (Medium): crop batches can inherit unrelated herd withdrawals.
- The postharvest value premium flows into the finished lot's book value but not into the flat canning register price. That is a design consequence of the current price register, not a separate defect.
- The 7-day window described in the prompt is the capacity-ledger window, not a raw-lot age gate; the graded-lot shelf life is the actual intake gate.
