# Stage 6 — Postharvest interaction

## Verdict

Partial (source-verified). The raw lot's persisted grade and value feed the curing batch (not a caller label), and a graded postharvest lot can be consumed as that raw input. However the postharvest lines are not product-gated, so a raw meat lot can take the produce wash/pack premium before curing (F-10), and a lot with no `sourceHerdId` inherits any herd's withdrawal (F-03).

## Evidence scenario

Seed `1`, ruleset `realism_v1`, default opening, 365-day horizon. Not runtime-executed.

## Evidence matrix

| Gate | Public tool / action and schema | Registration and availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Raw grade → batch | `process_value_added_batch` | n/a | `process_value_added_batch` | `sourceGradeFactor = gradeMultiplier(source.grade)`; `consumedValueCents = rawConsumedValueCents × factor`; `finishedGrade` inherits source grade when `factor < 1` | n/a | `sourceGrade` persisted on batch; finished lot `preProcessingGrade` | status shows `outputGrade` | value carried at grade-scaled book value | `value-added-processing.ts:1105-1140` | source-verified | Pass (value), F-02 (price) |
| Raw value → batch | `process_value_added_batch` | n/a | n/a | `rawConsumedValueCents` proportional to source `valueCents`; `NO_PROVENANCE` when value ≤ 0 | n/a | `sourceValueCents` on batch | status `outputValueCents` | no register margin booked | `value-added-processing.ts:1098-1150` | source-verified | Pass |
| Postharvest line | `process_harvest_lot` (`field_work`, phase `M/A/E`, `crop-animal-expansion.ts:109`) | `POSTHARVEST_LINES`: `wash_pack`, `hydro_cooler`, `forced_air_cooler`, `grader_sizer`, `flower_grading` | `processHarvestLot` | only `flower_grading` checks ornamental; all other lines accept any convertible lot | `advancePostharvestNight` ages graded lots at Night | minted `*-GRADED` lot with `gradedAt*`, `gradedShelfLifeDays: 7`; raw lot cannot be processed twice | `postharvestAlerts`; `get_postharvest_status` | premium posts `inventory` debit / `other_income` credit | `src/farmbench/engine/postharvest.ts:47-105, 508-690` | source-verified | **Fail (F-10): not product-gated** |
| Graded lot → curing | `process_value_added_batch` on a `*-GRADED` lot | n/a | n/a | `gradedLotSettlementBlock` only refuses expiry; the graded lot then feeds `rawLotQuantityKg` and grade | n/a | `processedFromLotId` never set (graded lot uses `sourceLotId`) | n/a | n/a | `value-added-processing.ts:956-1040`; `postharvest.ts:660-690` | source-verified | Pass (state-derived) |
| Postharvest window | `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` | n/a | n/a | only bounds `processedKg` day-key retention (`pruneProcessedDays`), not lot age | n/a | graded-lot dated life is the separate `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7` | `postharvestAlerts` | n/a | `postharvest.ts:185, 200, 310-335` | source-verified | Pass (clarified) |
| Withdrawal lineage | `sourceWithdrawalUntilTick`, `finishedGoodSaleGate` | n/a | `processValueAddedBatch` | empty `sourceHerdIds` (collect never stamps it) matches every herd | n/a | `sourceWithdrawalUntilTick` persisted on batch | alert `WITHDRAWAL_ACTIVE` at sale | n/a | `value-added-processing.ts:640-720`; `registry-livestock.ts:1995-2050` | source-verified | **Fail (F-03)** |

## Trace narrative

1. A raw meat kg lot from `manage_livestock collect unit=kg` has `valueCents` but no `grade` (grades are stamped only for wool/eggs/some milk paths). When present, its persisted grade scales the finished batch's book value through `gradeMultiplier` and is carried as `sourceGrade`.
2. A postharvest line (`wash_pack` etc.) can take any lot with a convertible unit; it trims `trimLossPct`, charges `POSTHARVEST_LABOUR_CENTS_PER_MINUTE` (30¢) labour plus energy, and adds `valuePremiumPct` as an `inventory`/`other_income` posting with a new `*-GRADED` lot id and a seven-day dated life.
3. `postharvestProduceGrade(lot, lineGrade)` caps the graded grade by persisted storage loss, bruise and chilling — state-derived, never a caller label.
4. That graded lot can then enter the curing line: only expiry blocks it; the added premium raises the consumed book value, while the finished sale is still the flat register price (so the premium does not translate into extra revenue).
5. The `curing` raw lot has no `sourceHerdId`, so `sourceWithdrawalUntilTick` scans every herd and persists the longest withdrawal tick on the batch (F-03).

## Findings

- F-03 (Medium): unrelated-herd withdrawal inheritance.
- F-10 (Low): postharvest lines accept livestock lots.
- F-02 (High): postharvest/graded source quality does not change the finished-good price.

