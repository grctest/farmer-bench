# Findings and fixes — value-added + direct-marketing farmer

Severity-ranked, fully re-derived from current source on 2026-11-28. Regression scenarios are **proposed, not executed**. All claims are **source-verified**.

| ID | Sev | Stage | Grounded finding (current source) | Exact source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F10-01 | High | 6,7 | The specialty outlet sells a spoiled `processed_*` lot: `markets-specialty.ts:995` checks only `finishedGoodSaleGate`, while `markets.ts:145-148` and `market-channels.ts:661-668` add an `EXPIRED_PRODUCT` rejection for `batch.spoiled`. `finishedGoodSaleGate` (:417-451) has no spoilage clause. | `src/farmbench/tools/registry/markets-specialty.ts:995`; `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate:417`, `#advanceProcessingNight:818`; `src/farmbench/engine/food-safety.ts#finishedGoodSaleBlock:342` | Add a `batches.some(b => b.outputLotId === lot.id && b.spoiled)` guard before settlement in `sign_specialty_contract`/`settle_specialty_contract`, returning `EXPIRED_PRODUCT` with `enablingTool:'process_value_added_batch'` and zero payment. | Spoil a finished lot and assert every outlet refuses it and no cash/receivable posts. | Sell a fresh graded finished lot through the specialty channel and assert normal settlement. |
| F10-02 | Medium | 5,6 | Spoilage enforcement is duplicated in two handlers and omitted by `market-system.ts:1180` and `markets-specialty.ts:995`; the single authoritative gate `finishedGoodSaleGate` lacks the clause, so future callers inherit the gap. | `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate:417`; `src/farmbench/engine/market-system.ts:1180`; `src/farmbench/tools/registry/market-channels.ts:661` | Move the `batch.spoiled` check into `finishedGoodSaleGate` as an `EXPIRED_PRODUCT` block and delete the two handler-level duplicates so every caller is covered by one authority. | Call the gate on a spoiled lot and assert a non-null spoilage block. | Call it on a fresh, traceable, non-withdrawn lot and assert `null`. |
| F10-03 | Low | 5 | `valueAddedAlerts` emits only after a batch has spoiled, with no pre-expiry deadline, `requires` or `enablingTool`, so the selling window cannot be acted on in advance. | `src/farmbench/engine/observe-alerts.ts#valueAddedAlerts:1419`; `src/farmbench/tools/registry/value-added-processing.ts:91` | Publish a pending-expiry alert for batches within a documented number of days of `produced + shelfLifeDays`, with `enablingTool:'sell_direct'` and days remaining. | A batch 5 days from expiry produces an actionable alert before spoilage. | A fresh batch produces no alert; a spoiled batch produces the existing finance notice. |

## Now-fixed / resolved since prior audit (source-verified)

- `record_isolation` now has a live writer at `markets-specialty.ts:726`; prior "IP isolation no writer" item resolved.
- `processValueAddedBatch` duplicate guard now rejects any second batch from the same source lineage (`value-added-processing.ts#processValueAddedBatch:578`, commit `d65e9624`), closing a prior mint path.
- Shelf-life write-down now posts a cash-neutral losses/inventory entry (`advanceProcessingNight:833-863`) so NAV reconciles — recent wiring, not an open defect.

## Checked non-findings

- `finishedGoodPriceCentsPerKg` and `settledLotPriceCents` are engine authorities; caller prices are ignored at all three outlets.
- `buildProcessingLine`/`buildPostharvestLine` validate catalog kinds and unique ids; capital posts once.
- `identityPreservedSettlementCents`, `cleanoutComplete`, `refugeComplianceMet` and `directCapacityRemaining` gate specialty/direct sales.
