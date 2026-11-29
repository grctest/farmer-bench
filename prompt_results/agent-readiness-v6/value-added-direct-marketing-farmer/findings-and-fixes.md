# Findings and fixes — value-added + direct-marketing farmer

Re-derived from current source at HEAD `b170effb` (2026-11-28). All three prior findings still reproduce; each exact symbol was re-opened. Regression scenarios are **proposed, not executed**. All claims **source-verified**.

| ID | Sev | Stage | Grounded finding (current source) | Exact source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F10-01 | High | 6,7 | The specialty outlet sells a spoiled `processed_*` lot: `markets-specialty.ts:994-995` checks only `finishedGoodSaleGate`, while `markets.ts:152-155` and `market-channels.ts:661-667` add a `batches.some(b => b.outputLotId === lot.id && b.spoiled)` → `EXPIRED_PRODUCT` rejection. `finishedGoodSaleGate` (`:423-457`) has no spoilage clause; `advanceProcessingNight:898-902` sets `batch.spoiled = true` and haircuts `lot.valueCents` (`:883-892`) but does not set any field the gate reads. | `src/farmbench/tools/registry/markets-specialty.ts:994-995`; `src/farmbench/tools/registry/markets.ts:152-155`; `src/farmbench/tools/registry/market-channels.ts:661-667`; `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate:423`, `#advanceProcessingNight:834` | Add a spoilage guard (or route through one authoritative gate with a spoilage block) before settlement in the specialty path, returning `EXPIRED_PRODUCT` with `enablingTool:'process_value_added_batch'` and zero payment. | Spoil a finished lot and assert every outlet refuses it and no cash/receivable posts. | Sell a fresh graded finished lot through the specialty channel and assert normal settlement. |
| F10-02 | Medium | 5,6 | Spoilage enforcement is duplicated in two handlers and omitted by `market-system.ts:1185` and `markets-specialty.ts:995`; the single authoritative gate `finishedGoodSaleGate:423` lacks the clause, so future callers inherit the gap. A new `gradedLotSaleGate:334-360` returns `EXPIRED_PRODUCT` for graded crop lots via `gradedSpoiled`, but it is keyed to `isGradedLotId(lot.id)` and does **not** cover `processed_*` lots. | `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate:423`, `#gradedLotSaleGate:334`; `src/farmbench/engine/market-system.ts:1185`; `src/farmbench/tools/registry/market-channels.ts:661` | Move the `batch.spoiled` check into `finishedGoodSaleGate` as an `EXPIRED_PRODUCT` block (mirroring `gradedLotSaleGate`) and delete the two handler-level duplicates so every caller is covered by one authority. | Call the gate on a spoiled `processed_*` lot and assert a non-null spoilage block. | Call it on a fresh, traceable, non-withdrawn lot and assert `null`. |
| F10-03 | Low | 5 | `valueAddedAlerts:1419-1432` emits only after a batch has spoiled (`if (spoiled === 0) return []`), with no pre-expiry deadline, `requires` or `enablingTool`, so the selling window cannot be acted on in advance. | `src/farmbench/engine/observe-alerts.ts#valueAddedAlerts:1419`; `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` | Publish a pending-expiry alert for batches within a documented number of days of `produced + shelfLifeDays`, with `enablingTool:'sell_direct'` and days remaining. | A batch 5 days from expiry produces an actionable alert before spoilage. | A fresh batch produces no alert; a spoiled batch produces the existing finance notice. |

## Now-fixed / resolved since prior audit (source-verified)

- `record_isolation` live writer at `markets-specialty.ts:726` (prior "IP isolation no writer" resolved).
- `processValueAddedBatch` duplicate guard `DUPLICATE_BATCH` at `:602-605` (prior mint path closed).
- Shelf-life write-down posts a cash-neutral losses/inventory entry at `advanceProcessingNight:860-879` (NAV reconciles).

## Checked non-findings

- `finishedGoodPriceCentsPerKg` and `settledLotPriceCents` are engine authorities; caller prices ignored at all three outlets.
- `buildProcessingLine`/`buildPostharvestLine` validate catalog kinds and unique ids; capital posts once.
- `identityPreservedSettlementCents`, `cleanoutComplete`, `refugeComplianceMet` and `directCapacityRemaining` gate specialty/direct sales.
- `send_to_processing` is a livestock-carcass receivable path, not a finished-good sale outlet.
