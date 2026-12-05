# 4 Processing — Fully functional at source level (source-verified), 1 Low drift

| Tool | Handler → engine | Key gates / arithmetic |
|---|---|---|
| `process_value_added_batch` order 145.2 M/A/E (`tools/registry/value-added-processing.ts`) | `processValueAddedBatch(state,lineId,lotId,clock,packaged)`; refused fruit/flower lots diverted to paid disposal first (`disposeRefusedLotForProcessing:32`); caller grade/price echoed `ignoredArgs` | line/lot unknown→`UNKNOWN_ID`; qty≤0/non-kg→`INVALID_QUANTITY`; alias mismatch→`UNKNOWN_PRODUCT`; source-herd withdrawal→`WITHDRAWAL_BLOCKED`; capacity→`CAPACITY_EXCEEDED`+remaining; batches≥24→`RECORD_CAP_EXCEEDED`; cash→`INSUFFICIENT_FUNDS`; valueCents≤0→`NO_PROVENANCE` |
| `process_harvest_lot` order 142 M/A/E (`crop-animal-expansion.ts`) | `engine/postharvest.ts:processHarvestLot` | line unknown/condition≤0→`UNKNOWN_ID`; qty≤0→`INVALID_QUANTITY`; crop-share reserved→`PRECONDITION_FAILED`; flower_grading non-flower→`NON_ORNAMENTAL_LOT`; unknown unit→`INVALID_UNIT`; capacity→`CAPACITY_EXCEEDED`; cash→`INSUFFICIENT_FUNDS` |

Value-added mechanics (source): consumes only min(sourceKg, remaining daily
capacity) via `storage-logistics.ts#consumeInventoryQuantity`; flower bunches
floored to whole bunches; outputKg=floor(consumed×yield×1000)/1000 must be >0;
labour=consumed×labourMin×25c/min/60, energy per kg, optional packaging 3c/kg
(+7d shelf); costs checked before any mutation, ledger debit inventory/credit
cash (`:805`); output lot `processed_<kind>` unit kg, grade=profile (or source
flower grade), `processedFromLotId`; batch id from `nextSequenceAfter(
'VAL-BATCH', allBatches, batchSequence)` high-water mark ⇒ no reuse after
prune; `recordChainAudit(VALUE_ADDED_CHAIN, evidenceTool=process_value_added_batch)`
(`:828`, `engine/chain-audit.ts:recordChainAudit`).

Postharvest mechanics: trim loss pct, premium pct booked as debit
inventory/credit `other_income` (`postharvest.ts:593` — intentional premium
mint, balanced), grade capped by `postharvestProduceGrade` (bruise/chill/
storage-loss ceilings `:98`), graded id collision-checked `*-GRADED[-n]`
(`:541`), dated 7-day shelf stamped, `pruneProcessedDays` caps day-keys ≤3.

Rejection rollback: all guards precede `consumeInventoryQuantity`/ledger
posting and handlers return original `state` on `!ok` — no partial mutation
traced. **No literal `DUPLICATE_BATCH` code exists** in
`value-added-processing.ts` (grep: none) despite prompt note — uniqueness is
structural. Low (F10-04).
